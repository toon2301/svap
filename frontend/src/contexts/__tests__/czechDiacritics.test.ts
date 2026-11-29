import cs from '../../../messages/cs.json';

/**
 * Nález 176 (krok 6): české texty mali v súbore prekladov vypadnutú diakritiku („Zadost byla zrusena.“ namiesto „Žádost byla zrušena.“).
 * Opravených je 31 hodnôt. Očakávané znenie je zapísané výslovne (nie odvodené zo súboru), aby test zlyhal, keď sa ktorákoľvek
 * hodnota vráti k tvaru bez diakritiky alebo sa zmení bez vedomia.
 */

const OPRAVENE: ReadonlyArray<readonly [string, string]> = [
  ['requests.toastRequestCancelled', 'Žádost byla zrušena.'],
  ['requests.toastRequestAlreadyProcessed', 'Tato žádost už byla zpracována.'],
  ['requests.statusSent', 'Odesláno'],
  ['requests.pickOffer', 'Vyberte nabídku'],
  ['requests.chatProfileRedirectHint', 'Po výběru vás přesměrujeme na profil, kde žádost dokončíte.'],
  ['requests.chatNoRequestableOffers', 'Tento uživatel momentálně nemá žádné dostupné nabídky, ze kterých lze vytvořit žádost.'],
  ['requests.loadOffersFailed', 'Nepodařilo se načíst nabídky. Zkuste to znovu.'],
  ['messages.deleteConfirmTitle', 'Smazat zprávu?'],
  ['messages.deleteConfirmDescription', 'Tímto se zpráva smaže pro všechny účastníky konverzace. Je ale možné, že si ji někteří už stihli přečíst. Odvolané zprávy se mohou stále zobrazit v případě nahlášení konverzace.'],
  ['messages.openMessageActions', 'Otevřít možnosti zprávy'],
  ['messages.deleteFailed', 'Zprávu se nepodařilo smazat. Zkuste to znovu.'],
  ['messages.deleteUnavailable', 'Zprávu už není možné smazat.'],
  ['messages.openConversationActions', 'Otevřít možnosti konverzace'],
  ['messages.deleteConversationConfirmDescription', 'Konverzace zmizí jen vám. Pokud vám druhý uživatel pošle novou zprávu, znovu se zobrazí v seznamu zpráv.'],
  ['messages.deleteConversationFailed', 'Konverzaci se nepodařilo smazat. Zkuste to znovu.'],
  ['messages.deleteConversationUnavailable', 'Konverzaci už není možné smazat.'],
  ['messages.pinConversationAction', 'Připnout konverzaci'],
  ['messages.pinConversationFailed', 'Konverzaci se nepodařilo připnout. Zkuste to znovu.'],
  ['messages.unpinConversationFailed', 'Konverzaci se nepodařilo odepnout. Zkuste to znovu.'],
  ['messages.pinnedConversationLabel', 'Připnutá konverzace'],
  ['search.closePanel', 'Zavřít vyhledávací panel'],
  ['skills.savingOffer', 'Ukládám nabídku...'],
  ['skills.savingOfferLong', 'Uložení nabídky může chvíli trvat. Prosím čekejte.'],
  ['skills.saveFailed', 'Nabídku se nepodařilo uložit. Zkuste to znovu.'],
  ['skills.uploadingPhotosLong', 'Nahrávání fotografií může chvíli trvat. Prosím čekejte.'],
  ['skills.uploadingPhotosMayTake', 'Nahrávání fotografií může trvat déle.'],
  ['skills.deletingPhotosLong', 'Mazání fotografií může chvíli trvat. Prosím čekejte.'],
  ['profile.nameSaveFailed', 'Jméno se nepodařilo uložit.'],
  ['profile.bioSaveFailed', 'Bio se nepodařilo uložit.'],
  ['profile.locationSaveFailed', 'Lokalitu se nepodařilo uložit.'],
  ['profile.phoneSaveFailed', 'Telefonní číslo se nepodařilo uložit.'],
];

/** Hodnota podľa cesty rozloženej po bodkách, rovnako ako ju hľadá `t()` v `LanguageContext`. */
function hodnota(slovnik: unknown, cesta: string): unknown {
  return cesta
    .split('.')
    .reduce<unknown>((uzol, cast) => (uzol && typeof uzol === 'object' ? (uzol as Record<string, unknown>)[cast] : undefined), slovnik);
}

describe('české preklady s opravenou diakritikou (nález 176)', () => {
  it.each(OPRAVENE)('kľúč %s má české znenie s diakritikou „%s“', (kluc, text) => {
    expect(hodnota(cs, kluc)).toBe(text);
  });

  it('zoznam opráv má 31 kľúčov bez opakovania', () => {
    expect(OPRAVENE).toHaveLength(31);
    expect(new Set(OPRAVENE.map(([kluc]) => kluc)).size).toBe(31);
  });

  it('každá opravená hodnota obsahuje písmeno s diakritikou', () => {
    for (const [kluc] of OPRAVENE) {
      expect(String(hodnota(cs, kluc))).toMatch(/[áčďéěíňóřšťúůýž]/i);
    }
  });
});
