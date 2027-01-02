import { sanitizeSentryEvent } from '../sentryConfig';

const TAJNE = 'TAJNY-TOKEN-7f3a9c';

/** Udalosť, aká vzniká na stránkach z e-mailových odkazov (adresy v breadcrumbs, spanoch a požiadavke). */
const udalost = () => ({
  transaction: `/reset-password/MQ/${TAJNE}/`,
  message: `Not Found: /api/auth/password-reset/MQ/${TAJNE}/`,
  request: {
    url: `https://example.com/verify-email#token=${TAJNE}`,
    query_string: `token=${TAJNE}`,
    headers: { Referer: `https://example.com/verify-email?token=${TAJNE}`, 'User-Agent': 'jest' },
  },
  breadcrumbs: [
    { category: 'navigation', data: { from: `/verify-email?token=${TAJNE}`, to: '/dashboard' } },
    { category: 'navigation', data: { from: `/reset-password#uid=MQ&token=${TAJNE}`, to: '/login' } },
    { category: 'fetch', data: { url: `/api/auth/verify-email/?token=${TAJNE}`, method: 'GET' } },
    { category: 'console', message: `chyba pri /reset-password/MQ/${TAJNE}/`, data: { arguments: [`token=${TAJNE}`] } },
  ],
  contexts: { trace: { data: { 'url.full': `https://example.com/verify-email?token=${TAJNE}` } } },
  spans: [
    {
      op: 'http.client',
      description: `GET /api/auth/password-reset-verify/MQ/${TAJNE}/`,
      data: { url: `/api/auth/password-reset/MQ/${TAJNE}/`, 'http.fragment': `#token=${TAJNE}` },
    },
    { op: 'navigation', description: `/verify-email?token=${TAJNE}` },
  ],
  exception: { values: [{ type: 'Error', value: `zlá adresa /delete-account/confirm?token=${TAJNE}` }] },
  tags: { 'http.route': `/reset-password/MQ/${TAJNE}/` },
  extra: {
    url: `https://example.com/reset-password#uid=MQ&token=${TAJNE}`,
    // Tá istá adresa v HTML tele e-mailu, kde je `&` zapísaný ako entita.
    html: `<a href="https://example.com/reset-password#uid=MQ&amp;token=${TAJNE}">Resetovať heslo</a>`,
  },
});

/** Udalosti Sentry nesmú niesť tokeny z e-mailových odkazov (nález 508). */
describe('sanitizeSentryEvent: tokeny z odkazov', () => {
  it('odstráni token zo všetkých častí udalosti', () => {
    const vysledok = JSON.stringify(sanitizeSentryEvent(udalost()));

    expect(vysledok).not.toContain(TAJNE);
    expect(vysledok).toContain(':token');
    expect(vysledok).toContain('jest');
    expect(vysledok).not.toContain('Referer');
  });

  it('zahodí strom smerovača Next.js, ktorý nesie parametre cesty, teda aj token', () => {
    const strom = encodeURIComponent(JSON.stringify(['', { children: [['token', TAJNE, 'd'], {}] }]));

    const vysledok = sanitizeSentryEvent({
      request: { headers: { 'next-router-state-tree': strom, 'User-Agent': 'jest' } },
      contexts: { trace: { data: { 'http.request.header.next_router_state_tree': strom, 'http.method': 'GET' } } },
      spans: [{ op: 'http.server', data: { 'http.request.header.next_router_state_tree': [strom] } }],
    });

    expect(JSON.stringify(vysledok)).not.toContain(TAJNE);
    expect(vysledok.request.headers['User-Agent']).toBe('jest');
    expect(vysledok.contexts.trace.data['http.method']).toBe('GET');
  });

  it.each([
    '/api/auth/password-reset/{uidb64}/{token}/',
    '/reset-password/[uidb64]/[token]',
    // Názov súboru stránky v balíkoch Next: nesmie sa prepísať, inak sa v Sentry nepriradí zdrojová mapa.
    'https://example.com/_next/static/chunks/app/reset-password/%5Buidb64%5D/%5Btoken%5D/page-1a2b3c.js',
    '/api/auth/password-reset/check/',
    '/api/auth/password-reset/confirm/',
    '?next=1&csrftoken=abc',
    '/reset-password',
  ])('ponechá šablónu alebo cestu bez tokenu: %s', (text) => {
    expect(sanitizeSentryEvent({ message: text }).message).toBe(text);
  });

  it('nespadne na udalosti, ktorá odkazuje sama na seba, a nemení objekty tried', () => {
    class Rozsah {
      cesta = `/verify-email?token=${TAJNE}`;
    }
    const cyklus: Record<string, unknown> = { url: `/verify-email?token=${TAJNE}` };
    cyklus.self = cyklus;
    const rozsah = new Rozsah();

    const vysledok = sanitizeSentryEvent({ extra: { cyklus }, sdkProcessingMetadata: { rozsah } });

    expect((vysledok.extra.cyklus as Record<string, unknown>).url).toBe('/verify-email?token=:token');
    expect(rozsah.cesta).toContain(TAJNE);
  });
});
