# -*- coding: utf-8 -*-
"""Výsledok ručného testu patrí len overeným nálezom; chybný výber nesmie zmeniť ani časť dávky."""
import copy
from types import SimpleNamespace

import pytest

import zapis_data
import zapis_operacie as op
import zapis_transakcia as tr
from pomocky import hotove_vstup, nalez_mimo_fronty, ok

VETVA = 'K999'
DATUM = '1. 1. 2027'


@pytest.fixture
def davka(kopia):
    """Pripraví v kópii tri čakajúce položky a položky inej vetvy či stavu, bez zmeny živých dát."""
    udaje = kopia.udaje()
    mena = ('prvy', 'druhy', 'opakovany', 'ina_vetva', 'nezluceny', 'bez_testu', 'uzavrety')
    cisla = dict(zip(mena, nalez_mimo_fronty(udaje, len(mena))))
    vstupy = [hotove_vstup(n, vetva=VETVA, zlucene=True) for n in cisla.values()]
    vstupy[2]['rucny_test'] = 'neprešiel'
    vstupy[3]['vetva'] = 'K998'
    vstupy[4]['zlucene'] = False
    vstupy[5]['rucny_test'] = None
    vstupy[6]['rucny_test'] = 'prešiel'
    kod, vystup = kopia.spusti('-c', '''
from pathlib import Path
import zapis_data, zapis_operacie as op, zapis_transakcia as tr
ds, ctx = zapis_data.Dataset(Path.cwd()), op.nacitaj_kontext()
for vstup in %r:
    op.hotove(ds, ctx, vstup)
tr.vykonaj(ds)
''' % vstupy)
    assert kod == 0, vystup
    cisla['otvoreny'] = next(n for n in udaje['otvorene'] if n not in cisla.values())
    cisla['neexistujuci'] = udaje['posledne'] + 100
    return cisla


def _prikaz(*nalezy, vysledok='prešiel'):
    """Argumenty skutočného CLI s voliteľným výberom nálezov a zadaným výsledkom."""
    argumenty = ['rucny-test', '--vetva', VETVA, '--vysledok', vysledok, '--datum', DATUM]
    return argumenty + (['--nalezy', *map(str, nalezy)] if nalezy else [])


def _kontext(kopia):
    """Kontext ručného testu načítaný zo skutočných dát kópie, vrátane doterajšej histórie položiek."""
    return SimpleNamespace(hotove=kopia.vyhodnot('stav.DONE_SINCE'))


def test_vybrany_jeden_nalez_nepotvrdi_ostatne_testy_vetvy(kopia, davka):
    """Overenie jedného scenára uzavrie len zvolený nález; ostatné stavy aj texty ostanú presne rovnaké."""
    pred = _kontext(kopia).hotove
    overeny = davka['prvy']
    vystup = ok(kopia, *_prikaz(overeny), '--poznamka', 'Overený iba prvý scenár.')
    po = _kontext(kopia).hotove
    assert [d for d in po if d['n'] != overeny] == [d for d in pred if d['n'] != overeny]
    zaznam = next(d for d in po if d['n'] == overeny)
    assert zaznam['rucny_test'] == 'prešiel'
    assert 'RUČNÝ TEST MAJITEĽA (%s): prešiel. Overený iba prvý scenár.' % DATUM in zaznam['text']
    assert 'Nález č. %d: ručný test prešiel.' % overeny in vystup
    assert kopia.build_check()[0] == 0


def test_vyber_viacerych_nalezov_zachova_nevybrane_a_dovoli_opakovanie_nepresleho_testu(kopia, davka):
    """Explicitný výber môže zahrnúť viac nálezov aj opakovanie neprešlého testu; nevybraný ďalej čaká."""
    pred = _kontext(kopia).hotove
    vybrane = [davka['prvy'], davka['opakovany']]
    ok(kopia, *_prikaz(*vybrane, vysledok='neprešiel'), '--poznamka', 'Opakovať vybrané scenáre.')
    ok(kopia, *_prikaz(*vybrane))
    po = _kontext(kopia).hotove
    assert [d for d in po if d['n'] not in vybrane] == [d for d in pred if d['n'] not in vybrane]
    for zaznam in (d for d in po if d['n'] in vybrane):
        assert zaznam['rucny_test'] == 'prešiel'
        assert 'Opakovať vybrané scenáre.' in zaznam['text']
        assert zaznam['text'].index(': neprešiel.') < zaznam['text'].index(': prešiel.')
    assert next(d for d in po if d['n'] == davka['druhy'])['rucny_test'] == 'caka'


@pytest.mark.parametrize('na_sucho', [False, True], ids=['ostry_zapis', 'na_sucho'])
def test_bez_vyberu_sa_viac_cakajucich_poloziek_odmietne_bez_zmeny(kopia, davka, na_sucho):
    """Nejednoznačný hromadný výsledok sa nezapíše ani pri suchom behu; CLI vysvetlí povinný výber."""
    pred = kopia.snimka()
    argumenty = (['--na-sucho'] if na_sucho else []) + _prikaz()
    kod, vystup = kopia.zapis(*argumenty)
    assert kod == 2 and '--nalezy' in vystup and 'viac položiek' in vystup
    assert kopia.snimka() == pred


