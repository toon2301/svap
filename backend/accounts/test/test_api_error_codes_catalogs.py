"""Chybové kódy z backendu a katalógy prekladov frontendu (nález 385, rozhodnutie R96).

Test prečíta zdrojové súbory oblastí nálezu 385 (stromom `ast`, nič sa nespúšťa) a zistí, aké kódy
chýb posielajú: `error_response(text, kód, …)`, `field_error_response(pole, text, kód, …)` a
`serializers.ValidationError(text, code=kód)`. Potom overí:

- každý kód má preklad vo všetkých šiestich katalógoch `frontend/messages/*.json` (`apiErrors.<kód>`),
- slovenský katalóg obsahuje presne text, ktorý posiela server (okrem textov s poradovým číslom),
- v katalógoch nie je kód, ktorý žiadny z prečítaných súborov neposiela,
- v prečítaných súboroch nezostala chyba bez kódu (`Response({"error": …})`, `ValidationError` bez `code`).

Pri ďalšej oblasti nálezu 385 sa jej súbory pridajú do `SUBORY_OBLASTI`.
"""

import ast
import json
import re
import unittest
from pathlib import Path

from django.test import SimpleTestCase

BACKEND_DIR = Path(__file__).resolve().parents[2]
MESSAGES_DIR = BACKEND_DIR.parent / "frontend" / "messages"
JAZYKY = ("sk", "cs", "pl", "en", "de", "hu")

# Oblasť 1: recenzie a žiadosti (cesty od adresára `backend`).
SUBORY_OBLASTI = (
    "accounts/views/reviews.py",
    "accounts/review_serializers.py",
    "accounts/views/skill_requests.py",
    "accounts/views/skill_requests_detail.py",
    "accounts/views/skill_request_terminations.py",
    "accounts/skill_request_serializers.py",
)
TVAR_KODU = re.compile(r"^[a-z][a-z0-9_]*$")


def _text_alebo_none(uzol):
    """Text z doslovného reťazca; reťazec s výrazom (f-string) a iné uzly dajú `None`."""
    if isinstance(uzol, ast.Constant) and isinstance(uzol.value, str):
        return uzol.value
    return None


def _prvy_text_chyby(uzol):
    """Text chyby z prvého argumentu `ValidationError`: reťazec alebo slovník `{pole: text}`."""
    if isinstance(uzol, ast.Dict) and len(uzol.values) == 1:
        return _text_alebo_none(uzol.values[0])
    return _text_alebo_none(uzol)


def _nazov_volania(uzol):
    """Názov volanej funkcie (`error_response`) alebo metódy (`ValidationError` z `serializers.…`)."""
    if isinstance(uzol.func, ast.Name):
        return uzol.func.id
    if isinstance(uzol.func, ast.Attribute):
        return uzol.func.attr
    return None


def precitaj_kody(cesta):
    """Vráti `(kody, chyby_bez_kodu)`: slovník kód -> množina textov a zoznam miest bez kódu."""
    zdroj = (BACKEND_DIR / cesta).read_text(encoding="utf-8")
    kody = {}
    bez_kodu = []
    for uzol in ast.walk(ast.parse(zdroj)):
        if not isinstance(uzol, ast.Call):
            continue
        nazov = _nazov_volania(uzol)
        kod = text = None
        if nazov == "error_response" and len(uzol.args) >= 3:
            kod, text = _text_alebo_none(uzol.args[1]), _text_alebo_none(uzol.args[0])
        elif nazov == "field_error_response" and len(uzol.args) >= 4:
            kod, text = _text_alebo_none(uzol.args[2]), _text_alebo_none(uzol.args[1])
        elif nazov == "ValidationError" and uzol.args:
            kwargs = {k.arg: k.value for k in uzol.keywords}
            if "code" not in kwargs:
                bez_kodu.append(f"{cesta}:{uzol.lineno} ValidationError bez code")
                continue
            kod, text = _text_alebo_none(kwargs["code"]), _prvy_text_chyby(uzol.args[0])
        elif nazov == "Response" and uzol.args and isinstance(uzol.args[0], ast.Dict):
            kluce = [_text_alebo_none(k) for k in uzol.args[0].keys]
            if "error" in kluce:
                bez_kodu.append(f"{cesta}:{uzol.lineno} Response s error bez kódu")
            continue
        else:
            continue
        kody.setdefault(kod, set()).add(text)
    return kody, bez_kodu


