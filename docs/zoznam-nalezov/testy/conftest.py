# -*- coding: utf-8 -*-
"""Spoločné pomôcky testov skriptu `zapis.py`: každý test dostane vlastnú KÓPIU skutočných dát zoznamu nálezov.

Testy bežia nad kópiou priečinka `docs/zoznam-nalezov` (a súrodeneckého `docs/testing/findings-register.md`, ktorý model číta),
takže overujú správanie na skutočných dátach a nikdy nemenia repozitár. Skript sa spúšťa ako samostatný proces v kópii, rovnako
ako ho spúšťa agent. Rýchle testy bez kópie (úpravy zdrojového textu, formát, model) importujú moduly priamo z repozitára.

Živý zoznam je pri každej rozbehnutej vetve v inom stave (čo čaká na zlúčenie alebo ručný test, na čo čaká fronta), no testy
príkazov potrebujú známy začiatok. Každá kópia preto vychádza z pokojného základu (`neutralny_stav`): rovnaké nálezy, rozhodnutia
a poradie fronty ako v živých dátach, len bez čakania, závislostí a nezlúčených či netestovaných hotových položiek.

Spustenie (z koreňa repozitára): `python -m pytest docs/zoznam-nalezov/testy -q`.
"""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ZDROJ = Path(__file__).resolve().parent.parent
REGISTER = ZDROJ.parent / 'testing' / 'findings-register.md'
PROSTREDIE = {'PYTHONDONTWRITEBYTECODE': '1', 'PYTHONIOENCODING': 'utf-8'}
NEKOPIRUJ = ('__pycache__', 'testy', '.pytest_cache', 'navrhy')  # `navrhy/` sú obrázky (13 MB), build ich nečíta

sys.dont_write_bytecode = True  # testy nesmú vytvárať `__pycache__` v repozitári
if str(ZDROJ) not in sys.path:
    sys.path.insert(0, str(ZDROJ))

SUHRN = re.compile(r'Nálezy spolu (\d+): HNEĎ (\d+), PRED (\d+), PO (\d+); hotové (\d+) '
                   r'\(\+(\d+) čaká na zlúčenie, \+(\d+) čaká na ručný test\)')

KOD_UDAJE = '''
import json, fronta, model, stav
m = model.zostav_model()
print(json.dumps({
    'posledne': m.posledne_cislo,
    'otvorene': sorted(int(i) for i in m.otvorene_id if i.isdigit()),
    'otvorene_vsetky': sorted(m.otvorene_id),
    'fronta': [z['n'] for z in fronta.FRONTA],
    'hotove': [d['n'] for d in stav.DONE_SINCE],
    'rozhodnutia': [d['id'] for d in stav.DECISIONS],
    'rozhodnutia_s_odpovedou': [d['id'] for d in stav.DECISIONS if d.get('odpoved')],
    'vo_vlnach': [i for v in stav.PORADIE for i in v.get('polozky', [])],
    'baliky': {k: list(v) for k, v in model.PORADIE_BALIKOV.items()},
}, ensure_ascii=False))
'''


def suhrn(vystup):
    """Čísla zo súhrnného riadka generátora (`build.py` aj posledný riadok `zapis.py`) ako slovník."""
    najdene = SUHRN.search(vystup)
    assert najdene, 'vo výstupe chýba súhrnný riadok:\n%s' % vystup
    kluce = ('spolu', 'hned', 'pred', 'po', 'hotove', 'caka_zlucenie', 'caka_rucny')
    return dict(zip(kluce, map(int, najdene.groups())))


def _bez_klucov_fronty(text):
    """Text `fronta.py` bez polí `caka` a `po` všetkých záznamov (čakanie na majiteľa alebo Codexa a závislosti)."""
    from zapis_zdroj import Zdroj
    zdroj = Zdroj(text, 'fronta.py')
    for kluc in ('caka', 'po'):
        while True:
            s_klucom = [p for p in zdroj.priradenie('FRONTA').elts if Zdroj.kw(p, kluc) is not None]
            if not s_klucom:
                break
            zdroj = zdroj.odstran_kw(s_klucom[0], kluc)
    return zdroj.text


