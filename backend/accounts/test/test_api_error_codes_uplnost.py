"""Kontrola úplnosti chybových kódov v celom backende (nález 385, K81, rozhodnutie R114).

Strážny test katalógov (`test_api_error_codes_catalogs.py`) číta len súbory jednotlivých oblastí nálezu 385. Tento test
prečíta CELÝ produkčný backend (balíky `accounts`, `messaging`, `portfolio` a `swaply` bez testov, migrácií a príkazov
správy; stromom `ast`, nič sa nespúšťa) a nájde každé miesto, ktoré posiela text chyby bez kódu pre preklad:

- `ValidationError("text")` bez `code=` (DRF aj Django, text aj v `_(…)`, f-stringu alebo slovníku polí),
- výnimky DRF a Djanga s textom bez `code=` (`NotFound("text")`, `PermissionDenied`, `Http404` a ďalšie),
- `Response`/`JsonResponse` so slovníkom s kľúčom `error`, alebo s kľúčom `message` či `detail` pri chybovom stave
  (4xx a 5xx), bez kľúča `error_code` alebo staršieho `code` (konštanty kľúčov modulu sa rozlúštia),
- `HttpResponseForbidden("text")` a príbuzné odpovede s textom,
- `rate_limit(message=…)` bez `error_code`.

Každé také miesto musí byť zapísané vo `vynimky_chybovych_kodov.py` s presným počtom a s dôvodom, prečo ho používateľ
nevidí (alebo s rozhodnutím majiteľa). Nové miesto bez zápisu, zmenený počet aj zaniknutá výnimka sú chyba testu.

Dôkazy výnimiek (pevné vety rozhrania, adresy, ktoré frontend nevolá) overuje `test_dokazy_vynimiek_stale_platia`, ale
len v prostredí, kde je `frontend/src` (celý checkout repozitára, napríklad lokálny beh a CI): bez frontendu sa preskočí
celý, aj s dôkazmi o backendových súboroch (rovnako ako testy katalógov v `test_api_error_codes_catalogs.py`). Tam, kde
beží, overuje len prítomnosť alebo neprítomnosť zapísaného fragmentu: odhalí zmiznutie vety a objavenie sa nevolanej
adresy, nie zmenu spôsobu, akým frontend text ukáže (napríklad čítanie `data.error` pridané pred zachovanú zálohu). Tú
posúdi kontrola volajúcich miest pri zmene frontendu.

Čo test nevidí: odpovede zložené z premennej (`Response(payload)`, `Response(data=payload)`), HTTP stav zadaný pozične
(`Response({"message": "Text."}, 400)`: stav sa číta len z `status=`, takže text bez kľúča `error` by sa nepoznal ako
chyba; v produkčnom backende také volanie nie je, overené vyhľadaním v K81), texty z iných zdrojov a úspešné odpovede s
`message` (nie sú chyby; frontend text úspechu nečíta, overené vyhľadaním v K81).
"""

import ast
import unittest
from collections import Counter
from functools import lru_cache
from pathlib import Path

from django.test import SimpleTestCase

from accounts.test.vynimky_chybovych_kodov import VYNIMKY

BACKEND_DIR = Path(__file__).resolve().parents[2]
KOREN_REPOZITARA = BACKEND_DIR.parent
FRONTEND_SRC = KOREN_REPOZITARA / "frontend" / "src"

