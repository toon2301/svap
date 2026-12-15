# -*- coding: utf-8 -*-
"""Ručný výsledok dokončenej časti otvoreného nálezu sa eviduje cez denník a čakanie vo fronte, bez uzavretia nálezu."""
import pytest

from conftest import suhrn
from pomocky import hotove_vstup, nalez_mimo_fronty, ok

VETVA = 'K999'
CAKA = 'Ručný test dokončenej časti (krok 33) po zlúčení a nasadení; výsledok caka, podrobnosti v karte dávky.'
PRAZDNE_HOTOVE = ('Žiadna hotová položka nečaká na zlúčenie ani na ručný test; '
                 'povinnosti pri otvorených položkách pozri vo FRONTE.')


@pytest.fixture
def castocna_davka(kopia):
    """Vyberie otvorený nález vo fronte a dva iné nálezy označí za hotové v skúšobnej vetve, všetko len v kópii dát."""
    udaje = kopia.udaje()
    castocny = next(n for n in udaje['fronta'] if n.isdigit())
    hotove = nalez_mimo_fronty(udaje, 2)
    for n in hotove:
        ok(kopia, 'hotove', '--json', kopia.json('hotove-%d.json' % n, hotove_vstup(n, vetva=VETVA)))
    ok(kopia, 'fronta', 'caka', castocny, '--kto', 'majiteľ', '--text', CAKA)
    return castocny, hotove


def _otvoreny_nalez(kopia, n):
    """Celý zobrazený záznam otvoreného nálezu z modelu kópie, aby test chránil aj jeho pôvodný rozsah a poznámky."""
    return kopia.vyhodnot('next(d for skupina in model.zostav_model().skupiny.values() '
                         'for _, riadky in skupina for d in riadky if d["id"] == %r)' % str(n))


def _stale_caka(kopia, n, popis):
    """Overí čakanie v údajoch, pravidlách výberu aj v skutočnom výpise CLI, hoci hotové položky už nemajú čakajúci test."""
    vystup = ok(kopia, 'stav')
    assert PRAZDNE_HOTOVE in vystup
    assert 'č. %s čaká na majiteľa: %s' % (n, popis) in vystup
    assert kopia.vyhodnot('next(z for z in fronta.FRONTA if z["n"] == %r)["caka"]' % n) == ['majiteľ', popis]
    assert kopia.vyhodnot('fronta_pravidla.dovod_blokovania(next(z for z in fronta.FRONTA if z["n"] == %r), '
                         'model.zostav_model().otvorene_id) is not None' % n, moduly='model, fronta, fronta_pravidla')
    assert n in kopia.udaje()['otvorene_vsetky']


def _dokoncit_hotove_testy(kopia, hotove):
    """Zlúči skúšobnú vetvu a potvrdí len ručné testy hotových nálezov, ktoré neobsahujú sledovanú otvorenú časť."""
    vystup = ok(kopia, 'zlucene', '--vetva', VETVA, '--pr', '#999')
    assert suhrn(vystup)['caka_rucny'] == len(hotove)
    vystup = ok(kopia, 'rucny-test', '--vetva', VETVA, '--nalezy', *hotove,
                '--vysledok', 'prešiel', '--datum', '1. 1. 2027')
    assert suhrn(vystup)['caka_rucny'] == 0


def test_otvorena_cast_stale_caka_po_zluceni_a_uspechu_vsetkych_hotovych_testov(kopia, castocna_davka):
    """Dokončenie ostatných nálezov nezruší samostatný krok 33; príkaz pre hotové nálezy otvorený nález odmietne bez zmeny."""
    castocny, hotove = castocna_davka
    povodny_nalez = _otvoreny_nalez(kopia, castocny)
    rozhodnutia = kopia.vyhodnot('stav.DECISIONS')
    pred = kopia.vyhodnot('next(z for z in fronta.FRONTA if z["n"] == %r)' % castocny)
    assert 'čaká na zlúčenie:' in ok(kopia, 'stav')
    _dokoncit_hotove_testy(kopia, hotove)
    _stale_caka(kopia, castocny, CAKA)
    assert _otvoreny_nalez(kopia, castocny) == povodny_nalez
    assert kopia.vyhodnot('next(z for z in fronta.FRONTA if z["n"] == %r)' % castocny) == pred
    assert kopia.vyhodnot('stav.DECISIONS') == rozhodnutia

    snimka = kopia.snimka()
    kod, vystup = kopia.zapis('rucny-test', '--vetva', VETVA, '--nalezy', castocny,
                             '--vysledok', 'prešiel', '--datum', '2. 1. 2027')
    assert kod == 2 and 'nie sú zlúčené položky vetvy' in vystup
    assert kopia.snimka() == snimka
    assert kopia.build_check()[0] == 0


