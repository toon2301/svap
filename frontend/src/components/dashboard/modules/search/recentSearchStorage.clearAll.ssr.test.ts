/** @jest-environment node */

import { clearAllRecentSearches } from './recentSearchStorage';

it('mazanie histórie hľadaní je bezpečné na serveri, kde nie je okno prehliadača', () => {
  expect(typeof window).toBe('undefined');
  expect(() => clearAllRecentSearches()).not.toThrow();
});