@pytest.mark.parametrize('chybny', ['ina_vetva', 'nezluceny', 'bez_testu', 'uzavrety', 'otvoreny', 'neexistujuci'])
def test_cli_odmietne_cely_vyber_ak_druhy_nalez_nesplna_podmienky(kopia, davka, chybny):
    """Platný prvý nález sa nesmie potvrdiť, ak ďalší neexistuje, patrí inej vetve, nie je zlúčený alebo nečaká."""
    pred = kopia.snimka()
    kod, vystup = kopia.zapis(*_prikaz(davka['prvy'], davka[chybny]))
    assert kod == 2 and 'nie sú zlúčené položky vetvy' in vystup
    assert kopia.snimka() == pred


@pytest.mark.parametrize('chybny', ['0', '-1', 'abc', '1.5'])
def test_cli_odmietne_neplatne_cislo_bez_ciastoceho_zapisu(kopia, davka, chybny):
    """Nula, záporné číslo ani text za platným číslom nesmú čiastočne zapísať výsledok."""
    pred = kopia.snimka()
    kod, _vystup = kopia.zapis(*_prikaz(davka['prvy'], chybny))
    assert kod == 2
    assert kopia.snimka() == pred


def test_cli_odmietne_prazdny_vyber_a_duplicity_aj_cez_opakovany_prepinac(kopia, davka):
    """Prázdny zoznam a opakované čísla sa odmietnu vrátane zopakovania prepínača `--nalezy`."""
    pred = kopia.snimka()
    for argumenty in (_prikaz() + ['--nalezy'], _prikaz(davka['prvy'], davka['prvy']),
                      _prikaz(davka['prvy']) + ['--nalezy', str(davka['prvy'])]):
        kod, _vystup = kopia.zapis(*argumenty)
        assert kod == 2
        assert kopia.snimka() == pred


def test_priama_operacia_overi_cely_vyber_pred_zmenou_datasetu_aj_kontextu(kopia, davka):
    """Chybná druhá položka, typy aj nejednoznačnosť nechajú nezmenené dáta v pamäti, kontext aj súbory."""
    prvy = davka['prvy']
    vybery = [None, [], '123', [prvy, prvy], [prvy, 0], [prvy, -1], [prvy, True], [prvy, 1.5], [prvy, str(prvy)]]
    vybery += [[prvy, davka[meno]] for meno in ('ina_vetva', 'nezluceny', 'bez_testu', 'uzavrety', 'otvoreny', 'neexistujuci')]
    pred = kopia.snimka()
    for vyber in vybery:
        ds, ctx = zapis_data.Dataset(kopia.priecinok), _kontext(kopia)
        kontext_pred = copy.deepcopy(ctx.hotove)
        with pytest.raises(op.ChybaVstupu):
            op.rucny_test(ds, ctx, VETVA, 'prešiel', DATUM, None, vyber)
        assert ds.zmeny() == {}
        assert ctx.hotove == kontext_pred
        assert kopia.snimka() == pred


def test_jedina_cakajuca_polozka_zachova_volanie_bez_noveho_argumentu(kopia, davka):
    """Po potvrdení dvoch vybraných nálezov posledný dovolí staré priame volanie aj CLI bez výberu."""
    ok(kopia, *_prikaz(davka['prvy'], davka['opakovany']))
    ds, ctx = zapis_data.Dataset(kopia.priecinok), _kontext(kopia)
    op.rucny_test(ds, ctx, VETVA, 'neprešiel', DATUM, None)
    tr.vykonaj(ds)
    ok(kopia, *_prikaz())
    assert next(d for d in _kontext(kopia).hotove if d['n'] == davka['druhy'])['rucny_test'] == 'prešiel'


def test_suchy_beh_overi_explicitny_vyber_a_nezmeni_ani_jeden_subor(kopia, davka):
    """Platný výber prejde generátorom v dočasnej kópii a po sebe nezanechá zápis ani iný výsledok testov."""
    pred = kopia.snimka()
    vystup = ok(kopia, '--na-sucho', *_prikaz(davka['prvy'], davka['opakovany']))
    assert 'NA SUCHO' in vystup
    assert kopia.snimka() == pred
    assert kopia.build_check()[0] == 0


def test_chyba_kontroly_vrati_vsetky_vybrane_vysledky_aj_zoznam(kopia, davka, monkeypatch):
    """Zlyhanie generátora po zápise viacerých vybraných nálezov obnoví dátové súbory aj `ZOZNAM.md`."""
    ds, ctx = zapis_data.Dataset(kopia.priecinok), _kontext(kopia)
    op.rucny_test(ds, ctx, VETVA, 'prešiel', DATUM, None, [davka['prvy'], davka['opakovany']])
    pred = kopia.snimka()

    def pokazena_kontrola(priecinok, argumenty=()):
        """Simuluje generátor, ktorý prepísal dokument a následne ohlásil chybu."""
        (priecinok / 'ZOZNAM.md').write_text('Neplatný výstup.', encoding='utf-8')
        return 1, 'Skúšobné zlyhanie kontroly.'

    monkeypatch.setattr(tr, 'spusti_build', pokazena_kontrola)
    with pytest.raises(tr.ChybaKontroly, match='Skúšobné zlyhanie kontroly'):
        tr.vykonaj(ds)
    assert kopia.snimka() == pred