BALIKY = ("accounts", "messaging", "portfolio", "swaply")
# Adresáre, ktoré nie sú odpoveďou API: testy, migrácie, príkazy správy (výpisy do konzoly), vyrovnávacia pamäť.
VYNECHANE_ADRESARE = {"migrations", "tests", "test", "management", "__pycache__"}
KLUCE_KODU = {"error_code", "code"}
VYNIMKY_S_TEXTOM = {
    "NotFound",
    "PermissionDenied",
    "NotAuthenticated",
    "AuthenticationFailed",
    "ParseError",
    "NotAcceptable",
    "UnsupportedMediaType",
    "Throttled",
    "APIException",
    "Http404",
}
ODPOVEDE_S_TEXTOM = {
    "HttpResponseForbidden",
    "HttpResponseBadRequest",
    "HttpResponseNotFound",
    "HttpResponseServerError",
    "HttpResponseNotAllowed",
    "HttpResponseGone",
}
PREKLADOVE_FUNKCIE = {"_", "gettext", "gettext_lazy", "ugettext", "ugettext_lazy"}
# Adresáre a súbory, ktoré sa pri hľadaní dôkazov v adresári nečítajú (testy nie sú správanie aplikácie).
DOKAZY_VYNECHANE_ADRESARE = {
    "__tests__",
    "tests",
    "test",
    "node_modules",
    ".next",
    "migrations",
    "__pycache__",
}
DOKAZY_PRIPONY = {".py", ".ts", ".tsx"}
MIN_DLZKA_DOVODU = 100


def _nazov_volania(uzol):
    """Názov volanej funkcie (`error_response`) alebo metódy (`serializers.ValidationError`)."""
    if isinstance(uzol.func, ast.Name):
        return uzol.func.id
    if isinstance(uzol.func, ast.Attribute):
        return uzol.func.attr
    return None


def _ma_text(uzol):
    """Je v uzle doslovný text: reťazec, f-string, `_("…")`, `"…" % x`, `"…".format()`, aj vnútri slovníka či zoznamu?"""
    if isinstance(uzol, ast.Constant):
        return isinstance(uzol.value, str)
    if isinstance(uzol, ast.JoinedStr):
        return True
    if isinstance(uzol, ast.BinOp):
        return _ma_text(uzol.left) or _ma_text(uzol.right)
    if isinstance(uzol, ast.Call):
        if _nazov_volania(uzol) in PREKLADOVE_FUNKCIE:
            return any(_ma_text(argument) for argument in uzol.args)
        if isinstance(uzol.func, ast.Attribute) and uzol.func.attr == "format":
            return _ma_text(uzol.func.value)
        return False
    if isinstance(uzol, ast.Dict):
        return any(_ma_text(hodnota) for hodnota in uzol.values)
    if isinstance(uzol, (ast.List, ast.Tuple, ast.Set)):
        return any(_ma_text(prvok) for prvok in uzol.elts)
    return False


def _stav_odpovede(volanie):
    """HTTP stav z `status=` (`status.HTTP_404_NOT_FOUND`, `HTTP_404_NOT_FOUND` alebo číslo); inak `None`."""
    for kwarg in volanie.keywords:
        if kwarg.arg != "status":
            continue
        hodnota = kwarg.value
        nazov = None
        if isinstance(hodnota, ast.Attribute):
            nazov = hodnota.attr
        elif isinstance(hodnota, ast.Name):
            nazov = hodnota.id
        if nazov and nazov.startswith("HTTP_") and nazov[5:8].isdigit():
            return int(nazov[5:8])
        if isinstance(hodnota, ast.Constant) and isinstance(hodnota.value, int):
            return hodnota.value
    return None


def _konstanty_modulu(strom):
    """Textové konštanty modulu (`ERROR_CODE_KEY = "error_code"`), aby sa rozlúštili kľúče slovníka odpovede."""
    konstanty = {}
    for uzol in strom.body:
        if (
            isinstance(uzol, ast.Assign)
            and len(uzol.targets) == 1
            and isinstance(uzol.targets[0], ast.Name)
            and isinstance(uzol.value, ast.Constant)
            and isinstance(uzol.value.value, str)
        ):
            konstanty[uzol.targets[0].id] = uzol.value.value
    return konstanty


def _kluce_slovnika(slovnik, konstanty):
    """Množina textových kľúčov slovníka (aj z konštánt modulu); kľúče z rozbalenia `**x` a výrazov sa preskočia."""
    kluce = set()
    for kluc in slovnik.keys:
        if isinstance(kluc, ast.Constant) and isinstance(kluc.value, str):
            kluce.add(kluc.value)
        elif isinstance(kluc, ast.Name) and kluc.id in konstanty:
            kluce.add(konstanty[kluc.id])
    return kluce


