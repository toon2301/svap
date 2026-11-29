import hu from '../../../messages/hu.json';

/**
 * Nález 176 (krok 6): maďarské texty mali v súbore prekladov vypadnutú diakritiku („Valasszon ajanlatot“ namiesto „Válasszon ajánlatot“).
 * Opravených je 64 hodnôt (63 opráv diakritiky a „Szűrő“ pre `search.filter`). Očakávané znenie je zapísané výslovne (nie odvodené zo
 * súboru), aby test zlyhal, keď sa ktorákoľvek hodnota vráti k tvaru bez diakritiky alebo k slovenskému textu.
 * Osem z nich (`requests.toastRequestCancelled`, `requests.chatProfileRedirectHint`, `requests.loadOffersFailed`,
 * `skills.savingOfferLong`, `skills.uploadingPhotosLong`, `skills.uploadingPhotosMayTake`, `skills.deletingPhotosLong`,
 * `profile.nameSaveFailed`) malo iný alebo kratší význam než slovenský originál (anglický a nemecký preklad sú s ním zhodné);
 * pri kontrole vetvy K66-B (kolo 2) sa zosúladili so slovenčinou, takže nesú rovnaký význam ako originál a ako cs a pl.
 * Text `messages.deletedPreviewSelf` („Törölte az üzenetet“) nehovoril, kto správu vymazal, a čítal sa ako „vymazal ju niekto“ (rovnako
 * ako poľský text, ktorý opravil CodeRabbit v PR #349); teraz uvádza „Ön törölte az üzenetet“ („vy ste ju vymazali“).
 */

const OPRAVENE: ReadonlyArray<readonly [string, string]> = [
  ['requests.toastRequestCancelled', 'A kérést a felhasználó visszavonta.'],
  ['requests.toastRequestAlreadyProcessed', 'Ezt a kérést már feldolgozták.'],
  ['requests.statusSent', 'Elküldve'],
  ['requests.pickOffer', 'Válasszon ajánlatot'],
  ['requests.chatProfileRedirectHint', 'Kattints a kártyára, és megnyílik a profil a megjelölt ajánlattal.'],
  ['requests.chatNoRequestableOffers', 'Ennek a felhasználónak jelenleg nincs olyan elérhető ajánlata, amelyből kérést lehetne létrehozni.'],
  ['requests.loadOffersFailed', 'A felhasználó ajánlatainak betöltése nem sikerült. Próbáld újra.'],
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
  ['skills.savingOfferLong', 'Ajánlat mentése…'],
  ['skills.saveFailed', 'Az ajánlat mentése nem sikerült. Próbáld újra.'],
  ['skills.uploadingPhotosLong', 'A fényképek feltöltése eltarthat néhány másodpercig…'],
  ['skills.uploadingPhotosMayTake', 'A fényképek feltöltése eltarthat néhány másodpercig...'],
  ['skills.deletingPhotosLong', 'Fényképek törlése…'],
  ['profile.nameSaveFailed', 'A név mentése sikertelen. Ellenőrizd a megadott adatokat.'],
  ['profile.bioSaveFailed', 'A bio mentése sikertelen.'],
  ['profile.locationSaveFailed', 'A helyszín mentése sikertelen.'],
  ['profile.phoneSaveFailed', 'A telefonszám mentése sikertelen.'],
  ['messages.openRateLimited', 'Túl gyorsan nyitod meg a beszélgetéseket. Várj egy kicsit.'],
  ['messages.loadRateLimited', 'Túl gyorsan töltöd be az üzeneteket. Várj egy kicsit.'],
  ['messages.deleted', 'Az üzenetet törölték'],
  ['messages.deletedPreviewSelf', 'Ön törölte az üzenetet'],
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
