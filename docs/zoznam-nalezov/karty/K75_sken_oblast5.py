# -*- coding: utf-8 -*-
"""Sken backendu (parser Pythonu, bez testov a migrácií): chybové texty používateľom viditeľné v odpovediach.

Hľadá miesta, kde backend posiela text chyby: `ValidationError(...)`, výnimky DRF s textom, `Response`/`JsonResponse` so slovníkom s
kľúčom `error`/`message`/`detail` a stavom 4xx/5xx, `HttpResponseForbidden(...)` a podobné, `error_messages` v poliach serializérov,
`BasePermission.message` a správy WebSocketu. Pri každom zaznamená, či má kód (`code=` pri výnimkách, kľúč `error_code` pri odpovediach)
a stav odpovede. Pomocníci `error_response`, `json_error_response` a `validation_envelope_response` kód vždy nesú, preto sa neevidujú.
Výstup: JSON so zoznamom nálezov (súbor, riadok, druh, stav, kód, text, funkcia).

Použitie (z koreňa repozitára): `python3 docs/zoznam-nalezov/karty/K75_sken_oblast5.py vystup.json`.
Čo sken NEZACHYTÍ: texty v slovníkoch a konštantách, texty predávané pomocníkom s vlastným názvom, `HttpResponse` s textom, text zo premennej
(napríklad `message = "…"`), predvolené hlášky DRF a Djanga. Pozri `karty/K75_podklady_oblast5.md`, kapitola 1. Sken nevie, či text používateľ uvidí:
to treba overiť vo frontende.
"""
import ast
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[3] / 'backend'  # karty -> zoznam-nalezov -> docs -> koreň repozitára
VYNECHAJ_ADRESARE = {'test', 'tests', 'migrations', 'htmlcov', '__pycache__', 'management', 'venv', 'node_modules'}
DRF_VYNIMKY = {'PermissionDenied', 'NotFound', 'ParseError', 'AuthenticationFailed', 'NotAuthenticated', 'Throttled',
               'MethodNotAllowed', 'NotAcceptable', 'UnsupportedMediaType', 'APIException'}
HTTP_ODPOVEDE = {'HttpResponseForbidden', 'HttpResponseBadRequest', 'HttpResponseNotFound', 'HttpResponseNotAllowed',
                 'HttpResponseServerError', 'HttpResponseGone'}
KLUCE_TEXTU = ('error', 'message', 'detail', 'reason', 'non_field_errors')
KLUCE_KODU = {'error_code', 'code'}
POMOCNICI_S_KODOM = {'error_response', 'json_error_response', 'validation_envelope_response'}


def meno_volania(uzol):
    """Vráti názov volanej funkcie alebo posledný člen metódy."""
    f = uzol.func
    if isinstance(f, ast.Name):
        return f.id
    if isinstance(f, ast.Attribute):
        return f.attr
    return ''


def text_z_uzla(uzol):
    """Text z literálu, f-reťazca alebo volania gettext (`_`, `gettext`, `_lazy`); inak `None`."""
    if isinstance(uzol, ast.Constant) and isinstance(uzol.value, str):
        return uzol.value
    if isinstance(uzol, ast.JoinedStr):
        casti = []
        for c in uzol.values:
            if isinstance(c, ast.Constant) and isinstance(c.value, str):
                casti.append(c.value)
            else:
                casti.append('{…}')
        return ''.join(casti)
    if isinstance(uzol, ast.Call) and meno_volania(uzol) in {'_', 'gettext', 'gettext_lazy', '_lazy', 'ugettext'} and uzol.args:
        return text_z_uzla(uzol.args[0])
    if isinstance(uzol, ast.BinOp) and isinstance(uzol.op, ast.Add):
        a, b = text_z_uzla(uzol.left), text_z_uzla(uzol.right)
        if a is not None and b is not None:
            return a + b
    if isinstance(uzol, ast.BinOp) and isinstance(uzol.op, ast.Mod):
        return text_z_uzla(uzol.left)
    if isinstance(uzol, ast.Call) and isinstance(uzol.func, ast.Attribute) and uzol.func.attr == 'format':
        return text_z_uzla(uzol.func.value)
    return None


def texty_validacie(uzol):
    """Rozbalí literály aj vnorené zoznamy a n-tice chýb jedného poľa."""
    if isinstance(uzol, (ast.List, ast.Tuple)):
        for prvok in uzol.elts:
            yield from texty_validacie(prvok)
    else:
        text = text_z_uzla(uzol)
        if text and text.strip():
            yield text


def stav_z_volania(uzol):
    """Prečíta pomenovaný parameter status pri vytváraní odpovede."""
    for k in uzol.keywords:
        if k.arg == 'status':
            v = k.value
            if isinstance(v, ast.Attribute):
                return v.attr  # napr. HTTP_400_BAD_REQUEST
            if isinstance(v, ast.Constant):
                return str(v.value)
            return '?'
    return None


def je_chybovy_stav(stav):
    """Rozpozná číselný alebo pomenovaný stav chyby HTTP."""
    if stav is None:
        return False
    if stav.startswith('HTTP_'):
        c = stav.split('_')[1]
        return c.isdigit() and int(c) >= 400
    return stav.isdigit() and int(stav) >= 400


