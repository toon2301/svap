# -*- coding: utf-8 -*-
"""Testy pokojného základu kópie dát (`neutralny_stav` a fixture `pokojny_zaklad` v `conftest.py`): testy príkazov začínajú zo
známeho stavu zoznamu bez ohľadu na to, čo práve čaká na zlúčenie, ručný test alebo majiteľa.

Prvé tri testy bežia na vymyslených súboroch, posledný overuje základ vytvorený zo skutočných dát.
"""
import fronta
import model
import stav

from conftest import neutralny_stav

FRONTA_S_CAKANIM = (
    '# -*- coding: utf-8 -*-\n'
    'FRONTA = [\n'
    "    dict(n='1', davka='K1', co='a', preco='JASNÉ a'),\n"
    "    dict(n='2', davka='K1', co='b', preco='JASNÉ b',\n"
    "         caka=('majiteľ', 'overiť')),\n"
    "    dict(n='3', davka='K2', co='c', preco='JASNÉ c', po=['1'],\n"
    "         caka=('Codex', 'x')),\n"
    "    dict(n='4', davka='K2', co='d', preco='NEJASNÉ d', po=['1', '2']),\n"
    ']\n'
)
FRONTA_BEZ_CAKANIA = (
    '# -*- coding: utf-8 -*-\n'
    'FRONTA = [\n'
    "    dict(n='1', davka='K1', co='a', preco='JASNÉ a'),\n"
    "    dict(n='2', davka='K1', co='b', preco='JASNÉ b'),\n"
    "    dict(n='3', davka='K2', co='c', preco='JASNÉ c'),\n"
    "    dict(n='4', davka='K2', co='d', preco='NEJASNÉ d'),\n"
    ']\n'
)
HOTOVE_ROZBEHNUTE = (
    '# -*- coding: utf-8 -*-\n'
    'DONE_SINCE_X = [\n'
    "    dict(n=10, vetva='K1', pr=None, zlucene=False, rucny_test='caka', text='HOTOVÉ a'),\n"
    "    dict(n=11, vetva='K2', pr='#1', zlucene=True, rucny_test='neprešiel', text='HOTOVÉ b'),\n"
    "    dict(n=12, vetva='K3', pr='#2', zlucene=True, rucny_test='prešiel', text='HOTOVÉ c'),\n"
    "    dict(n=13, vetva='K4', pr='#3', zlucene=True, text='HOTOVÉ d'),\n"
    "    dict(n=14, vetva='K5', pr='#4', zlucene=False, text='HOTOVÉ e'),\n"
    ']\n'
)
HOTOVE_POKOJNE = (
    '# -*- coding: utf-8 -*-\n'
    'DONE_SINCE_X = [\n'
    "    dict(n=10, vetva='K1', pr=None, zlucene=True, rucny_test='prešiel', text='HOTOVÉ a'),\n"
    "    dict(n=11, vetva='K2', pr='#1', zlucene=True, rucny_test='prešiel', text='HOTOVÉ b'),\n"
    "    dict(n=12, vetva='K3', pr='#2', zlucene=True, rucny_test='prešiel', text='HOTOVÉ c'),\n"
    "    dict(n=13, vetva='K4', pr='#3', zlucene=True, text='HOTOVÉ d'),\n"
    "    dict(n=14, vetva='K5', pr='#4', zlucene=True, text='HOTOVÉ e'),\n"
    ']\n'
)


def _priprav(tmp_path, fronta_text, hotove_text):
    """Vymyslený priečinok zoznamu len s `fronta.py` a jedným súborom hotových položiek; vráti jeho cestu."""
    (tmp_path / 'fronta.py').write_text(fronta_text, encoding='utf-8', newline='\n')
    (tmp_path / 'hotove_x.py').write_text(hotove_text, encoding='utf-8', newline='\n')
    return tmp_path


def test_neutralny_stav_odstrani_cakanie_a_zavislosti_zo_vsetkych_zaznamov_fronty(tmp_path):
    """Z fronty zmizne `caka` aj `po` (aj keď je jedno z nich na samostatnom riadku alebo sú obe v jednom zázname); ostatné
    polia a poradie ostanú."""
    neutralny_stav(_priprav(tmp_path, FRONTA_S_CAKANIM, HOTOVE_POKOJNE))

    assert (tmp_path / 'fronta.py').read_text(encoding='utf-8') == FRONTA_BEZ_CAKANIA


def test_neutralny_stav_oznaci_nezlucene_za_zlucene_a_cakajuce_alebo_nepresle_testy_za_presle(tmp_path):
    """Nezlúčené položky sa označia za zlúčené, ručné testy `caka` a `neprešiel` za `prešiel`; položka bez ručného testu, položka
    s testom `prešiel` a texty ostanú."""
    neutralny_stav(_priprav(tmp_path, FRONTA_BEZ_CAKANIA, HOTOVE_ROZBEHNUTE))

    assert (tmp_path / 'hotove_x.py').read_text(encoding='utf-8') == HOTOVE_POKOJNE


def test_neutralny_stav_pokojny_zoznam_nezmeni_ani_bajt_a_druhe_spustenie_nic_nezmeni(tmp_path):
    """Pokojný zoznam (nič nečaká) sa nezmení a opakované spustenie dá ten istý výsledok (nič sa neprepisuje navyše)."""
    priecinok = _priprav(tmp_path, FRONTA_BEZ_CAKANIA, HOTOVE_POKOJNE)

    neutralny_stav(priecinok)
    neutralny_stav(priecinok)

    assert (priecinok / 'fronta.py').read_text(encoding='utf-8') == FRONTA_BEZ_CAKANIA
    assert (priecinok / 'hotove_x.py').read_text(encoding='utf-8') == HOTOVE_POKOJNE


def test_pokojny_zaklad_zo_skutocnych_dat_je_platny_bez_cakania_a_zachova_nalezy_rozhodnutia_a_poradie(kopia):
    """Kópia zo skutočných dát je platná (`build.py --check`), nič v nej nečaká na zlúčenie, ručný test ani majiteľa v rade a má
    rovnaké otvorené nálezy, poradie fronty, hotové položky a rozhodnutia ako živé dáta."""
    assert kopia.build_check()[0] == 0
    caka_alebo_po = kopia.vyhodnot('[z["n"] for z in fronta.FRONTA if z.get("caka") or z.get("po")]')
    nezlucene_alebo_netestovane = kopia.vyhodnot(
        '[d["n"] for d in stav.DONE_SINCE if not d.get("zlucene") or d.get("rucny_test") in ("caka", "neprešiel")]')
    assert caka_alebo_po == [] and nezlucene_alebo_netestovane == []

    u = kopia.udaje()
    assert u['otvorene_vsetky'] == sorted(model.zostav_model().otvorene_id)
    assert u['fronta'] == [z['n'] for z in fronta.FRONTA]
    assert u['hotove'] == [d['n'] for d in stav.DONE_SINCE]
    assert u['rozhodnutia'] == [d['id'] for d in stav.DECISIONS]
    assert u['rozhodnutia_s_odpovedou'] == [d['id'] for d in stav.DECISIONS if d.get('odpoved')]
