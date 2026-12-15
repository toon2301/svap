/** Rozpoznané CSRF nesmie meniť hlášky skutočných zákazov, žiadostí, validácie ani limitov. */
import { getMessagingErrorMessage } from './messagingApi';
import { isMessagingCsrfError } from './messagingCsrfError';

const ZALOHY = {
  fallback: 'Zlyhanie akcie',
  unavailableFallback: 'Nedostupná konverzácia',
  recipientUnavailableFallback: 'Nedostupný príjemca',
  requestPendingFallback: 'Čakanie na prijatie',
  requestAcceptRequiredFallback: 'Najprv prijať žiadosť',
  rateLimitFallback: 'Priveľa pokusov',
};
const chyba = (data: unknown, status = 403) => ({ response: { status, data } });

describe('Správy: hlášky pri technickom zlyhaní CSRF (nález 425)', () => {
  it.each([
    'CSRF token missing',
    'CSRF Failed: CSRF cookie not set.',
    '<!DOCTYPE html><html><body>CSRF verification failed. Request aborted.</body></html>',
    { detail: 'CSRF Failed: CSRF token incorrect.' },
    { error: 'CSRF token missing' },
    { message: 'CSRF Failed: CSRF cookie not set.' },
  ])('odpoveď ochrany CSRF použije záložný text aktuálnej akcie: %p', (data) => {
    expect(isMessagingCsrfError(chyba(data))).toBe(true);
    expect(getMessagingErrorMessage(chyba(data), ZALOHY)).toBe(ZALOHY.fallback);
  });

  it.each([
    ['otvorenie z profilu', 'Otvorenie zlyhalo'],
    ['otvorenie z ponuky na počítači', 'Otvorenie zlyhalo'],
    ['otvorenie z ponuky na mobile', 'Otvorenie zlyhalo'],
    ['zdieľanie profilu', 'Zdieľanie zlyhalo'],
    ['zdieľanie ponuky', 'Zdieľanie zlyhalo'],
    ['preposlanie správy', 'Preposlanie zlyhalo'],
    ['odoslanie správy', 'Odoslanie zlyhalo'],
    ['vymazanie správy', 'Vymazanie zlyhalo'],
    ['skrytie konverzácie', 'Skrytie zlyhalo'],
    ['vymazanie zo zoznamu', 'Vymazanie zlyhalo'],
    ['odoslanie prvej správy', 'Odoslanie zlyhalo'],
  ])('%s zachová vlastný záložný text', (_akcia, fallback) => {
    expect(getMessagingErrorMessage(chyba('CSRF token missing'), { ...ZALOHY, fallback })).toBe(fallback);
  });

  it.each([
    ['recipient_unavailable', ZALOHY.recipientUnavailableFallback],
    ['message_request_pending', ZALOHY.requestPendingFallback],
    ['message_request_accept_required', ZALOHY.requestAcceptRequiredFallback],
  ])('konkrétny serverový kód %s má stále prednosť', (code, text) => {
    const error = chyba({ code, detail: 'CSRF Failed: CSRF token incorrect.' });
    expect(isMessagingCsrfError(error)).toBe(false);
    expect(getMessagingErrorMessage(error, ZALOHY)).toBe(text);
  });

  it.each([undefined, null, '', {}, { code: 'FORBIDDEN' }, 'Forbidden'])('neznáma alebo prázdna 403 sa nepovažuje za CSRF: %p', (data) => {
    expect(isMessagingCsrfError(chyba(data))).toBe(false);
    expect(getMessagingErrorMessage(chyba(data), ZALOHY)).toBe(ZALOHY.unavailableFallback);
  });

  it('skutočný zákaz s textom alebo kódom prekladu zachová odpoveď servera', () => {
    for (const data of [
      { error: 'Nemáte oprávnenie.' },
      { error: 'Nemáte oprávnenie.', error_code: 'messaging_group_owner_required', detail: 'CSRF Failed: text nesmie prebiť kód' },
    ]) {
      expect(isMessagingCsrfError(chyba(data))).toBe(false);
      expect(getMessagingErrorMessage(chyba(data), ZALOHY)).toBe('Nemáte oprávnenie.');
    }
  });

  it('404, limit 429 a validácia fotky zachovajú pôvodný význam', () => {
    expect(getMessagingErrorMessage(chyba({}, 404), ZALOHY)).toBe(ZALOHY.unavailableFallback);
    expect(getMessagingErrorMessage(chyba({}, 429), ZALOHY)).toBe(ZALOHY.rateLimitFallback);
    expect(getMessagingErrorMessage(chyba({ validation_errors: { image: ['Neplatná fotka.'] } }, 400), ZALOHY)).toBe('Neplatná fotka.');
    expect(isMessagingCsrfError(chyba('CSRF token missing', 500))).toBe(false);
  });
});
