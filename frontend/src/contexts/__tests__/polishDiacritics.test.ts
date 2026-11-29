import pl from '../../../messages/pl.json';

/**
 * Nález 176 (krok 6): poľské texty mali v súbore prekladov vypadnutú diakritiku („Wybierz oferte“ namiesto „Wybierz ofertę“, „Wyslano“
 * namiesto „Wysłano“). Opravených je 52 hodnôt (pôvodne 53; pozri nižšie `skills.savingOfferLong`). Očakávané znenie je zapísané výslovne (nie odvodené zo súboru), aby test zlyhal, keď sa
 * ktorákoľvek hodnota vráti k tvaru bez diakritiky alebo sa zmení bez vedomia.
 * Osem z nich (`requests.toastRequestCancelled`, `requests.chatProfileRedirectHint`, `requests.loadOffersFailed`,
 * `skills.savingOfferLong`, `skills.uploadingPhotosLong`, `skills.uploadingPhotosMayTake`, `skills.deletingPhotosLong`,
 * `profile.nameSaveFailed`) malo iný alebo kratší význam než slovenský originál (anglický a nemecký preklad sú s ním zhodné);
 * pri kontrole vetvy K66-B (kolo 2) sa zosúladili so slovenčinou, takže nesú rovnaký význam ako originál a ako cs a hu.
 * Text `skills.savingOfferLong` je po zosúladení „Zapisywanie oferty…“, teda bez diakritiky, a preto ho z tohto zoznamu opráv
 * vyňal; jeho znenie (a význam všetkých ôsmich hlášok vo všetkých jazykoch) pripína `translationsMatchSlovak.test.ts`.
 * Text `messages.deletedPreviewSelf` je podľa pripomienky CodeRabbitu k PR #349 zosúladený so slovenčinou: uvádza, že správu odstránil
 * používateľ („Wiadomość usunięta przez Ciebie“), nie bezpodmetové „Usunięto Twoją wiadomość“, ktoré to nehovorilo.
 */

