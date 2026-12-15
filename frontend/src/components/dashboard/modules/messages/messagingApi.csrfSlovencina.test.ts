/** Skutočné HTML pripnutého Django 5.2.18: jazyk backendu nemusí byť jazykom rozhrania. */
import csrfFailure from './__fixtures__/djangoCsrfFailure.json';
import { getMessagingErrorMessage } from './messagingApi';
import { isMessagingCsrfError } from './messagingCsrfError';
import sk from '../../../../../messages/sk.json';
import en from '../../../../../messages/en.json';

const chyba = (data: unknown, status = 403) => ({ response: { status, data } });

describe('Správy: slovenské aj anglické HTML ochrany CSRF', () => {
  it.each(['sk', 'en'] as const)('HTML Django v jazyku %s sa rozpozná ako CSRF', (jazykServera) => {
    expect(isMessagingCsrfError(chyba(csrfFailure.html[jazykServera]))).toBe(true);
  });

  it.each([
    ['sk', sk.messages.sendFailed, sk.messages.sendUnavailable],
    ['en', en.messages.sendFailed, en.messages.sendUnavailable],
  ])('slovenské HTML pri odoslaní zachová jazyk rozhrania %s a neoznámi zákaz', (_jazyk, fallback, unavailableFallback) => {
    const text = getMessagingErrorMessage(chyba(csrfFailure.html.sk), { fallback, unavailableFallback });
    expect(text).toBe(fallback);
    expect(text).not.toBe(unavailableFallback);
  });

  it.each(['recipient_unavailable', 'message_request_pending', 'message_request_accept_required'] as const)('serverový kód %s má prednosť aj pred slovenským HTML v detaile', (code) => {
    const error = chyba({ code, detail: csrfFailure.html.sk });
    expect(isMessagingCsrfError(error)).toBe(false);
    expect(getMessagingErrorMessage(error, {
      fallback: 'Zlyhanie akcie',
      recipientUnavailableFallback: 'Nedostupný príjemca',
      requestPendingFallback: 'Čakanie na prijatie',
      requestAcceptRequiredFallback: 'Najprv prijať žiadosť',
    })).toBe({
      recipient_unavailable: 'Nedostupný príjemca',
      message_request_pending: 'Čakanie na prijatie',
      message_request_accept_required: 'Najprv prijať žiadosť',
    }[code]);
  });

  it('samotná zmienka o CSRF v HTML so zákazom nestačí', () => {
    const data = '<html><body><h1>403 Forbidden</h1><p>Nemáte oprávnenie.</p><a href="/csrf/">CSRF</a></body></html>';
    expect(isMessagingCsrfError(chyba(data))).toBe(false);
    expect(getMessagingErrorMessage(chyba(data), { fallback: 'Zlyhanie', unavailableFallback: 'Nedostupné' })).toBe('Nedostupné');
  });

  it('slovenské HTML v inom HTTP stave ani konkrétny error_code sa nepreklasifikujú', () => {
    expect(isMessagingCsrfError(chyba(csrfFailure.html.sk, 404))).toBe(false);
    expect(isMessagingCsrfError(chyba({ error_code: 'messaging_group_access_denied', error: csrfFailure.html.sk }))).toBe(false);
  });
});
