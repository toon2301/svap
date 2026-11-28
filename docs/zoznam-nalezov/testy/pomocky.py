# -*- coding: utf-8 -*-
"""Pomôcky testov príkazov skriptu `zapis.py` (`test_prikazy.py`, `test_prikazy_fronta.py`, `test_postupnost.py`): vstupy a výber nálezov."""
import pytest

from conftest import suhrn

NEBEZPECNY_TEXT = "Apostrof ' a obrátená lomka \\ a zvislítko | a úvodzovky \"x\" a `kód` a ľščťžýáíé 🙂 {x} %s"


def build(k):
    """Spustí `build.py` v kópii, overí úspech a vráti súhrnné čísla zo záverečného riadka (`suhrn`)."""
    kod, vystup = k.spusti('build.py')
    assert kod == 0, vystup
    return suhrn(vystup)


def ok(k, *argumenty, **kw):
    """Spustí `zapis.py` v kópii, overí návratový kód 0 a vráti jeho výstup."""
    kod, vystup = k.zapis(*argumenty, **kw)
    assert kod == 0, vystup
    return vystup


def novy_vstup(u, skupina='P', **zmeny):
    """Platný vstup príkazu `novy` (balík je prvý z danej skupiny podľa údajov `u`); `zmeny` prepíšu jednotlivé polia."""
    vstup = {'skupina': skupina, 'dopad': 'S', 'zlozitost': 'M', 'balik': u['baliky'][skupina][0],
             'kratko': 'krátky názov', 'co': 'Čo sa deje a kde.', 'poznamka': 'JASNÉ poznámka.', 'zdroj': 'ručný test majiteľa'}
    vstup.update(zmeny)
    return vstup


def hotove_vstup(n, **zmeny):
    """Platný vstup príkazu `hotove` pre nález `n` (vetva K64, PR #345, čaká na zlúčenie, ručný test čaká);
    `zmeny` prepíšu jednotlivé polia."""
    vstup = {'n': n, 'vetva': 'K64', 'pr': '#345', 'zlucene': False, 'rucny_test': 'caka',
             'text': 'HOTOVÉ (K64, PR #345, čaká na zlúčenie). Oprava a overenie.'}
    vstup.update(zmeny)
    return vstup


def volny_nalez(u):
    """Otvorený nález, ktorý nie je vo fronte ani vo vlnách poradia."""
    for n in u['otvorene']:
        if str(n) not in u['fronta'] and str(n) not in u['vo_vlnach']:
            return n
    pytest.skip('v dátach nie je otvorený nález mimo fronty a vĺn')


def nalez_vo_fronte_a_vlne(u):
    """Otvorený nález, ktorý je vo fronte aj vo vlne poradia; ak taký v dátach nie je, test sa preskočí."""
    for n in u['otvorene']:
        if str(n) in u['fronta'] and str(n) in u['vo_vlnach']:
            return n
    pytest.skip('v dátach nie je otvorený nález vo fronte aj vo vlne poradia')


def nalez_mimo_fronty(u, kolko=1):
    """`kolko` otvorených nálezov (čísla ako `int`), ktoré nie sú vo fronte."""
    najdene = [n for n in u['otvorene'] if str(n) not in u['fronta']][:kolko]
    assert len(najdene) == kolko
    return najdene


def rozhodnutie_vstup(**zmeny):
    """Platný vstup príkazu `rozhodnutie` bez odpovede (nová otázka pre majiteľa); `zmeny` prepíšu jednotlivé polia."""
    vstup = {'tema': 'Skúšobná téma', 'otazka': 'Čo presne rozhodnúť?', 'odporucanie': 'Odporúčam áno.', 'kedy': 'pred ďalšou dávkou'}
    vstup.update(zmeny)
    return vstup


def pridaj_vstup(n, **zmeny):
    """Platný vstup príkazu `fronta pridaj` pre nález `n` (dávka K65); `zmeny` prepíšu jednotlivé polia."""
    vstup = {'n': str(n), 'davka': 'K65', 'co': 'Skúšobná práca.', 'preco': 'JASNÉ (skúška).'}
    vstup.update(zmeny)
    return vstup


def bez_cakania(kopia):
    """Zruší v kópii čakanie všetkých položiek fronty (`fronta volne`): živé dáta majú čakajúce položky a testy, ktoré
    predpokladajú voľné pozície na začiatku fronty, tak začínajú zo známeho stavu (nezávisia od toho, kto práve na čo čaká)."""
    for n in kopia.vyhodnot('[z["n"] for z in fronta.FRONTA if z.get("caka")]'):
        ok(kopia, 'fronta', 'volne', n)


def otazka_pre_majitela(kopia):
    """Zapíše do kópie vlastnú nezodpovedanú otázku (`rozhodnutie` bez odpovede) a vráti jej `R<n>`: testy tak nezávisia od toho,
    ktoré rozhodnutia majiteľ v živých dátach zatiaľ nezodpovedal."""
    ok(kopia, 'rozhodnutie', '--json', kopia.json('otazka.json', rozhodnutie_vstup()))
    return kopia.udaje()['rozhodnutia'][-1]


def nezodpovedane_rozhodnutie_v_stav_py(kopia):
    """Zmení v kópii JEDNO už zodpovedané rozhodnutie zapísané priamo v `stav.py` (R1 až R12) na nezodpovedané (odstráni mu `odpoved`
    a `datum`) a vráti jeho `R<n>`: test odpovede na takto uložené rozhodnutie nezávisí od aktuálnych odpovedí majiteľa."""
    from zapis_zdroj import Zdroj
    cesta = kopia.priecinok / 'stav.py'
    zdroj = Zdroj(cesta.read_text(encoding='utf-8'), 'stav.py')
    identifikator = next(Zdroj.hodnota_kw(p, 'id') for p in zdroj.priradenie('DECISIONS').elts
                         if Zdroj.kw(p, 'odpoved') is not None and Zdroj.kw(p, 'datum') is not None)
    for kluc in ('odpoved', 'datum'):
        zdroj = zdroj.odstran_kw(zdroj.najdi_dict_volanie('id', identifikator, zoznam='DECISIONS')[2], kluc)
    cesta.write_text(zdroj.text, encoding='utf-8', newline='\n')
    return identifikator