def test_neuplne_a_neuspesne_overenie_neodblokuje_cast_az_do_vyslovneho_uspechu_majitela(kopia, castocna_davka):
    """Denník zachová všetky reporty; neprešiel ani nevykonané neuvoľní otvorený nález, úplný úspech odstráni len jeho čakanie."""
    castocny, hotove = castocna_davka
    _dokoncit_hotove_testy(kopia, hotove)
    povodny_nalez = _otvoreny_nalez(kopia, castocny)
    povodne_udaje = kopia.udaje()
    povodne_hotove = kopia.vyhodnot('stav.DONE_SINCE')
    rozhodnutia = kopia.vyhodnot('stav.DECISIONS')
    povodna_fronta = kopia.vyhodnot('fronta.FRONTA')
    povodny_dennik = kopia.vyhodnot('stav.ZMENY')
    reporty = []

    for datum, vysledok, rozsah in (('2. 1. 2027', 'neprešiel', 'počítač sk/en, telefón zatiaľ nevykonaný'),
                                    ('3. 1. 2027', 'nevykonané', 'počítač prešiel, telefón sk/en nevykonaný')):
        text = 'Majiteľ: ručný test dokončenej časti nálezu %s, krok 33: %s; %s.' % (castocny, vysledok, rozsah)
        reporty.append(text)
        ok(kopia, 'zmena', '--json', kopia.json('report.json', {'datum': datum, 'text': text}))
        popis = 'Ručný test dokončenej časti, krok 33: %s; čaká oprava alebo úplné overenie, výsledok v karte dávky.' % vysledok
        ok(kopia, 'fronta', 'caka', castocny, '--kto', 'majiteľ', '--text', popis)
        _stale_caka(kopia, castocny, popis)
        assert _otvoreny_nalez(kopia, castocny) == povodny_nalez

    text = ('Majiteľ: ručný test dokončenej časti nálezu %s, krok 33: prešiel; '
            'počítač aj telefón, sk aj en, celý požadovaný rozsah.') % castocny
    reporty.append(text)
    ok(kopia, 'zmena', '--json', kopia.json('report.json', {'datum': '4. 1. 2027', 'text': text}))
    assert kopia.vyhodnot('stav.ZMENY[0]') == ['4. 1. 2027', text]
    # Zápis potvrdenia sám čakanie nemení; uvoľnenie je osobitný posledný krok.
    assert kopia.vyhodnot('bool(next(z for z in fronta.FRONTA if z["n"] == %r).get("caka"))' % castocny)
    ok(kopia, 'fronta', 'volne', castocny)

    assert kopia.udaje() == povodne_udaje
    assert _otvoreny_nalez(kopia, castocny) == povodny_nalez
    assert kopia.vyhodnot('stav.DONE_SINCE') == povodne_hotove
    assert kopia.vyhodnot('stav.DECISIONS') == rozhodnutia
    ocakavana_fronta = [dict(z) for z in povodna_fronta]
    next(z for z in ocakavana_fronta if z['n'] == castocny).pop('caka')
    assert kopia.vyhodnot('fronta.FRONTA') == ocakavana_fronta
    dennik = kopia.vyhodnot('stav.ZMENY')
    assert [zapis[1] for zapis in dennik[:3]] == list(reversed(reporty))
    assert dennik[3:] == povodny_dennik
    vystup = ok(kopia, 'stav')
    assert PRAZDNE_HOTOVE in vystup
    assert 'č. %s čaká na majiteľa:' % castocny not in vystup
    assert kopia.build_check()[0] == 0