def vsetky_kody():
    """Kódy zo všetkých súborov oblasti a miesta, kde chýba kód."""
    kody, bez_kodu = {}, []
    for cesta in SUBORY_OBLASTI:
        nove, chyby = precitaj_kody(cesta)
        for kod, texty in nove.items():
            kody.setdefault(kod, set()).update(texty)
        bez_kodu += chyby
    return kody, bez_kodu


@unittest.skipUnless(
    MESSAGES_DIR.is_dir(), "Katalógy frontendu nie sú v tomto prostredí k dispozícii."
)
class KatalogyChybovychKodovTests(SimpleTestCase):
    """Zhoda kódov z backendu s katalógmi `apiErrors` vo všetkých šiestich jazykoch."""

    @classmethod
    def setUpClass(cls):
        """Prečíta kódy zo zdrojov a šesť katalógov."""
        super().setUpClass()
        cls.kody, cls.bez_kodu = vsetky_kody()
        cls.katalogy = {
            jazyk: json.loads(
                (MESSAGES_DIR / f"{jazyk}.json").read_text(encoding="utf-8")
            ).get("apiErrors", {})
            for jazyk in JAZYKY
        }

    def test_zdroje_oblasti_posielaju_47_kodov_v_spravnom_tvare(self):
        """Prvá oblasť má 47 kódov: malé písmená, číslice a podčiarkovníky."""
        self.assertEqual(len(self.kody), 47)
        for kod in self.kody:
            self.assertRegex(kod, TVAR_KODU)

    def test_kazdy_kod_ma_jeden_text(self):
        """Ten istý kód neoznačuje dva rôzne texty (okrem textov s poradovým číslom, ktoré sú `None`)."""
        for kod, texty in self.kody.items():
            self.assertLessEqual(len({t for t in texty if t is not None}), 1, kod)

    def test_kazdy_kod_ma_preklad_vo_vsetkych_siestich_jazykoch(self):
        """Kód z backendu chýba v katalógu: používateľ by v tom jazyku videl slovenský text."""
        for jazyk, katalog in self.katalogy.items():
            chybajuce = sorted(set(self.kody) - set(katalog))
            self.assertEqual(chybajuce, [], f"{jazyk}: chýbajú preklady kódov")
            prazdne = sorted(
                k for k in self.kody if not str(katalog.get(k, "")).strip()
            )
            self.assertEqual(prazdne, [], f"{jazyk}: prázdne preklady")

    def test_katalogy_nemaju_kod_ktory_backend_neposiela(self):
        """Kľúč v `apiErrors` bez kódu v prečítaných súboroch: pridaj súbor do `SUBORY_OBLASTI` alebo kľúč zmaž."""
        for jazyk, katalog in self.katalogy.items():
            self.assertEqual(sorted(set(katalog) - set(self.kody)), [], jazyk)

    def test_slovensky_katalog_obsahuje_presny_text_zo_servera(self):
        """Server posiela slovenský text; katalóg ho opakuje (preklad iných jazykov z neho vychádza)."""
        for kod, texty in self.kody.items():
            for text in texty:
                if text is not None:
                    self.assertEqual(self.katalogy["sk"][kod], text, kod)

    def test_v_oblasti_nezostala_chyba_bez_kodu(self):
        """Nová chyba v týchto súboroch musí mať kód a preklad: `error_response`, `field_error_response`
        alebo `ValidationError(…, code=…)`."""
        self.assertEqual(self.bez_kodu, [])
