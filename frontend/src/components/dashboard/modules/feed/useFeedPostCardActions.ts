'use client';

/**
 * Obsluhy karty príspevku: odstránenie vlastného označenia a zmazanie príspevku.
 *
 * Presunuté z `FeedPostCard.tsx` bez zmeny (krok f delenia karty, etapa 1, nález 333, R23): obe obsluhy aj komentár pri
 * prvej z nich sú rovnaké ako predtým. Hook nemá vlastný stav ani efekty, takže poradie efektov karty sa nemení. Stav,
 * ktorého nastavovače obsluhy volajú (`removingTag`, `deleting`, `taggedUsers`, potvrdenia), dostáva od karty; karta ho
 * volá až PO tomto stave (inak by `tsc` hlásil použitie pred deklaráciou).
 *
 * Od nálezov 359 a 372 (R94) sa vlastné označenie odstraňuje aj z lokálnej verzie príspevku karty (`setCurrentPost`): z nej
 * čerpajú mobilný detail a prehliadač fotky, takže by po otvorení ukázali už odstránené označenie. `handleOwnTagRemoved`
 * volajú tieto dve obrazovky po vlastnom potvrdení a volaní servera (`useFeedOwnTagRemoval`).
 */

import type { Dispatch, SetStateAction } from 'react';
import toast from 'react-hot-toast';
import { deleteFeedPost, removeOwnFeedPostTag } from '@/lib/feedApi';
import type { FeedPost, FeedTaggedUser } from '@/lib/feedApi';
import { translateFeedActionError } from './feedActionErrors';
import { emitFeedPostDeleted } from './feedPostDeletedEvents';
import { withoutOwnTag } from './feedTaggedVisible';
import type { FeedPostCardProps } from './FeedPostCard.types';

type UseFeedPostCardActionsArgs = {
  post: FeedPost;
  t: (key: string, fallback?: string) => string;
  /** Lokálna verzia príspevku karty: po odstránení vlastného označenia sa z nej označenie odstráni. */
  setCurrentPost: Dispatch<SetStateAction<FeedPost>>;
  onSelfTagRemoved: FeedPostCardProps['onSelfTagRemoved'];
  onDeleted: FeedPostCardProps['onDeleted'];
  removingTag: boolean;
  setRemovingTag: (removing: boolean) => void;
  setTagRemoveOpen: (open: boolean) => void;
  setTaggedUsers: Dispatch<SetStateAction<FeedTaggedUser[]>>;
  deleting: boolean;
  setDeleting: (deleting: boolean) => void;
  setDeleteOpen: (open: boolean) => void;
};

export function useFeedPostCardActions({
  post,
  t,
  setCurrentPost,
  onSelfTagRemoved,
  onDeleted,
  removingTag,
  setRemovingTag,
  setTagRemoveOpen,
  setTaggedUsers,
  deleting,
  setDeleting,
  setDeleteOpen,
}: UseFeedPostCardActionsArgs) {
  // Vlastné označenie zmizne z karty aj z jej lokálnej verzie príspevku (z nej čerpajú mobilný detail a prehliadač fotky).
  const dropOwnTag = () => {
    setTaggedUsers(withoutOwnTag);
    setCurrentPost((previous) => ({
      ...previous,
      tagged_users: withoutOwnTag(previous.tagged_users ?? []),
    }));
  };

  // Odstránenie sa premietne AŽ po potvrdení serverom – rovnako ako mazanie
  // komentára. Optimistický vzor je vo feede vyhradený lajku, kde je zlyhanie
  // bezvýznamné; tu by zmiznutý a späť vrátený chip pôsobil ako chyba.
  const handleRemoveOwnTag = async () => {
    if (removingTag) return;
    setRemovingTag(true);
    try {
      await removeOwnFeedPostTag(post.id);
      dropOwnTag();
      setTagRemoveOpen(false);
      toast.success(t('feed.tagRemoved', 'Označenie bolo odstránené.'));
      onSelfTagRemoved?.(post.id);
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

  // Odstránenie z prehliadača fotky alebo mobilného detailu: tie majú vlastné potvrdenie aj volanie servera, karta si len
  // prevezme výsledok a ohlási ho zoznamu rovnako ako pri vlastnom potvrdení.
  const handleOwnTagRemoved = () => {
    dropOwnTag();
    onSelfTagRemoved?.(post.id);
  };

  const handleDeletePost = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await deleteFeedPost(post.id);
      setDeleteOpen(false);
      toast.success(t('feed.postDeleted', 'Príspevok bol zmazaný.'));
      // Zoznam si kartu odstráni sám; na detaile to znamená odchod na Nástenku.
      onDeleted?.(post.id);
      // Mazať sa dá aj z okna detailu, ktoré leží NAD feedom – ten sa o tom
      // inak nedozvie a nechal by kartu neexistujúceho príspevku.
      emitFeedPostDeleted(post.id);
    } catch (error) {
      toast.error(
        translateFeedActionError(t, error, () =>
          t('feed.postDeleteError', 'Príspevok sa nepodarilo zmazať.'),
        ),
      );
    } finally {
      setDeleting(false);
    }
  };

  return { handleRemoveOwnTag, handleOwnTagRemoved, handleDeletePost };
}