def _uzavri_hotove(text, nazov):
    """Text súboru s hotovými položkami, v ktorom je každá nezlúčená položka označená za zlúčenú a každý ručný test `caka` alebo
    `neprešiel` za `prešiel` (po každej úprave sa hľadá znova, lebo úprava mení polohy v texte)."""
    from zapis_zdroj import Zdroj
    zdroj = Zdroj(text, nazov)
    while True:
        uprava = None
        for _meno, zoznam in zdroj.zoznamy_prvkov():
            for prvok in zoznam.elts:
                if not Zdroj.je_dict_volanie(prvok):
                    continue
                if Zdroj.hodnota_kw(prvok, 'zlucene') is False:
                    uprava = (prvok, 'zlucene', 'True')
                elif Zdroj.hodnota_kw(prvok, 'rucny_test') in ('caka', 'neprešiel'):
                    uprava = (prvok, 'rucny_test', "'prešiel'")
                if uprava:
                    break
            if uprava:
                break
        if uprava is None:
            return zdroj.text
        zdroj = zdroj.nastav_kw(*uprava)


def neutralny_stav(priecinok):
    """Zmení kópiu dát na pokojný zoznam bez rozbehnutej práce: zo záznamov fronty zmizne čakanie (`caka`) a závislosti (`po`),
    nezlúčené hotové položky sa označia za zlúčené a ručné testy `caka` a `neprešiel` za `prešiel`. Nálezy, rozhodnutia, poradie
    fronty ani texty sa nemenia. `ZOZNAM.md` treba po tejto úprave znova vygenerovať (`build.py`)."""
    priecinok = Path(priecinok)
    fronta_py = priecinok / 'fronta.py'
    fronta_py.write_text(_bez_klucov_fronty(fronta_py.read_text(encoding='utf-8')), encoding='utf-8', newline='\n')
    for cesta in sorted(priecinok.glob('hotove*.py')) + sorted(priecinok.glob('zaznamy_hotove_[0-9][0-9].py')):
        cesta.write_text(_uzavri_hotove(cesta.read_text(encoding='utf-8'), cesta.name), encoding='utf-8', newline='\n')


