'use client';

/**
 * Odstránenie vlastného označenia z obrazovky s vlastnými dialógmi: prehliadač fotky a mobilný detail príspevku (nálezy 359
 * a 372, rozhodnutie R94). Karta má to isté vo `useFeedPostCardActions`, kde stav dialógu drží `useFeedPostCardLayers`.
 *
 * Označenie sa z obrazovky odstráni AŽ po potvrdení serverom (rovnako ako na karte a pri mazaní komentára): optimistický vzor
 * je vo feede vyhradený lajku. Po úspechu sa zavrie potvrdenie, ukáže sa hláška a zavolá sa `onRemoved`, ktorým obrazovka
 * odstráni označenie zo svojho príspevku a dá o tom vedieť karte pod sebou. Pri zlyhaní ostáva potvrdenie otvorené a ukáže sa
 * chybová hláška (preložená chyba servera, inak text „Označenie sa nepodarilo odstrániť.“).
 */

import { useState } from 'react';
import toast from 'react-hot-toast';
import { removeOwnFeedPostTag } from '@/lib/feedApi';
import { translateFeedActionError } from './feedActionErrors';

type UseFeedOwnTagRemovalArgs = {
  postId: number;
  t: (key: string, fallback?: string) => string;
  /** Zavolá sa po úspešnom odstránení: obrazovka odstráni označenie zo svojho príspevku a ohlási to karte. */
  onRemoved: () => void;
};

export function useFeedOwnTagRemoval({ postId, t, onRemoved }: UseFeedOwnTagRemovalArgs) {
  const [tagRemoveOpen, setTagRemoveOpen] = useState(false);
  const [removingTag, setRemovingTag] = useState(false);

  const handleRemoveOwnTag = async () => {
    if (removingTag) return;
    setRemovingTag(true);
    try {
      await removeOwnFeedPostTag(postId);
      setTagRemoveOpen(false);
      toast.success(t('feed.tagRemoved', 'Označenie bolo odstránené.'));
      onRemoved();
    } catch (error) {
      toast.error(
        translateFeedActionError(t, error, () =>
          t('feed.tagRemoveError', 'Označenie sa nepodarilo odstrániť.'),
        ),
      );
    } finally {
      setRemovingTag(false);
    }
  };

  return { tagRemoveOpen, setTagRemoveOpen, removingTag, handleRemoveOwnTag };
}