const OPRAVENE: ReadonlyArray<readonly [string, string]> = [
  ['requests.statusSent', 'Wysłano'],
  ['requests.pickOffer', 'Wybierz ofertę'],
  ['requests.chatProfileRedirectHint', 'Kliknij kartę, a otworzy się profil z zaznaczoną ofertą.'],
  ['requests.chatNoRequestableOffers', 'Ten użytkownik nie ma obecnie żadnych dostępnych ofert, z których można utworzyć prośbę.'],
  ['requests.loadOffersFailed', 'Nie udało się załadować ofert użytkownika. Spróbuj ponownie.'],
  ['requests.toastRequestCancelled', 'Prośba została anulowana przez użytkownika.'],
  ['requests.toastRequestAlreadyProcessed', 'Ta prośba została już przetworzona.'],
  ['messages.loading', 'Ładowanie...'],
  ['messages.unknownUser', 'Użytkownik'],
  ['messages.noPreview', 'Wiadomość'],
  ['messages.noMessagesYet', 'Jeszcze nie ma żadnych wiadomości'],
  ['messages.openFailed', 'Nie udało się otworzyć konwersacji. Spróbuj ponownie.'],
  ['messages.openRateLimited', 'Otwierasz konwersacje zbyt szybko. Poczekaj chwilę.'],
  ['messages.openUnavailable', 'Nie można teraz napisać do tego użytkownika.'],
  ['messages.openPeerProfile', 'Otwórz profil użytkownika'],
  ['messages.loadFailed', 'Nie udało się załadować wiadomości. Spróbuj ponownie.'],
  ['messages.loadRateLimited', 'Ładujesz wiadomości zbyt szybko. Poczekaj chwilę.'],
  ['messages.deleted', 'Wiadomość została usunięta'],
  ['messages.deletedPreviewSelf', 'Wiadomość usunięta przez Ciebie'],
  ['messages.deletedPreviewOther', 'Wiadomość usunięta przez {name}'],
  ['messages.scrollToBottom', 'Przejdź do najnowszych wiadomości'],
  ['messages.send', 'Wyślij'],
  ['messages.sendFailed', 'Nie udało się wysłać wiadomości. Spróbuj ponownie.'],
  ['messages.sendRateLimited', 'Wysyłasz wiadomości zbyt szybko. Poczekaj chwilę.'],
  ['messages.sendUnavailable', 'Ta konwersacja nie jest już dostępna.'],
  ['messages.recipientUnavailable', 'Nie możesz teraz napisać do tego użytkownika.'],
  ['messages.type', 'Napisz wiadomość...'],
  ['messages.firstMessageHint', 'Konwersacja zostanie utworzona dopiero po wysłaniu pierwszej wiadomości.'],
  ['messages.pickConversationHint', 'Po prawej stronie wybierz konwersację, którą chcesz otworzyć.'],
  ['messages.deleteAction', 'Usuń'],
  ['messages.deleteConfirmTitle', 'Usunąć wiadomość?'],
  ['messages.deleteConfirmDescription', 'Ta wiadomość zostanie usunięta dla wszystkich uczestników konwersacji. Możliwe jednak, że niektórzy zdążyli już ją przeczytać. Odwołane wiadomości mogą nadal być widoczne w przypadku zgłoszenia konwersacji.'],
  ['messages.openMessageActions', 'Otwórz opcje wiadomości'],
  ['messages.deleteFailed', 'Nie udało się usunąć wiadomości. Spróbuj ponownie.'],
  ['messages.deleteUnavailable', 'Nie można już usunąć tej wiadomości.'],
  ['messages.openConversationActions', 'Otwórz opcje konwersacji'],
  ['messages.deleteConversationAction', 'Usuń konwersację'],
  ['messages.deleteConversationConfirmTitle', 'Usunąć konwersację?'],
  ['messages.deleteConversationConfirmDescription', 'Konwersacja zniknie tylko dla Ciebie. Jeśli druga osoba wyśle nową wiadomość, ponownie pojawi się na liście wiadomości.'],
  ['messages.deleteConversationFailed', 'Nie udało się usunąć konwersacji. Spróbuj ponownie.'],
  ['messages.deleteConversationUnavailable', 'Nie można już usunąć tej konwersacji.'],
  ['messages.pinConversationFailed', 'Nie udało się przypiąć konwersacji. Spróbuj ponownie.'],
  ['messages.unpinConversationFailed', 'Nie udało się odpiąć konwersacji. Spróbuj ponownie.'],
  ['messages.pinnedConversationLabel', 'Przypięta konwersacja'],
  ['skills.saveFailed', 'Nie udało się zapisać oferty. Spróbuj ponownie.'],
  ['skills.uploadingPhotosLong', 'Przesyłanie zdjęć może potrwać kilka sekund…'],
  ['skills.uploadingPhotosMayTake', 'Przesyłanie zdjęć może potrwać kilka sekund...'],
  ['skills.deletingPhotosLong', 'Usuwanie zdjęć…'],
  ['profile.nameSaveFailed', 'Nie udało się zapisać imienia i nazwiska. Sprawdź wprowadzone dane.'],
  ['profile.bioSaveFailed', 'Nie udało się zapisać bio.'],
  ['profile.locationSaveFailed', 'Nie udało się zapisać lokalizacji.'],
  ['profile.phoneSaveFailed', 'Nie udało się zapisać numeru telefonu.'],
];

/** Hodnota podľa cesty rozloženej po bodkách, rovnako ako ju hľadá `t()` v `LanguageContext`. */
function hodnota(slovnik: unknown, cesta: string): unknown {
  return cesta
    .split('.')
    .reduce<unknown>((uzol, cast) => (uzol && typeof uzol === 'object' ? (uzol as Record<string, unknown>)[cast] : undefined), slovnik);
}

describe('poľské preklady s doplnenou diakritikou (nález 176)', () => {
  it.each(OPRAVENE)('kľúč %s má poľské znenie s diakritikou „%s“', (kluc, text) => {
    expect(hodnota(pl, kluc)).toBe(text);
  });

  it('zoznam opráv má 52 kľúčov bez opakovania', () => {
    expect(OPRAVENE).toHaveLength(52);
    expect(new Set(OPRAVENE.map(([kluc]) => kluc)).size).toBe(52);
  });

  it('každá opravená hodnota obsahuje poľské písmeno s diakritikou', () => {
    for (const [kluc] of OPRAVENE) {
      expect(String(hodnota(pl, kluc))).toMatch(/[ąćęłńóśźż]/i);
    }
  });
});
