/**
 * Výška okien zdieľania na mobile (nález 92, K101).
 *
 * iOS Safari: `vh` počíta s plochou bez líšt, takže `max-h-[90vh]` mohlo byť vyššie než viditeľná plocha a okno
 * ukotvené dole sa zhora orezalo. Na mobile preto výšku určuje `dvh`; kde `dvh` neexistuje, platí pôvodné `90vh`.
 * Od `sm` ostáva okno v strede s `85vh`. Skutočnú výšku líšt jsdom nepozná, preto test tvrdí triedy.
 */

import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';

import FeedShareDialog from './feed/FeedShareDialog';
import { OfferShareModal } from './profile/OfferShareModal';
import { ProfileShareModal } from './profile/ProfileShareModal';

jest.mock('qrcode', () => ({
  __esModule: true,
  default: { toDataURL: jest.fn().mockResolvedValue('data:image/png;base64,x') },
}));

const OKNA: [string, () => React.ReactElement][] = [
  [
    'profilu',
    () => (
      <ProfileShareModal open onClose={jest.fn()} profileUrl="https://svaply.com/p/x" displayName="Ukážka" sharedUserId={1} />
    ),
  ],
  [
    'ponuky',
    () => <OfferShareModal open onClose={jest.fn()} offerUrl="https://svaply.com/p/x/1" offer={{ id: 1, title: 'Ukážka' }} />,
  ],
  [
    'na Nástenku',
    () => (
      <FeedShareDialog open onClose={jest.fn()} preview={{ id: 1, title: 'Ukážka' } as never} onShare={jest.fn()} />
    ),
  ],
];

describe('výška okien zdieľania na mobile', () => {
  it.each(OKNA)('okno zdieľania %s sa zmestí do viditeľnej plochy a na širšej obrazovke ostáva rovnaké', (_nazov, okno) => {
    render(okno());

    const panel = document.body.querySelector('.rounded-t-2xl');
    expect(panel).toHaveClass('max-h-[90vh]', 'supports-[height:100dvh]:max-h-[90dvh]', 'sm:max-h-[85vh]');
  });
});