def _kvalifikovane_funkcie(strom):
    """Zoznam `(názov aj s triedou, prvý riadok, posledný riadok)` všetkých funkcií a metód (`Trieda.metóda`)."""
    funkcie = []

    def prejdi(uzol, predpona):
        """Prejde potomkov `uzol` do hĺbky a zapíše každú funkciu s názvom aj po triedach a vonkajších funkciách."""
        for dieta in ast.iter_child_nodes(uzol):
            if isinstance(dieta, ast.ClassDef):
                prejdi(dieta, predpona + [dieta.name])
            elif isinstance(dieta, (ast.FunctionDef, ast.AsyncFunctionDef)):
                cesta = predpona + [dieta.name]
                funkcie.append((".".join(cesta), dieta.lineno, dieta.end_lineno))
                prejdi(dieta, cesta)
            else:
                prejdi(dieta, predpona)

    prejdi(strom, [])
    return funkcie


def _druh_miesta(volanie, konstanty):
    """Druh miesta bez kódu (text pre výpis), alebo `None`, ak volanie nie je text chyby bez kódu."""
    nazov = _nazov_volania(volanie)
    kwargs = {kwarg.arg: kwarg.value for kwarg in volanie.keywords}
    if nazov == "ValidationError":
        texty = list(volanie.args[:1]) + [
            kwargs[k] for k in ("message", "detail") if k in kwargs
        ]
        if "code" not in kwargs and any(_ma_text(text) for text in texty):
            return "ValidationError"
    elif nazov in VYNIMKY_S_TEXTOM:
        if "code" not in kwargs and volanie.args and _ma_text(volanie.args[0]):
            return nazov
    elif nazov in ODPOVEDE_S_TEXTOM:
        if volanie.args and _ma_text(volanie.args[0]):
            return nazov
    elif nazov == "rate_limit":
        if "message" in kwargs and "error_code" not in kwargs:
            return "rate_limit"
    elif nazov in {"Response", "JsonResponse"}:
        # Telo odpovede je prvý pozičný argument alebo `data=` (v Djangu aj v DRF ide o ten istý argument).
        telo = volanie.args[0] if volanie.args else kwargs.get("data")
        if not isinstance(telo, ast.Dict):
            return None
        kluce = _kluce_slovnika(telo, konstanty)
        if kluce & KLUCE_KODU:
            return None
        stav = _stav_odpovede(volanie)
        if "error" in kluce:
            return f"{nazov} s error"
        if stav is not None and stav >= 400 and kluce & {"message", "detail"}:
            return f"{nazov} s textom a stavom {stav}"
    return None


def miesta_bez_kodu(zdroj):
    """Zoznam `(funkcia, riadok, druh)` miest v zdrojovom texte, ktoré posielajú text chyby bez kódu."""
    strom = ast.parse(zdroj)
    funkcie = _kvalifikovane_funkcie(strom)
    konstanty = _konstanty_modulu(strom)
    miesta = []
    for uzol in ast.walk(strom):
        if not isinstance(uzol, ast.Call):
            continue
        druh = _druh_miesta(uzol, konstanty)
        if druh is None:
            continue
        vhodne = [f for f in funkcie if f[1] <= uzol.lineno <= f[2]]
        funkcia = min(vhodne, key=lambda f: f[2] - f[1])[0] if vhodne else "<modul>"
        miesta.append((funkcia, uzol.lineno, druh))
    return miesta


def produkcne_subory():
    """Cesty (od adresára `backend`) všetkých produkčných súborov `.py` balíkov `BALIKY`, zoradené."""
    cesty = []
    for balik in BALIKY:
        for cesta in sorted((BACKEND_DIR / balik).rglob("*.py")):
            relativna = cesta.relative_to(BACKEND_DIR)
            if set(relativna.parts[:-1]) & VYNECHANE_ADRESARE:
                continue
            if cesta.name.startswith("test_") or cesta.name.endswith("_test.py"):
                continue
            cesty.append(relativna.as_posix())
    return cesty


