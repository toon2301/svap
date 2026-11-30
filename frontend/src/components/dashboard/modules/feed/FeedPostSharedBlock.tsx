'use client';

/**
 * Zdieľaný obsah pod príspevkom: text zdieľajúceho nad náhľadom, pod ním riadok označených používateľov (`FeedPostTagsLine`)
 * a vnorený náhľad zdieľanej ponuky, portfólia alebo príspevku.
 *
 * Presunuté z `FeedPostCard.tsx` bez zmeny (krok d delenia karty, nález 333, R23): JSX, komentáre aj obsluhy sú
 * rovnaké ako predtým, mení sa len odsadenie (o štyri znaky) a podmienka z výrazu v JSX sa stala skorým `return null`
 * (od nálezov 359 a 372 len `isShared`). Text zdieľajúceho (`sharedCaptionNode`) sa presunul s blokom, lebo ho používa len
 * on. Komponent nemá vlastný stav ani efekty; otvárače (preklik na zdroj, náhľad zdieľaného príspevku, fotka v reposte,
 * odstránenie označenia) dostáva od karty ako vlastnosti. Jediný hák je údaj, či stojí v ľavom stĺpci
 * dvojstĺpcového okna (`useFeedDetailSplit`): len tam dostane karta ponuky a portfólia pružnú plochu fotky.
 *
 * PRUŽNÝ STĹPEC OKNA (`fillHeight`): koreňový `div` ostáva PRIAMYM potomkom koreňa karty, na rovnakom mieste medzi
 * médiami a riadkom akcií, a nič sa neobaľuje; pri zdieľanom obsahu v okne je jedinou pružnou časťou stĺpca. `fillHeight`
 * aj `fixedBlock` idú ako vlastnosti do toho istého výrazu v `className`. Voľný príspevok tento blok nemá (komponent
 * vracia `null`): jeho text a označených kreslí `FeedPostCardText`.
 *
 * OZNAČENÍ (nálezy 359, 372 a 368, rozhodnutie R94): riadok označených stojí pod textom zdieľajúceho a nad náhľadom, v ľavom
 * stĺpci okna aj mimo neho. Bubliny pod náhľadom a pružný blok len s označenými (nález 368: bral si polovicu voľného miesta
 * pri príspevku s fotkou) zanikli, lebo voľný príspevok označených kreslí mimo tohto bloku.
 *
 * TEXT ZDIEĽAJÚCEHO V OKNE (ľavý stĺpec dvojstĺpcového okna): karta je hlavný obsah a text je jej komentár, preto má
 * päť riadkov (`SPLIT_SHARED_CAPTION_LINES`) a po rozbalení nemá pevný strop (`fillParent`): vyplní zvyšok stĺpca,
 * ustúpi karte, keď sa nezmestí (najmenej päť riadkov), a posúva sa len vo vlastnom rámčeku. Medzery medzi súrodencami
 * dáva v ľavom stĺpci `gap-3` namiesto `space-y-3`: repost s fotkou rozpúšťa obal karty a rám (`display: contents`), na
 * ktorých by sa vonkajšie okraje stratili. Mimo ľavého stĺpca ostáva všetko ako predtým.
 *
 * PROFIL PÔVODNÉHO AUTORA (nález 362): avatar a meno nad náhľadom otvoria jeho profil (`openUserProfile` s vlastníkom z feed API,
 * `shared_content.owner`); v okne detailu sa pred odchodom zatvorí okno (`closeOverlayOnLeave` z karty, rovnako ako pri
 * hlavičke). Pri nedostupnom zdroji backend vlastníka neposiela, takže sa riadok nepreklikáva.
 *
 * REPOST TEXTOVÉHO PRÍSPEVKU V OKNE (`useFeedDetailTextOnly`, R73 a R77): nič tu nesúperí o miesto, preto má text zdieľajúceho
 * desať riadkov (`DETAIL_CAPTION_LINES`; predtým bol celý) a pôvodný text päť (`SharedContentPreviewCard`); „Viac" je od
 * 11. a od 6. riadku.
 */

import FeedPostCaption, {
  CARD_CAPTION_LINES,
  DETAIL_CAPTION_LINES,
} from './FeedPostCaption';
import { useFeedDetailSplit } from './FeedDetailSplitContext';
import { useFeedDetailTextOnly } from './FeedDetailTextOnlyContext';
import { openUserProfile } from './feedProfileNavigation';
import FeedPostTagsLine from './FeedPostTagsLine';
import SharedContentPreviewCard from './SharedContentPreviewCard';
import { sharedContentCardFromPost } from './sharedContentCard';
import type { FeedPost, FeedTaggedUser } from '@/lib/feedApi';

type FeedPostSharedBlockProps = {
  /** Okno detailu s pružným stĺpcom: blok je v ňom pri zdieľanom obsahu jediná pružná časť. */
  fillHeight: boolean;
  /** Trieda pevného bloku pružného stĺpca: `shrink-0` pri `fillHeight`, inak prázdny reťazec. */
  fixedBlock: string;
  isShared: boolean;
  isDetail: boolean;
  caption: string;
  opensMobileDetail: boolean;
  setMobileDetailOpen: (open: boolean) => void;
  post: FeedPost;
  isSelfShare: boolean;
  handleOpenSharedSource: (() => void) | undefined;
  handleOpenSharedPostPreview: (() => void) | undefined;
  /** Preklik VON z karty (profil pôvodného autora): v okne detailu zavrie okno; bez vlastnosti sa nič nezatvára. */
  closeOverlayOnLeave?: () => void;
  sharedPhotoPostId: number | null;
  setSharedPhotoOpen: (open: boolean) => void;
  taggedUsers: FeedTaggedUser[];
  setTagRemoveOpen: (open: boolean) => void;
  t: (key: string, fallback?: string) => string;
};

