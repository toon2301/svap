import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ImageWithStatusOverlay from '../ImageWithStatusOverlay';

/**
 * Zamietnutá fotka ponuky ukáže dôvod v jazyku rozhrania (nález 396). Server ukladá dôvod po anglicky
 * („Image rejected by content moderation.“), takže ho používateľ čítal na fotke v každom jazyku.
 */

const PREKLADY: Record<string, string> = {
  'skills.imageRejected': 'Photo rejected',
  'feed.imageRejectedContent': 'This photo does not meet the content rules.',
  'feed.imageRejectedFormat': 'This photo format could not be processed.',
  'feed.imageRejectedGeneric': 'This photo could not be uploaded.',
};

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (kluc: string, zaloha?: string) => PREKLADY[kluc] ?? zaloha ?? kluc }),
}));

describe('ImageWithStatusOverlay: dôvod zamietnutia', () => {
  it.each([
    ['Image rejected by content moderation.', 'This photo does not meet the content rules.'],
    ['Invalid or unsupported image format.', 'This photo format could not be processed.'],
    ['Nejaký iný dôvod z administrácie', 'This photo could not be uploaded.'],
  ])('dôvod „%s“ ukáže ako „%s“', (dovod, ocakavany) => {
    render(<ImageWithStatusOverlay image_url="https://x.test/a.webp" status="rejected" rejected_reason={dovod} />);

    expect(screen.getByText('Photo rejected')).toBeInTheDocument();
    expect(screen.getByText(ocakavany)).toBeInTheDocument();
    expect(screen.queryByText(dovod)).not.toBeInTheDocument();
  });

  it('zamietnutá fotka bez dôvodu ukáže len nadpis', () => {
    render(<ImageWithStatusOverlay image_url="https://x.test/a.webp" status="rejected" rejected_reason="" />);

    expect(screen.getByText('Photo rejected')).toBeInTheDocument();
    expect(screen.queryByText('This photo could not be uploaded.')).not.toBeInTheDocument();
  });

  it('dôvod sa neukáže, keď fotka nie je zamietnutá', () => {
    render(
      <ImageWithStatusOverlay
        image_url="https://x.test/a.webp"
        status="approved"
        rejected_reason="Image rejected by content moderation."
      />,
    );

    expect(screen.queryByText('This photo does not meet the content rules.')).not.toBeInTheDocument();
    expect(screen.queryByText('Image rejected by content moderation.')).not.toBeInTheDocument();
  });

  it('zamietnutá fotka bez adresy ukáže dôvod v obale aj v prekrytí, vždy preložený', () => {
    render(<ImageWithStatusOverlay status="rejected" rejected_reason="Image rejected by content moderation." />);

    expect(screen.queryByText('Image rejected by content moderation.')).not.toBeInTheDocument();
    expect(screen.getAllByText('Photo rejected').length).toBeGreaterThan(0);
    expect(screen.getByText('This photo does not meet the content rules.')).toBeInTheDocument();
  });
});