def vsetky_miesta():
    """Zoznam `(cesta, funkcia, riadok, druh)` všetkých miest bez kódu v produkčnom backende."""
    return [
        (cesta, funkcia, riadok, druh)
        for cesta in produkcne_subory()
        for funkcia, riadok, druh in miesta_bez_kodu(
            (BACKEND_DIR / cesta).read_text(encoding="utf-8")
        )
    ]


@lru_cache(maxsize=None)
def _subory_dokazu(cesta):
    """Súbory, v ktorých sa hľadá dôkaz: samotný súbor, alebo zdrojové súbory adresára bez testov."""
    if cesta.is_file():
        return (cesta,)
    return tuple(
        sub
        for sub in sorted(cesta.rglob("*"))
        if sub.is_file()
        and sub.suffix in DOKAZY_PRIPONY
        and not set(sub.relative_to(cesta).parts[:-1]) & DOKAZY_VYNECHANE_ADRESARE
        and ".test." not in sub.name
        and not sub.name.startswith("test_")
    )


def obsahuje_fragment(cesta, fragment):
    """Je `fragment` v súbore, alebo v niektorom zdrojovom súbore adresára `cesta`?"""
    return any(
        fragment in sub.read_text(encoding="utf-8") for sub in _subory_dokazu(cesta)
    )


POKYN_NOVE_MIESTO = (
    "Text chyby bez kódu: pošlite ho s kódom (`error_response(text, kód, stav)` a kód pridajte do šiestich katalógov "
    "`apiErrors` vo `frontend/messages`), alebo, ak ho používateľ nikdy neuvidí, zapíšte výnimku s dôvodom a dôkazmi "
    "do `accounts/test/vynimky_chybovych_kodov.py`."
)