/** Text zdieľajúceho nad kartou v dvojstĺpcovom okne: karta je hlavný obsah, text je jej komentár, preto kratší náhľad. */
const SPLIT_SHARED_CAPTION_LINES = 5;

export default function FeedPostSharedBlock({
  fillHeight,
  fixedBlock,
  isShared,
  isDetail,
  caption,
  opensMobileDetail,
  setMobileDetailOpen,
  post,
  isSelfShare,
  handleOpenSharedSource,
  handleOpenSharedPostPreview,
  closeOverlayOnLeave,
  sharedPhotoPostId,
  setSharedPhotoOpen,
  taggedUsers,
  setTagRemoveOpen,
  t,
}: FeedPostSharedBlockProps) {
  // Pružná plocha fotky ide len do ľavého stĺpca dvojstĺpcového okna (pevná výška); jednostĺpcové okno ju nemá.
  const inSplitColumn = useFeedDetailSplit();
  // Okno príspevku len s textom (R73, R77): text zdieľajúceho má desať riadkov, pôvodný text päť; blok je pružný len
  // vtedy, keď nesie zdieľaný obsah.
  const textOnly = useFeedDetailTextOnly();
  if (!isShared) return null;

  // Preklik na profil pôvodného autora zo zdieľaného obsahu: vlastník je z feed API (`shared_content.owner`, pri nedostupnom
  // zdroji `null`), pred odchodom sa zatvorí okno detailu.
  const sharedOwner = post.shared_content?.owner ?? null;
  const handleOpenSharedOwner = sharedOwner
    ? () => openUserProfile(sharedOwner, { beforeNavigate: closeOverlayOnLeave })
    : undefined;

  // Text autora zdieľania – v okne ide nad náhľad, na karte pod neho.
  const sharedCaptionNode =
    caption ? (
      <FeedPostCaption
        text={caption}
        boundedExpansion={isDetail}
        expansionBound={fillHeight ? 'roomy' : 'compact'}
        maxLines={
          textOnly
            ? DETAIL_CAPTION_LINES
            : isDetail
              ? fillHeight && inSplitColumn
                ? SPLIT_SHARED_CAPTION_LINES
                : DETAIL_CAPTION_LINES
              : CARD_CAPTION_LINES
        }
        fillParent={fillHeight && inSplitColumn && !textOnly}
        collapseBlankLines
        onTextClick={
          opensMobileDetail ? () => setMobileDetailOpen(true) : undefined
        }
      />
    ) : null;

  // Pružný je blok v okne so zdieľaným obsahom (voľný príspevok tento blok nemá, nález 368).
  const flexible = fillHeight;

  return (
    <div
      className={`${flexible && inSplitColumn ? 'gap-3' : 'space-y-3'} px-4 py-3 ${
        // V okne detailu je náhľad JEDINÁ pružná časť stĺpca: keď sa
        // nezmestí, scrolluje sa on, nie karta. Bez toho by sa pri vyššom
        // náhľade (ponuka s fotkou) rozhýbala aj hlavička a riadok akcií –
        // tie musia stáť bez ohľadu na to, či náhľad fotku má.
        //
        // Zdieľaný príspevok a vlastné fotky sa nikdy nestretnú (backend
        // posiela `images` len pri `free_post`), takže o `flex-1` tu nie je
        // s čím súperiť.
        flexible
          ? `subtle-scrollbar min-h-0 flex-1 overflow-y-auto${
              inSplitColumn ? ' flex flex-col' : ''
            }`
          : fixedBlock
      }`}
    >
      {/* Sprievodný text zdieľajúceho ide VŽDY nad náhľad – rovnaké
          pravidlo ako „text nad fotkou" pri voľnom príspevku. Je to jeho
          komentár k obsahu, takže sa má prečítať skôr než obsah sám. */}
      {sharedCaptionNode}

      {taggedUsers.length ? (
        // Záporný horný okraj stiahne medzeru medzi textom a riadkom na 8 px (schválený návrh).
        <div className={sharedCaptionNode ? '-mt-1' : undefined}>
          <FeedPostTagsLine
            taggedUsers={taggedUsers}
            onRemoveOwn={() => setTagRemoveOpen(true)}
            beforeNavigate={closeOverlayOnLeave}
            t={t}
          />
        </div>
      ) : null}

      <SharedContentPreviewCard
        data={sharedContentCardFromPost(post)}
        hideOwner={isSelfShare}
        onOpenOwner={handleOpenSharedOwner}
        onOpenSource={handleOpenSharedSource}
        onOpenPostPreview={handleOpenSharedPostPreview}
        // Fotka vnútri repostu patrí PÔVODNÉMU príspevku – otvára jeho
        // fotoprehliadač, nie detail zdieľajúceho.
        onOpenPostPhoto={
          sharedPhotoPostId != null
            ? () => setSharedPhotoOpen(true)
            : undefined
        }
        fillHeight={fillHeight && inSplitColumn}
      />
    </div>
  );
}
