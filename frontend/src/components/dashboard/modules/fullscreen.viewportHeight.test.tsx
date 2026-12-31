/**
 * Výška veľkých fotiek a obrazovky nového príspevku na mobile (nález 36, K102; rodina nálezu 92).
 *
 * Na iOS Safari je `vh` väčšie než viditeľná plocha (počíta aj s lištami), preto sa používa `dvh`; kde `dvh`
 * neexistuje, platí pôvodná hodnota. Výšku líšt jsdom nepozná, preto test tvrdí triedy (vzor
 * `shareSheets.viewportHeight.test.tsx`).
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import FeedPostCreateScreen from './feed/FeedPostCreateScreen';
import { MessageImageLightbox } from './messages/MessageImageLightbox';
import LightboxPhoto from './shared/LightboxPhoto';

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

jest.mock('./feed/FeedPostComposerForm', () => ({
  __esModule: true,
  default: () => <div />,
}));

const vyskaFotky = [
  'max-h-[calc(100vh-2rem)]',
  'supports-[height:100dvh]:max-h-[calc(100dvh-2rem)]',
];

describe('výška veľkých obrazoviek na mobile', () => {
  it('veľká fotka sa zmestí do viditeľnej plochy', () => {
    render(<LightboxPhoto src="/fotka.jpg" alt="Fotka" testId="lb" />);

    expect(screen.getByTestId('lb-image')).toHaveClass(...vyskaFotky);
  });

  it('veľká fotka v správach sa zmestí do viditeľnej plochy', () => {
    render(<MessageImageLightbox open imageUrl="/fotka.jpg" alt="Fotka správy" onClose={jest.fn()} />);

    expect(screen.getByRole('img', { name: 'Fotka správy' })).toHaveClass(...vyskaFotky);
  });

  it('obrazovka nového príspevku nie je vyššia než viditeľná plocha', () => {
    render(<FeedPostCreateScreen onClose={jest.fn()} />);

    expect(screen.getByTestId('feed-post-create-screen')).toHaveClass(
      'min-h-screen',
      'supports-[height:100dvh]:min-h-dvh',
    );
  });
});