class KontrolaUplnostiChybovychKodovTests(SimpleTestCase):
    """Každý text chyby bez kódu v produkčnom backende má zapísanú výnimku s dôvodom."""

    @classmethod
    def setUpClass(cls):
        """Prečíta celý produkčný backend raz pre všetky testy."""
        super().setUpClass()
        cls.miesta = vsetky_miesta()
        cls.pocty = Counter((cesta, funkcia) for cesta, funkcia, _, _ in cls.miesta)

    def test_kazde_miesto_bez_kodu_je_zapisane_vo_vynimkach(self):
        """Nové miesto s textom chyby bez kódu a bez zápisu výnimky je chyba."""
        nezapisane = []
        for (cesta, funkcia), pocet in sorted(self.pocty.items()):
            if funkcia not in VYNIMKY.get(cesta, {}):
                riadky = [r for c, f, r, _ in self.miesta if (c, f) == (cesta, funkcia)]
                nezapisane.append(
                    f"{cesta} :: {funkcia} ({pocet}x, riadky {sorted(riadky)})"
                )
        self.assertEqual([], nezapisane, POKYN_NOVE_MIESTO)

    def test_pocty_miest_zodpovedaju_zapisanym_vynimkam(self):
        """Zapísaný počet sa musí zhodovať s kódom: zmenený počet alebo zaniknutá výnimka sú chyba."""
        nezhody = []
        for cesta, funkcie in VYNIMKY.items():
            for funkcia, (pocet, _dovod) in funkcie.items():
                najdene = self.pocty.get((cesta, funkcia), 0)
                if najdene != pocet:
                    nezhody.append(
                        f"{cesta} :: {funkcia}: zapísané {pocet}, v kóde {najdene}"
                    )
        self.assertEqual(
            [],
            nezhody,
            "Počet miest sa zmenil: skontrolujte dôvod výnimky a opravte počet, "
            "zaniknutú výnimku (0 miest) odstráňte.",
        )

    def test_kazda_vynimka_ma_podrobny_dovod(self):
        """Dôvod nie je prázdny ani stručný a bez dôkazov ho smie mať len rozhodnutie majiteľa."""
        slabe = []
        for cesta, funkcie in VYNIMKY.items():
            for funkcia, (pocet, dovod) in funkcie.items():
                text = dovod.text.strip()
                if pocet < 1 or len(text) < MIN_DLZKA_DOVODU:
                    slabe.append(
                        f"{cesta} :: {funkcia}: dôvod je prázdny alebo stručný"
                    )
                elif not dovod.dokazy and "rozhodnutie" not in text:
                    slabe.append(
                        f"{cesta} :: {funkcia}: dôvod bez dôkazov nie je rozhodnutie majiteľa"
                    )
        self.assertEqual([], slabe)

    def test_vynimky_sa_tykaju_existujucich_produkcnych_suborov(self):
        """Zapísaná cesta je existujúci produkčný súbor, nie preklep ani súbor, ktorý zanikol."""
        self.assertEqual([], sorted(set(VYNIMKY) - set(produkcne_subory())))

    @unittest.skipUnless(
        FRONTEND_SRC.is_dir(),
        "Frontend nie je v tomto prostredí k dispozícii: dôkazy výnimiek (aj backendové) sa tu neoverujú.",
    )
    def test_dokazy_vynimiek_stale_platia(self):
        """Každý dôkaz (pevná veta rozhrania, nevolaná adresa) platí aj dnes; inak výnimka zastarala."""
        dokazy = {
            dokaz
            for funkcie in VYNIMKY.values()
            for _pocet, dovod in funkcie.values()
            for dokaz in dovod.dokazy
        }
        pokazene = []
        for dokaz in sorted(dokazy):
            cesta = KOREN_REPOZITARA / dokaz.cesta
            if not cesta.exists():
                pokazene.append(f"{dokaz.cesta}: dôkaz odkazuje na neexistujúcu cestu")
            elif obsahuje_fragment(cesta, dokaz.fragment) != dokaz.ma_byt:
                pokazene.append(
                    f"{dokaz.cesta}: fragment {'chýba' if dokaz.ma_byt else 'sa už vyskytuje'} "
                    f"({dokaz.fragment})"
                )
        self.assertEqual(
            [],
            pokazene,
            "Dôkaz výnimky už neplatí: overte, čo používateľ vidí, a opravte kód, dôkaz alebo dôvod.",
        )


