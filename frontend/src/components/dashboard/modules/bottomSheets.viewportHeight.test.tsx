/**
 * Výška spodných okien nahlásení, recenzií a ukončenia výmeny na mobile (nález 503, K103).
 *
 * Rovnaká príčina ako pri oknách zdieľania (nález 92): `vh` na iOS Safari počíta aj s plochou pod lištami, takže vysoké okno
 * ukotvené dole sa mohlo zhora dostať pod lištu. Na mobile preto výšku určuje `dvh`; kde `dvh` neexistuje, platí pôvodné
 * `90vh`. Od `sm` ostáva okno v strede s `85vh`. Skutočnú výšku líšt jsdom nepozná, preto test tvrdí triedy.
 */

import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';

import FeedPostReportModal from './feed/FeedPostReportModal';
import { ReportUserModal } from './profile/ReportUserModal';
import { TerminateExchangeModal } from './requests/TerminateExchangeModal';
import { AddReviewModalMobile } from './reviews/AddReviewModalMobile';
import { OwnerResponseModal } from './reviews/OwnerResponseModal';
import { ReportReviewModal } from './reviews/ReportReviewModal';
import { ReportPhotoModal } from './shared/ReportPhotoModal';

const OKNA: [string, () => React.ReactElement][] = [
  [
    'nahlásenia fotky',
    () => <ReportPhotoModal open target={{ type: 'user_avatar', userId: 1 }} onClose={jest.fn()} />,
  ],
  ['nahlásenia používateľa', () => <ReportUserModal open userId={1} onClose={jest.fn()} />],
  ['nahlásenia recenzie', () => <ReportReviewModal open reviewId={1} onClose={jest.fn()} />],
  ['nahlásenia príspevku', () => <FeedPostReportModal open postId={1} onClose={jest.fn()} />],
  [
    'novej recenzie',
    () => <AddReviewModalMobile open reviewerName="Ukážka" reviewerAvatarUrl={null} onClose={jest.fn()} onSubmit={jest.fn()} />,
  ],
  [
    'odpovede na recenziu',
    () => (
      <OwnerResponseModal open reviewId={1} mode="edit" ownerResponse="" ownerRespondedAt={null} onClose={jest.fn()} />
    ),
  ],
  ['ukončenia výmeny', () => <TerminateExchangeModal open onClose={jest.fn()} onSubmit={jest.fn()} />],
];

describe('výška spodných okien na mobile', () => {
  it.each(OKNA)('okno %s sa zmestí do viditeľnej plochy a na širšej obrazovke ostáva rovnaké', (_nazov, okno) => {
    render(okno());

    const panel = document.body.querySelector('.rounded-t-2xl');
    expect(panel).toHaveClass('max-h-[90vh]', 'supports-[height:100dvh]:max-h-[90dvh]', 'sm:max-h-[85vh]');
  });
});
