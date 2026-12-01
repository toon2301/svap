'use client';

/**
 * Text voľného príspevku v karte a pod ním riadok označených používateľov (nálezy 359 a 372, rozhodnutie R94).
 *
 * Poradie v karte je hlavička, text, TENTO riadok označených, fotky, riadok akcií. Označení tak stoja nad fotkou, nie pod ňou,
 * ako to bolo s bublinami v `FeedPostSharedBlock`. Pri príspevku bez textu je riadok hneď pod hlavičkou. Pri zdieľanom obsahu
 * komponent nekreslí nič: text zdieľajúceho aj označených (pod textom, nad náhľadom) kreslí `FeedPostSharedBlock`.
 *
 * Vracia fragment, takže text aj riadok označených ostávajú PRIAMYMI potomkami koreňa karty a v DOM nepribudne obal. Riadok
 * označených je pevný blok (`fixedBlock`, v pružnom stĺpci okna `shrink-0`), takže nesúperí s fotkou o miesto: tým sa rieši aj
 * nález 368 (blok s označenými si v okne s fotkou bral polovicu voľného miesta). Záporný horný okraj stiahne medzeru medzi textom
 * a riadkom na 8 px (schválený návrh).
 */

import type { FeedTaggedUser } from '@/lib/feedApi';
import FeedPostCardCaption from './FeedPostCardCaption';
import FeedPostTagsLine from './FeedPostTagsLine';

type FeedPostCardTextProps = {
  isShared: boolean;
  caption: string;
  isDetail: boolean;
  fillHeight: boolean;
  /** Trieda pevného bloku pružného stĺpca: `shrink-0` pri `fillHeight`, inak prázdny reťazec. */
  fixedBlock: string;
  /** Ťuk na samotný text (mobilná karta ním otvára detail); `undefined` = text nie je ťukateľný. */
  onTextClick: (() => void) | undefined;
  taggedUsers: FeedTaggedUser[];
  /** Ťuk na „x“ pri vlastnom označení: otvorí potvrdenie odstránenia. */
  onRemoveOwnTag: () => void;
  /** Zatvorenie okna detailu pred prekliknutím na profil označeného. */
  beforeNavigate?: () => void;
  t: (key: string, fallback?: string) => string;
};

export default function FeedPostCardText({
  isShared,
  caption,
  isDetail,
  fillHeight,
  fixedBlock,
  onTextClick,
  taggedUsers,
  onRemoveOwnTag,
  beforeNavigate,
  t,
}: FeedPostCardTextProps) {
  if (isShared) return null;

  return (
    <>
      {caption ? (
        <FeedPostCardCaption
          caption={caption}
          isDetail={isDetail}
          fillHeight={fillHeight}
          fixedBlock={fixedBlock}
          onTextClick={onTextClick}
        />
      ) : null}
      {taggedUsers.length > 0 ? (
        <div className={`px-4 pb-3 ${caption ? '-mt-1' : ''} ${fixedBlock}`}>
          <FeedPostTagsLine
            taggedUsers={taggedUsers}
            onRemoveOwn={onRemoveOwnTag}
            beforeNavigate={beforeNavigate}
            t={t}
          />
        </div>
      ) : null}
    </>
  );
}