class DetektorMiestBezKoduTests(SimpleTestCase):
    """Detektor nájde každý druh miesta bez kódu a nehlási miesta s kódom ani bez textu chyby."""

    @staticmethod
    def _miesta(zdroj):
        """Dvojice `(funkcia, druh)` miest bez kódu v zdrojovom texte; číslo riadka sa pri porovnaní vynecháva."""
        return [(funkcia, druh) for funkcia, _riadok, druh in miesta_bez_kodu(zdroj)]

    def test_validation_error_bez_kodu_sa_nahlasi(self):
        """`ValidationError` s textom bez `code=` je miesto bez kódu, aj v `_()`, f-stringu a slovníku polí."""
        telo = (
            'raise serializers.ValidationError("Text.")',
            'raise ValidationError(_("Text."))',
            'raise ValidationError(f"Text {x}")',
            'raise ValidationError({"pole": ["Text."]})',
            'raise ValidationError(message="Text.")',
            'raise ValidationError("Text %s" % x)',
        )
        for riadok in telo:
            with self.subTest(riadok=riadok):
                zdroj = f"def f(x):\n    {riadok}\n"
                self.assertEqual([("f", "ValidationError")], self._miesta(zdroj))

    def test_validation_error_s_kodom_alebo_bez_textu_sa_nenahlasi(self):
        """Kód (`code=`) alebo text z premennej (už hotové chyby) nie je miesto bez kódu."""
        telo = (
            'raise ValidationError("Text.", code="kod")',
            'raise ValidationError({"pole": ["Text."]}, code="kod")',
            "raise ValidationError(errors)",
            "raise ValidationError(exc.messages)",
        )
        for riadok in telo:
            with self.subTest(riadok=riadok):
                zdroj = f"def f(errors, exc):\n    {riadok}\n"
                self.assertEqual([], self._miesta(zdroj))

    def test_odpoved_s_error_bez_kodu_sa_nahlasi_a_s_kodom_nie(self):
        """Slovník s `error` potrebuje `error_code` alebo starší `code`; kľúč z konštanty modulu sa rozlúšti."""
        self.assertEqual(
            [("f", "Response s error")],
            self._miesta(
                'def f():\n    return Response({"error": "Text."}, status=400)\n'
            ),
        )
        self.assertEqual(
            [("f", "JsonResponse s error")],
            self._miesta('def f():\n    return JsonResponse({"error": "Text."})\n'),
        )
        for slovnik in (
            '{"error": "Text.", "error_code": "kod"}',
            '{"error": "Text.", "code": "kod"}',
            '{"error": text, KLUC: kod, **extra}',
        ):
            with self.subTest(slovnik=slovnik):
                zdroj = f'KLUC = "error_code"\n\n\ndef f(text, kod, extra):\n    return Response({slovnik})\n'
                self.assertEqual([], self._miesta(zdroj))

    def test_telo_odpovede_v_argumente_data_sa_posudi_rovnako_ako_pozicne(self):
        """Slovník odovzdaný ako `data=` je telo odpovede rovnako ako prvý pozičný argument (Django aj DRF)."""
        for volanie, druh in (
            ('Response(data={"error": "Text."}, status=400)', "Response s error"),
            (
                'JsonResponse(data={"error": "Text."}, status=400)',
                "JsonResponse s error",
            ),
            (
                'JsonResponse(data={"message": "Text."}, status=500)',
                "JsonResponse s textom a stavom 500",
            ),
        ):
            with self.subTest(volanie=volanie):
                zdroj = f"def f():\n    return {volanie}\n"
                self.assertEqual([("f", druh)], self._miesta(zdroj))
        for volanie in (
            'Response(data={"error": "Text.", "error_code": "kod"}, status=400)',
            'JsonResponse(data={"error": "Text.", "code": "kod"})',
            'Response(data={"message": "Text."}, status=200)',
            "Response(data=payload, status=400)",
            "JsonResponse(data=payload)",
            "Response(status=204)",
        ):
            with self.subTest(volanie=volanie):
                zdroj = f"def f(payload):\n    return {volanie}\n"
                self.assertEqual([], self._miesta(zdroj))

    def test_message_a_detail_sa_nahlasia_len_pri_chybovom_stave(self):
        """Text v `message` alebo `detail` je chyba len pri stave 4xx a 5xx; úspech a neznámy stav nie."""
        chyby = (
            'Response({"message": "Text."}, status=status.HTTP_404_NOT_FOUND)',
            'Response({"detail": "Text."}, status=403)',
            'Response({"detail": "Text."}, status=HTTP_401_UNAUTHORIZED)',
            'JsonResponse({"message": "Text."}, status=500)',
        )
        for volanie in chyby:
            with self.subTest(volanie=volanie):
                zdroj = f"def f():\n    return {volanie}\n"
                self.assertEqual(1, len(self._miesta(zdroj)))
        uspech = (
            'Response({"message": "Text."})',
            'Response({"message": "Text."}, status=status.HTTP_201_CREATED)',
            'Response({"detail": "Text."}, status=200)',
            'Response({"message": "Text."}, status=stav)',
        )
        for volanie in uspech:
            with self.subTest(volanie=volanie):
                zdroj = f"def f(stav):\n    return {volanie}\n"
                self.assertEqual([], self._miesta(zdroj))

    def test_vynimky_a_odpovede_djanga_s_textom_sa_nahlasia(self):
        """`NotFound("text")`, `Http404("text")` a `HttpResponseForbidden("text")` sú miesta bez kódu."""
        for volanie, druh in (
            ('raise NotFound("Text.")', "NotFound"),
            ('raise exceptions.PermissionDenied("Text.")', "PermissionDenied"),
            ('raise Http404("Text.")', "Http404"),
            ('return HttpResponseForbidden("Text.")', "HttpResponseForbidden"),
        ):
            with self.subTest(volanie=volanie):
                zdroj = f"def f():\n    {volanie}\n"
                self.assertEqual([("f", druh)], self._miesta(zdroj))
        for volanie in (
            "raise NotFound()",
            'raise NotFound("Text.", code="kod")',
            "return HttpResponseForbidden()",
        ):
            with self.subTest(volanie=volanie):
                zdroj = f"def f():\n    {volanie}\n"
                self.assertEqual([], self._miesta(zdroj))

    def test_rate_limit_s_vlastnym_textom_bez_kodu_sa_nahlasi(self):
        """`rate_limit(message=…)` bez `error_code` je miesto bez kódu; so kódom alebo bez textu nie."""
        self.assertEqual(
            [("f", "rate_limit")],
            self._miesta('def f():\n    return rate_limit(message="Text.")\n'),
        )
        for volanie in (
            'rate_limit(message="Text.", error_code="kod")',
            "rate_limit()",
        ):
            with self.subTest(volanie=volanie):
                self.assertEqual([], self._miesta(f"def f():\n    return {volanie}\n"))

    def test_funkcia_je_aj_s_triedou_a_vonkajsou_funkciou(self):
        """Názov funkcie nesie triedu a vonkajšiu funkciu; miesto mimo funkcie je `<modul>`."""
        zdroj = (
            "class Seri:\n"
            "    def validate(self, v):\n"
            '        raise ValidationError("A.")\n'
            "\n"
            "def vonkajsia():\n"
            "    def vnutorna():\n"
            '        raise ValidationError("B.")\n'
            "\n"
            'raise ValidationError("C.")\n'
        )
        self.assertEqual(
            [
                ("Seri.validate", "ValidationError"),
                ("vonkajsia.vnutorna", "ValidationError"),
                ("<modul>", "ValidationError"),
            ],
            sorted(
                self._miesta(zdroj),
                key=lambda m: ["Seri", "vonk", "<mod"].index(m[0][:4]),
            ),
        )

    def test_pomocniky_s_kodom_nie_su_miesto_bez_kodu(self):
        """Volanie pomocníkov s kódom (`error_response(text, kód, stav)`) sa nehlási."""
        zdroj = 'def f():\n    return error_response("Text.", "kod", 400)\n'
        self.assertEqual([], self._miesta(zdroj))