class Kopia:
    """Kópia priečinka zoznamu v dočasnom adresári s pomôckami na spúšťanie skriptov a čítanie súborov."""

    def __init__(self, koren, zdroj=ZDROJ):
        """Skopíruje priečinok zoznamu `zdroj` (bez `__pycache__`, `testy` a obrázkov z `navrhy`) a register do dočasného koreňa
        `koren`, aby test nikdy nemenil repozitár."""
        self.koren = Path(koren)
        self.priecinok = self.koren / 'docs' / 'zoznam-nalezov'
        shutil.copytree(zdroj, self.priecinok, ignore=shutil.ignore_patterns(*NEKOPIRUJ))
        (self.koren / 'docs' / 'testing').mkdir(parents=True)
        shutil.copy2(REGISTER, self.koren / 'docs' / 'testing' / REGISTER.name)

    def _proces(self, argumenty, vstup=None, env=None):
        """Spustí Python v kópii (`-B`, bajtkód mimo repozitára, výstup v UTF-8); vráti (návratový kód, spojený očistený
        výstup)."""
        beh = subprocess.run([sys.executable, '-B', '-X', 'pycache_prefix=' + str(self.koren / 'pyc'), *map(str, argumenty)],
                             cwd=str(self.priecinok), input=vstup, capture_output=True, text=True, encoding='utf-8',
                             env={**os.environ, **PROSTREDIE, **(env or {})})
        return beh.returncode, (beh.stdout + beh.stderr).strip()

    def spusti(self, skript, *argumenty, vstup=None, env=None):
        """Spustí skript z kópie (`zapis.py`, `build.py`); vráti (návratový kód, výstup)."""
        return self._proces([skript, *argumenty], vstup, env)

    def zapis(self, *argumenty, vstup=None, env=None):
        """Spustí `zapis.py` v kópii s danými argumentmi (a vstupom na štandardný vstup); vráti (kód, výstup)."""
        return self.spusti('zapis.py', *argumenty, vstup=vstup, env=env)

    def build_check(self):
        """Spustí `build.py --check` v kópii: overí model a že `ZOZNAM.md` zodpovedá dátam; vráti (kód, výstup)."""
        return self.spusti('build.py', '--check')

    def vyhodnot(self, vyraz, moduly='model, stav, fronta'):
        """Vyhodnotí Python výraz v kópii (moduly zoznamu sú importované) a vráti jeho hodnotu cez JSON."""
        kod = 'import json, %s\nprint(json.dumps(%s, ensure_ascii=False))' % (moduly, vyraz)
        navrat, vystup = self._proces(['-c', kod])
        assert navrat == 0, vystup
        return json.loads(vystup)

    def udaje(self):
        """Aktuálny stav dát v kópii: otvorené nálezy, fronta, hotové, rozhodnutia, vlny a balíky."""
        navrat, vystup = self._proces(['-c', KOD_UDAJE])
        assert navrat == 0, vystup
        return json.loads(vystup)

    def zaznamovy(self, predpona):
        """Súbor záznamov (`zaznamy_hotove_NN.py`, …), do ktorého skript zapíše ĎALŠÍ záznam; po naplnení súboru je to nový `…_NN.py`."""
        import zapis_data
        return zapis_data.Dataset(self.priecinok).najnovsi_zaznamovy(predpona)

    def posledny_zaznamovy(self, predpona):
        """Najnovší EXISTUJÚCI súbor záznamov danej predpony v kópii."""
        return sorted(p.name for p in self.priecinok.glob('%s_[0-9][0-9].py' % predpona))[-1]

    def text(self, nazov):
        """Aktuálny text súboru `nazov` z priečinka kópie."""
        return (self.priecinok / nazov).read_text(encoding='utf-8')

    def snimka(self):
        """Obsah všetkých súborov kópie (na porovnanie pred a po)."""
        return {str(p.relative_to(self.priecinok)): p.read_bytes()
                for p in sorted(self.priecinok.rglob('*')) if p.is_file() and '__pycache__' not in p.parts}

    def json(self, nazov, obsah):
        """Zapíše vstupný JSON do kópie a vráti jeho cestu."""
        cesta = self.koren / nazov
        cesta.write_text(json.dumps(obsah, ensure_ascii=False, indent=2), encoding='utf-8')
        return cesta


@pytest.fixture(scope='session')
def pokojny_zaklad(tmp_path_factory):
    """Fixture: spoločná kópia živých dát v pokojnom stave (`neutralny_stav`) s znova vygenerovaným `ZOZNAM.md`; z nej vychádza
    každá `kopia`. Vzniká raz za beh testov."""
    zaklad = Kopia(tmp_path_factory.mktemp('zaklad'))
    neutralny_stav(zaklad.priecinok)
    kod, vystup = zaklad.spusti('build.py')
    assert kod == 0, 'pokojný základ kópie je neplatný:\n%s' % vystup
    return zaklad.priecinok


@pytest.fixture
def kopia(tmp_path, pokojny_zaklad):
    """Fixture: čerstvá kópia dát zoznamu pre jeden test (v `tmp_path`, po teste sa zahodí); vychádza z pokojného základu živých
    dát, takže test nezávisí od toho, čo práve čaká na zlúčenie, ručný test alebo majiteľa."""
    return Kopia(tmp_path, pokojny_zaklad)
