/**
 * @jest-environment node
 */
/**
 * Stránky z e-mailových odkazov majú token v adrese (starší tvar) alebo vo fragmente (nález 508). Ako Referer preto
 * posielajú iba pôvod, nie celú adresu; ostatné stránky ostávajú pri predvolenom správaní prehliadača.
 */
import nextConfig from '../../../next.config.js';

type HeaderRule = { source: string; headers: { key: string; value: string }[] };

describe('Referrer-Policy na stránkach z e-mailových odkazov', () => {
  it('strict-origin majú práve overenie e-mailu, zmazanie účtu a obnova hesla', async () => {
    const rules: HeaderRule[] = await (nextConfig as unknown as { headers(): Promise<HeaderRule[]> }).headers();
    const referrer = rules.flatMap((rule) =>
      rule.headers.filter((header) => header.key === 'Referrer-Policy').map((header) => [rule.source, header.value]),
    );

    // `:path*` zahŕňa samotné `/reset-password` aj starší tvar s uid a tokenom v ceste.
    expect(referrer).toEqual([
      ['/verify-email', 'strict-origin'],
      ['/delete-account/confirm', 'strict-origin'],
      ['/reset-password/:path*', 'strict-origin'],
    ]);
  });
});
