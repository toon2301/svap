/**
 * Maďarský názov sekcie Žiadosti (nález 176, rozhodnutie majiteľa R85 (i), 29. 11. 2026): jeden výraz „Kérések“.
 *
 * Pred zmenou bolo v ľavom menu a v záložke Správ „Kérelmek“, no nadpis stránky (`requests.title`) už používal „Kérések“, takže jedna sekcia
 * mala dva názvy. Zjednotili sa názov v ľavom menu, záložka v Správach a opis hlavného vypínača v nastaveniach upozornení. Štyri hlášky
 * v Správach o žiadostiach o správu (`messages.noMessageRequests`, `acceptMessageRequestToReply`, `replyAcceptsMessageRequest`
 * a `messageRequestActionFailed`) majiteľ nechal na jazykovú kontrolu, preto ich tento test zámerne nehlieda.
 */
import sk from '../../../messages/sk.json';
import cs from '../../../messages/cs.json';
import en from '../../../messages/en.json';
import pl from '../../../messages/pl.json';
import de from '../../../messages/de.json';
import hu from '../../../messages/hu.json';

type Dictionary = {
  navigation: { requests: string };
  messages: { requestsTab: string };
  requests: { title: string };
  notifications: { turnOffAllDesc: string };
};

const DICTIONARIES: Record<string, Dictionary> = {
  sk: sk as unknown as Dictionary,
  cs: cs as unknown as Dictionary,
  en: en as unknown as Dictionary,
  pl: pl as unknown as Dictionary,
  de: de as unknown as Dictionary,
  hu: hu as unknown as Dictionary,
};

const HUNGARIAN = DICTIONARIES.hu;

describe('maďarský názov sekcie Žiadosti: jeden výraz „Kérések“ (nález 176, R85 (i))', () => {
  it('ľavé menu, záložka v Správach a nadpis stránky používajú rovnaký výraz „Kérések“', () => {
    expect(HUNGARIAN.navigation.requests).toBe('Kérések');
    expect(HUNGARIAN.messages.requestsTab).toBe('Kérések');
    expect(HUNGARIAN.requests.title).toBe('Kérések');
  });

  it('opis hlavného vypínača odkazuje na sekciu pod rovnakým názvom „Kérések“', () => {
    expect(HUNGARIAN.notifications.turnOffAllDesc).toContain('a Kérések között');
    expect(HUNGARIAN.notifications.turnOffAllDesc).not.toContain('Kérelmek');
  });

  it('názov sekcie sa už nikde v menu, záložke a opise vypínača nepíše ako „Kérelmek“', () => {
    const zjednotene = [
      HUNGARIAN.navigation.requests,
      HUNGARIAN.messages.requestsTab,
      HUNGARIAN.notifications.turnOffAllDesc,
    ];

    expect(zjednotene.filter((text) => text.includes('Kérelmek'))).toEqual([]);
  });

  it.each(Object.keys(DICTIONARIES))('%s: ľavé menu a záložka v Správach majú rovnaký názov sekcie', (language) => {
    const slovnik = DICTIONARIES[language];

    expect(slovnik.navigation.requests).toBe(slovnik.messages.requestsTab);
  });

  // Slovenčina je výnimka: v nadpise stránky má „Spolupráce“ a v menu „Žiadosti“ (rozdiel je v zdrojovom jazyku, nie v preklade).
  it.each(Object.keys(DICTIONARIES).filter((language) => language !== 'sk'))(
    '%s: ľavé menu sa zhoduje s nadpisom stránky Žiadostí',
    (language) => {
      const slovnik = DICTIONARIES[language];

      expect(slovnik.navigation.requests).toBe(slovnik.requests.title);
    },
  );
});