class Skener(ast.NodeVisitor):
    """Zbiera chybové literály a kontext ich použitia v jednom module."""
    def __init__(self, cesta):
        """Pripraví zoznam nálezov a zásobníky názvov pre zdrojový súbor."""
        self.cesta = cesta
        self.funkcie = []
        self.triedy = []
        self.nalezy = []

    def pridaj(self, uzol, druh, text, kod, stav=None, pole=None):
        """Zapíše text, pole a miesto nálezu do výstupného zoznamu."""
        self.nalezy.append(dict(
            subor=self.cesta, riadok=uzol.lineno, druh=druh, stav=stav, kod=kod, pole=pole,
            text=(text or '')[:140], funkcia='.'.join(self.triedy + self.funkcie[-1:]) or '<modul>'))

    def visit_ClassDef(self, uzol):
        """Zachytí správu oprávnenia a spracuje telo triedy v jej kontexte."""
        self.triedy.append(uzol.name)
        # BasePermission.message = "..."
        zakladne = {b.id if isinstance(b, ast.Name) else getattr(b, 'attr', '') for b in uzol.bases}
        if 'BasePermission' in zakladne or any('Permission' in z for z in zakladne):
            for s in uzol.body:
                if isinstance(s, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'message' for t in s.targets):
                    t = text_z_uzla(s.value)
                    if t and t.strip():
                        self.pridaj(s, 'permission.message', t, False)
        self.generic_visit(uzol)
        self.triedy.pop()

    def visit_FunctionDef(self, uzol):
        """Počas prechodu telom funkcie uchováva jej názov pre hlásenie."""
        self.funkcie.append(uzol.name)
        self.generic_visit(uzol)
        self.funkcie.pop()

    visit_AsyncFunctionDef = visit_FunctionDef

    def visit_Call(self, uzol):
        """Zaznamená chybové hodnoty v podporovaných volaniach a prejde ich potomkov."""
        meno = meno_volania(uzol)
        if meno == 'ValidationError':
            kod = any(k.arg == 'code' for k in uzol.keywords) or len(uzol.args) > 1
            if uzol.args:
                prvy = uzol.args[0]
                if isinstance(prvy, ast.Dict):
                    for k, v in zip(prvy.keys, prvy.values):
                        nazov = k.value if isinstance(k, ast.Constant) else '?'
                        for text in texty_validacie(v):
                            self.pridaj(uzol, 'ValidationError(dict)', text, kod, pole=nazov)
                else:
                    druh = 'ValidationError(list)' if isinstance(prvy, (ast.List, ast.Tuple)) else 'ValidationError'
                    for text in texty_validacie(prvy):
                        self.pridaj(uzol, druh, text, kod)
        elif meno in DRF_VYNIMKY and uzol.args:
            t = text_z_uzla(uzol.args[0])
            if t and t.strip():
                self.pridaj(uzol, 'vynimka DRF: ' + meno, t, any(k.arg == 'code' for k in uzol.keywords))
        elif meno in HTTP_ODPOVEDE and uzol.args:
            t = text_z_uzla(uzol.args[0])
            if t and t.strip():
                self.pridaj(uzol, meno, t, False)
        elif meno in {'Response', 'JsonResponse', 'JSONResponse'} and uzol.args and isinstance(uzol.args[0], ast.Dict):
            d = uzol.args[0]
            kluce = {k.value: v for k, v in zip(d.keys, d.values) if isinstance(k, ast.Constant) and isinstance(k.value, str)}
            stav = stav_z_volania(uzol)
            ma_kod = any(k in kluce for k in KLUCE_KODU)
            for kluc in KLUCE_TEXTU:
                if kluc in kluce:
                    t = text_z_uzla(kluce[kluc])
                    if t and t.strip():
                        self.pridaj(uzol, meno + '[' + kluc + ']', t, ma_kod, stav=stav or '200?')
        elif meno in {'CharField', 'EmailField', 'IntegerField', 'ChoiceField', 'URLField', 'ImageField', 'FileField',
                      'DecimalField', 'ListField', 'BooleanField', 'DateField', 'DateTimeField', 'FloatField',
                      'SerializerMethodField', 'PrimaryKeyRelatedField', 'SlugRelatedField', 'JSONField'}:
            for k in uzol.keywords:
                if k.arg == 'error_messages' and isinstance(k.value, ast.Dict):
                    for kk, vv in zip(k.value.keys, k.value.values):
                        t = text_z_uzla(vv)
                        if t and t.strip():
                            self.pridaj(uzol, 'error_messages', t, False, pole=getattr(kk, 'value', '?'))
        elif meno in {'send_json', 'send'} and uzol.args and isinstance(uzol.args[0], ast.Dict):
            d = uzol.args[0]
            kluce = {k.value: v for k, v in zip(d.keys, d.values) if isinstance(k, ast.Constant) and isinstance(k.value, str)}
            for kluc in KLUCE_TEXTU:
                if kluc in kluce:
                    t = text_z_uzla(kluce[kluc])
                    if t and t.strip():
                        self.pridaj(uzol, 'websocket[' + kluc + ']', t, any(k in kluce for k in KLUCE_KODU))
        self.generic_visit(uzol)


def hlavne():
    """Prejde backend a uloží nálezy do zadaného súboru JSON."""
    if len(sys.argv) != 2:
        print('Použitie: python3 K75_sken_oblast5.py vystup.json', file=sys.stderr)
        sys.exit(2)
    vysledok = []
    for p in sorted(ROOT.rglob('*.py')):
        casti = set(p.relative_to(ROOT).parts)
        if casti & VYNECHAJ_ADRESARE or p.name.startswith('test_') or p.name == 'conftest.py':
            continue
        try:
            strom = ast.parse(p.read_text(encoding='utf-8'))
        except SyntaxError:
            continue
        s = Skener(str(p.relative_to(ROOT)))
        s.visit(strom)
        vysledok.extend(s.nalezy)
    with open(sys.argv[1], 'w', encoding='utf-8') as vystup:
        json.dump(vysledok, vystup, ensure_ascii=False, indent=1)
    print('nálezov spolu:', len(vysledok))


if __name__ == '__main__':
    hlavne()
