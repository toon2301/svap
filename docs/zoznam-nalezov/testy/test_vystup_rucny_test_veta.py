# -*- coding: utf-8 -*-
"""Veta v časti 7 zoznamu o značke čakajúceho ručného testu musí zodpovedať tomu, čo generátor robí (pripomienka CodeRabbitu k PR #349).

Generátor dá značku „ČAKÁ NA RUČNÝ TEST.“ alebo „RUČNÝ TEST NEPREŠIEL.“ na začiatok textu len zlúčenej položke; nezlúčená položka sa počíta
len medzi čakajúce na zlúčenie a ručný test ju ešte neblokuje (`model._text_hotoveho`, test `test_nezlucena_polozka_je_len_v_cakani_na_zlucenie…`).
Veta v dokumente pritom tvrdila, že značku má každá položka so stavom „caka“, a čitateľ tak čakal značku aj pri nezlúčenej položke.

Moduly sa importujú priamo z repozitára a dáta sa v pamäti dočasne upravia (`monkeypatch`), takže nič sa nezapisuje na disk.
"""
import model
import stav
import vystup


def _uprav_hotovu(monkeypatch, n, **polia):
    """Dočasne (len v pamäti) prepíše polia hotovej položky `n` v `stav.DONE_SINCE`."""
    nove = [dict(d, **polia) if d['n'] == n else dict(d) for d in stav.DONE_SINCE]
    monkeypatch.setattr(stav, 'DONE_SINCE', nove)


def _uvodna_veta_casti_7(dokument):
    """Odsek hneď pod nadpisom časti 7 (veta o evidencii ručného testu)."""
    zaciatok = dokument.index('Ručný test sa eviduje len pri položkách s poľom `rucny_test`')
    return dokument[zaciatok:dokument.index('\n', zaciatok)]


def _nejaka_hotova_polozka():
    return next(d['n'] for d in stav.DONE_SINCE if d.get('zlucene'))


def test_veta_hovori_ze_znacku_ma_len_zlucena_polozka(monkeypatch):
    """Veta v časti 7 spája značku so zlúčenou položkou a o nezlúčenej hovorí, že značku nemá."""
    veta = _uvodna_veta_casti_7(vystup.zostav_dokument(model.zostav_model()))

    assert 'kým má zlúčená položka stav „caka“ alebo „neprešiel“' in veta
    assert '„ČAKÁ NA RUČNÝ TEST.“' in veta and '„RUČNÝ TEST NEPREŠIEL.“' in veta
    assert 'položka, ktorá ešte čaká na zlúčenie, značku nemá' in veta


def test_nezlucena_polozka_s_cakajucim_testom_nema_znacku_a_veta_to_tvrdi_spravne(monkeypatch):
    """Nezlúčená položka s `rucny_test: caka` nemá v riadku značku, čo veta v časti 7 hovorí; po zlúčení ju riadok má."""
    n = _nejaka_hotova_polozka()

    _uprav_hotovu(monkeypatch, n, rucny_test='caka', zlucene=False)
    pred_zlucenim = vystup.zostav_dokument(model.zostav_model())
    assert '| %d | ČAKÁ NA RUČNÝ TEST. ' % n not in pred_zlucenim
    assert 'položka, ktorá ešte čaká na zlúčenie, značku nemá' in _uvodna_veta_casti_7(pred_zlucenim)

    _uprav_hotovu(monkeypatch, n, rucny_test='caka', zlucene=True)
    po_zluceni = vystup.zostav_dokument(model.zostav_model())
    assert '| %d | ČAKÁ NA RUČNÝ TEST. ' % n in po_zluceni
