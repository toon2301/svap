'use client';

/**
 * Potvrdenie odstránenia vlastného označenia pre obrazovky, ktoré majú vlastné dialógy: prehliadač fotky a mobilný detail
 * príspevku (nálezy 359 a 372, rozhodnutie R94). Texty sú rovnaké ako pri potvrdení na karte (`FeedPostCardLayers`).
 * `FeedDestructiveConfirm` leží nad obrazovkou, z ktorej sa otvoril (má `z-[9999]`, prehliadač fotky `z-[112]` a mobilný detail
 * `z-[111]`).
 */

import { useLanguage } from '@/contexts/LanguageContext';
import FeedDestructiveConfirm from './FeedDestructiveConfirm';

type FeedTagRemoveConfirmProps = {
  open: boolean;
  isRemoving: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  testId: string;
};

export default function FeedTagRemoveConfirm({
  open,
  isRemoving,
  onClose,
  onConfirm,
  testId,
}: FeedTagRemoveConfirmProps) {
  const { t } = useLanguage();
  return (
    <FeedDestructiveConfirm
      open={open}
      isDeleting={isRemoving}
      onClose={onClose}
      onConfirm={onConfirm}
      testId={testId}
      title={t(
        'feed.tagRemoveConfirm',
        'Naozaj chceš odstrániť svoje označenie z tohto príspevku?',
      )}
      hint={t(
        'feed.tagRemoveHint',
        'Príspevok ostane zverejnený, zmizne len tvoje označenie.',
      )}
      confirmLabel={t('feed.tagRemoveAction', 'Odstrániť označenie')}
      busyLabel={t('feed.tagRemoving', 'Odstraňujem...')}
    />
  );
}
