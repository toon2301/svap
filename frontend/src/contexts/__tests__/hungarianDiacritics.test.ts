import hu from '../../../messages/hu.json';

/**
 * Nález 176 (krok 6): maďarské texty mali v súbore prekladov vypadnutú diakritiku („Valasszon ajanlatot“ namiesto „Válasszon ajánlatot“).
 * Opravených je 64 hodnôt (63 opráv diakritiky a „Szűrő“ pre `search.filter`). Očakávané znenie je zapísané výslovne (nie odvodené zo
 * súboru), aby test zlyhal, keď sa ktorákoľvek hodnota vráti k tvaru bez diakritiky alebo k slovenskému textu.
 */

const OPRAVENE: ReadonlyArray<readonly [string, string]> = [
  ['requests.toastRequestCancelled', 'A kérés visszavonva.'],
  ['requests.toastRequestAlreadyProcessed', 'Ezt a kérést már feldolgozták.'],
  ['requests.statusSent', 'Elküldve'],
  ['requests.pickOffer', 'Válasszon ajánlatot'],
  ['requests.chatProfileRedirectHint', 'A kiválasztás után átirányítjuk a profilra, ahol befejezheti a kérést.'],
  ['requests.chatNoRequestableOffers', 'Ennek a felhasználónak jelenleg nincs olyan elérhető ajánlata, amelyből kérést lehetne létrehozni.'],
  ['requests.loadOffersFailed', 'Az ajánlatok betöltése nem sikerült. Próbáld újra.'],
  ['messages.loading', 'Betöltés...'],
  ['messages.unknownUser', 'Felhasználó'],
  ['messages.noPreview', 'Üzenet'],
  ['messages.noMessagesYet', 'Még nincsenek üzenetek'],
  ['messages.openFailed', 'A beszélgetést nem sikerült megnyitni. Próbáld újra.'],
  ['messages.openUnavailable', 'Ennek a felhasználónak most nem lehet üzenetet írni.'],
  ['messages.openPeerProfile', 'Felhasználói profil megnyitása'],
  ['messages.loadFailed', 'Az üzenetek betöltése nem sikerült. Próbáld újra.'],
  ['messages.scrollToBottom', 'Ugrás a legújabb üzenetekhez'],
  ['messages.send', 'Küldés'],
  ['messages.sendFailed', 'Az üzenet küldése nem sikerült. Próbáld újra.'],
  ['messages.sendUnavailable', 'Ez a beszélgetés már nem érhető el.'],
  ['messages.type', 'Írjon üzenetet...'],
  ['messages.addEmoji', 'Emoji hozzáadása'],
  ['messages.firstMessageHint', 'A beszélgetés csak az első üzenet elküldése után jön létre.'],
  ['messages.sidebarSubtitle', 'Beszélgetések listája'],
  ['messages.pickConversationTitle', 'Válassz beszélgetést'],
  ['messages.pickConversationHint', 'A jobb oldalon válassza ki a megnyitni kívánt beszélgetést.'],
  ['messages.deleteAction', 'Törlés'],
  ['messages.deleteConfirmTitle', 'Törli az üzenetet?'],
  ['messages.deleteConfirmDescription', 'Ezzel az üzenet a beszélgetés minden résztvevője számára törlődik. Előfordulhat azonban, hogy néhányan már elolvasták. A visszavont üzenetek továbbra is megjelenhetnek, ha a beszélgetést jelentik.'],
  ['messages.openMessageActions', 'Üzenetműveletek megnyitása'],
  ['messages.deleteFailed', 'Az üzenetet nem sikerült törölni. Próbáld újra.'],
  ['messages.deleteUnavailable', 'Ez az üzenet már nem törölhető.'],
  ['messages.openConversationActions', 'Beszélgetési műveletek megnyitása'],
  ['messages.deleteConversationAction', 'Beszélgetés törlése'],
  ['messages.deleteConversationConfirmTitle', 'Törli a beszélgetést?'],
  ['messages.deleteConversationConfirmDescription', 'A beszélgetés csak önnél tűnik el. Ha a másik fél új üzenetet küld, a beszélgetés újra megjelenik az üzenetlistában.'],
  ['messages.deleteConversationFailed', 'A beszélgetést nem sikerült törölni. Próbáld újra.'],
  ['messages.pinConversationAction', 'Beszélgetés kitűzése'],
  ['messages.unpinConversationAction', 'Kitűzés megszüntetése'],
  ['messages.pinConversationFailed', 'Nem sikerült kitűzni a beszélgetést. Próbáld újra.'],
  ['messages.unpinConversationFailed', 'Nem sikerült megszüntetni a beszélgetés kitűzését. Próbáld újra.'],
  ['messages.pinnedConversationLabel', 'Kitűzött beszélgetés'],
  ['search.closePanel', 'Keresőpanel bezárása'],
  ['skills.savingOffer', 'Ajánlat mentése...'],
  ['skills.savingOfferLong', 'Az ajánlat mentése eltarthat egy ideig. Kérjük, várjon.'],
  ['skills.saveFailed', 'Az ajánlat mentése nem sikerült. Próbáld újra.'],
  ['skills.uploadingPhotosLong', 'A fényképek feltöltése eltarthat egy ideig. Kérjük, várjon.'],
  ['skills.uploadingPhotosMayTake', 'A fényképek feltöltése tovább tarthat.'],
  ['skills.deletingPhotosLong', 'A fényképek törlése eltarthat egy ideig. Kérjük, várjon.'],
  ['profile.nameSaveFailed', 'A név mentése sikertelen.'],
  ['profile.bioSaveFailed', 'A bio mentése sikertelen.'],
  ['profile.locationSaveFailed', 'A helyszín mentése sikertelen.'],
  ['profile.phoneSaveFailed', 'A telefonszám mentése sikertelen.'],
  ['messages.openRateLimited', 'Túl gyorsan nyitod meg a beszélgetéseket. Várj egy kicsit.'],
  ['messages.loadRateLimited', 'Túl gyorsan töltöd be az üzeneteket. Várj egy kicsit.'],
  ['messages.deleted', 'Az üzenetet törölték'],
  ['messages.deletedPreviewSelf', 'Törölte az üzenetet'],
  ['messages.deletedPreviewOther', '{name} törölte az üzenetet'],
  ['messages.sendRateLimited', 'Túl gyorsan küldesz üzeneteket. Várj egy kicsit.'],
  ['messages.recipientUnavailable', 'Ennek a felhasználónak most nem tudsz üzenetet küldeni.'],
  ['messages.deleteConversationUnavailable', 'Ez a beszélgetés már nem törölhető.'],
  ['messages.opening', 'Megnyitás...'],
  ['messages.seen', 'Látta'],
  ['messages.startConversation', 'Beszélgetés indítása'],
  ['search.filter', 'Szűrő'],
];

/** Hodnota podľa cesty rozloženej po bodkách, rovnako ako ju hľadá `t()` v `LanguageContext`. */
function hodnota(slovnik: unknown, cesta: string): unknown {
  return cesta
    .split('.')
    .reduce<unknown>((uzol, cast) => (uzol && typeof uzol === 'object' ? (uzol as Record<string, unknown>)[cast] : undefined), slovnik);
}

describe('maďarské preklady s opravenou diakritikou (nález 176)', () => {
  it.each(OPRAVENE)('kľúč %s má maďarské znenie s diakritikou „%s“', (kluc, text) => {
    expect(hodnota(hu, kluc)).toBe(text);
  });

  it('zoznam opráv má 64 kľúčov bez opakovania', () => {
    expect(OPRAVENE).toHaveLength(64);
    expect(new Set(OPRAVENE.map(([kluc]) => kluc)).size).toBe(64);
  });
});
