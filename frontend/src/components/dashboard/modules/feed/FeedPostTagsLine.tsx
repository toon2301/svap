'use client';

/**
 * Riadok označených používateľov (nálezy 359 a 372, rozhodnutie R94): obyčajný text `@Meno` bez bubliny, jeden vzhľad pre
 * kartu, okno príspevku, mobilný detail aj prehliadač fotky. Nahrádza fialové bubliny, ktoré kreslil `FeedPostSharedBlock`.
 *
 * VZHĽAD (schválený majiteľom podľa návrhu z 30. 11. 2026): písmo 14 px polotučné, vo svetlom režime fialová `purple-700`, v
 * tmavom `purple-300`; v prehliadači fotky (`tone="onPhoto"`) biele na tmavej vrstve. Riadky sa zalamujú, medzera medzi nimi je
 * 2 px a medzi menami 12 px.
 *
 * NAJVIAC TRI MENÁ: zbalený riadok ukáže tri mená a od štvrtého sa ukáže „Viac“ (po ťuknutí všetci, potom „Menej“); vlastné
 * označenie prihláseného ostáva vždy medzi tromi (`splitVisibleTagged`). Slová „Viac“ a „Menej“ sú tie isté ako pri texte
 * príspevku (`feed.captionMore` a `feed.captionLess`), každé tlačidlo rozbaľuje len svoju časť.
 *
 * MENO je tlačidlo, ktoré otvorí profil označeného (`openUserProfile`: slug, inak id); `beforeNavigate` zatvorí obrazovku, z ktorej
 * sa odchádza (okno detailu, mobilný detail, prehliadač fotky). Bez adresy profilu je meno obyčajný text.
 *
 * „X“ patrí výhradne vlastnému označeniu (príznak dáva backend). Vidno ho 20 px, dotykový cieľ má 44 px (pseudoprvok `before`),
 * takže riadok nezväčšuje. Globálne pravidlo `button { min-height: 36px }` v `globals.css` sa na tlačidlách riadku ruší `min-h-0`,
 * inak by sa riadok zväčšil na 40 px, ako to robili bubliny.
 *
 * Komponent nič nevie o dialógu odstránenia: ťuk na „x“ len zavolá `onRemoveOwn` a potvrdenie rieši volajúci.
 */

import { useState } from 'react';
import type { FeedTaggedUser } from '@/lib/feedApi';
import { canOpenUserProfile, openUserProfile } from './feedProfileNavigation';
import { splitVisibleTagged } from './feedTaggedVisible';

type FeedPostTagsLineProps = {
  taggedUsers: FeedTaggedUser[];
  /** Ťuk na „x“ pri vlastnom označení: otvorí potvrdenie odstránenia (rozhoduje volajúci). */
  onRemoveOwn: () => void;
  /** Zatvorenie obrazovky pred prekliknutím na profil označeného; bez vlastnosti sa nič nezatvára. */
  beforeNavigate?: () => void;
  t: (key: string, fallback?: string) => string;
  /** `onPhoto`: biele písmo na tmavej vrstve prehliadača fotky. */
  tone?: 'default' | 'onPhoto';
};

/**
 * Spoločné triedy tlačidiel riadku: `min-h-0` ruší globálnu najmenšiu výšku tlačidla (`globals.css`); tlačidlá s textom majú
 * aj vlastné `text-sm`, lebo globálne pravidlo im nastavuje veľkosť písma samo a od rodiča by ju nezdedili.
 */
const BUTTON_BASE = 'min-h-0 focus:outline-none focus-visible:ring-2';

const NAME_COLOR = {
  default: 'text-purple-700 focus-visible:ring-purple-400/60 dark:text-purple-300',
  onPhoto: 'text-white focus-visible:ring-white/70',
} as const;

const TOGGLE_COLOR = {
  default:
    'text-gray-500 hover:text-purple-700 focus-visible:ring-purple-400/60 dark:text-gray-400 dark:hover:text-purple-300',
  onPhoto: 'text-white/80 hover:text-white focus-visible:ring-white/70',
} as const;

const REMOVE_COLOR = {
  default:
    'text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:ring-purple-400/60 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-gray-100',
  onPhoto: 'text-white/70 hover:bg-white/15 hover:text-white focus-visible:ring-white/70',
} as const;

export default function FeedPostTagsLine({
  taggedUsers,
  onRemoveOwn,
  beforeNavigate,
  t,
  tone = 'default',
}: FeedPostTagsLineProps) {
  const [expanded, setExpanded] = useState(false);
  if (taggedUsers.length === 0) return null;

  const { visible, hidden } = splitVisibleTagged(taggedUsers);
  const shown = expanded ? [...visible, ...hidden] : visible;
  const removeLabel = t('feed.tagRemoveAction', 'Odstrániť označenie');
  const toggleLabel = expanded
    ? t('feed.captionLess', 'Menej')
    : t('feed.captionMore', 'Viac');

  return (
    <ul
      className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm"
      data-testid="feed-post-tags"
    >
      {shown.map((user) => {
        const name = `@${user.display_name}`;
        return (
          <li
            key={user.id}
            data-testid={`feed-post-tag-${user.id}`}
            className="inline-flex items-center"
          >
            {canOpenUserProfile(user) ? (
              <button
                type="button"
                onClick={() => openUserProfile(user, { beforeNavigate })}
                className={`${BUTTON_BASE} text-sm font-medium underline-offset-2 hover:underline ${NAME_COLOR[tone]}`}
              >
                {name}
              </button>
            ) : (
              <span className={`font-medium ${NAME_COLOR[tone]}`}>{name}</span>
            )}
            {/* „x“ patrí VÝHRADNE vlastnému označeniu; príznak dáva backend, ktorý je aj tak jediný, kto o tom rozhoduje. */}
            {user.can_remove_tag === true ? (
              <button
                type="button"
                onClick={onRemoveOwn}
                data-testid="feed-post-tag-remove"
                aria-label={removeLabel}
                title={removeLabel}
                className={`relative ml-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors before:absolute before:-inset-3 before:content-[''] ${BUTTON_BASE} ${REMOVE_COLOR[tone]}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="h-3 w-3"
                  aria-hidden="true"
                >
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </svg>
              </button>
            ) : null}
          </li>
        );
      })}
      {hidden.length > 0 ? (
        <li className="inline-flex items-center">
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            aria-expanded={expanded}
            aria-label={`${toggleLabel} (${hidden.length})`}
            data-testid="feed-post-tags-toggle"
            className={`${BUTTON_BASE} text-sm font-medium underline-offset-2 transition-colors hover:underline ${TOGGLE_COLOR[tone]}`}
          >
            {toggleLabel}
          </button>
        </li>
      ) : null}
    </ul>
  );
}