class RozsahKontrolyTests(SimpleTestCase):
    """Test číta celý produkčný backend a nič z testov, migrácií ani príkazov správy."""

    def test_zoznam_suborov_obsahuje_produkcny_kod_oblasti(self):
        """Zoznam obsahuje súbory všetkých štyroch balíkov, aj také, ktoré posudzuje len táto kontrola."""
        subory = set(produkcne_subory())
        for cesta in (
            "accounts/views/auth.py",
            "messaging/api/serializers.py",
            "portfolio/views.py",
            "swaply/middleware.py",
            "accounts/models/reviews.py",
        ):
            with self.subTest(cesta=cesta):
                self.assertIn(cesta, subory)

    def test_zoznam_suborov_neobsahuje_testy_migracie_ani_prikazy(self):
        """Testy, migrácie a príkazy správy nie sú odpoveďou API."""
        for cesta in produkcne_subory():
            casti = Path(cesta).parts
            with self.subTest(cesta=cesta):
                # Zoznam je zámerne napísaný znova: keby sa zúžila konštanta kódu, test by to musel zistiť.
                self.assertFalse(
                    set(casti[:-1]) & {"migrations", "tests", "test", "management"}
                )
                self.assertFalse(casti[-1].startswith("test_"))
        self.assertGreater(len(produkcne_subory()), 250)
