/** @jest-environment node */

import { writeRecentSearchesIfPresent } from './recentSearchStorage';

it('zápis histórie hľadaní je bezpečný na serveri, kde nie je okno prehliadača', () => {
  expect(typeof window).toBe('undefined');
  expect(() => writeRecentSearchesIfPresent(7, [])).not.toThrow();
});
