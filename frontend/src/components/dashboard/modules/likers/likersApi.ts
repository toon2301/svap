/**
 * Zoznam ľudí, čo dali lajk ponuke, položke portfólia alebo profilu (nález 262, etapa A, krok A1).
 *
 * Zoznamy príspevkov a komentárov Nástenky ostávajú v `lib/feedApi.ts` (`listFeedPostLikers`, `listFeedCommentLikers`);
 * súbory `lib/api.ts` a `lib/feedApi.ts` sú nad 500 riadkov, preto tri nové adresy a ich čítanie sú tu. Odpoveď má rovnaký
 * tvar ako pri Nástenke (`FeedLikersPage`: `results`, `next`, `previous`), takže ju číta ten istý dialóg.
 *
 * Skrývanie súkromných, neaktívnych a blokovaných účtov robí server pred stránkovaním (`_likers_response`), klient nič
 * nefiltruje ani nepreusporiadava. Zoznam, ktorý divák smie vidieť, sa nedá poznať z jeho obsahu: server pri skrytej ponuke,
 * neaktívnom vlastníkovi, bloku aj zmazanej položke odpovie rovnakým 404 (`isLikersNotFound`).
 */

import { api } from '@/lib/api';
import { toRelativeApiPath, type FeedLikersPage } from '@/lib/feedApi';

/** Čo sa lajkuje: ponuka alebo dopyt (`skills`), položka portfólia alebo profil používateľa. */
export type LikersSource = {
  kind: 'offer' | 'portfolio' | 'profile';
  id: number;
};

export type ListLikersParams = {
  pageSize?: number;
  /** `next` URL z predchádzajúcej stránky; prebije pageSize (nesie si vlastné query). */
  cursorUrl?: string | null;
};

/** Adresa zoznamu lajkujúcich, relatívna voči základnej adrese klienta `api` (rovnaký tvar ako `endpoints.feed.postLikers`). */
export function likersEndpoint({ kind, id }: LikersSource): string {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Invalid likers source id.');
  }
  switch (kind) {
    case 'offer':
      return `/auth/skills/${id}/likes/`;
    case 'portfolio':
      return `/auth/portfolio/${id}/likes/`;
    case 'profile':
      return `/auth/dashboard/users/${id}/profile/likes/`;
  }
}

function normalizeLikersPage(data: unknown): FeedLikersPage {
  const payload = (data ?? {}) as Partial<FeedLikersPage>;
  return {
    results: Array.isArray(payload.results) ? payload.results : [],
    next: typeof payload.next === 'string' ? payload.next : null,
    previous: typeof payload.previous === 'string' ? payload.previous : null,
  };
}

/** Ľudia, čo dali lajk (najnovší prvý). Neplatné `id` vyhodí chybu bez volania servera. */
export async function listLikers(
  source: LikersSource,
  { pageSize, cursorUrl }: ListLikersParams = {},
): Promise<FeedLikersPage> {
  const endpoint = likersEndpoint(source);
  let url = endpoint;
  if (cursorUrl) {
    url = toRelativeApiPath(cursorUrl);
  } else if (pageSize) {
    url = `${endpoint}?page_size=${encodeURIComponent(String(pageSize))}`;
  }
  const { data } = await api.get(url);
  return normalizeLikersPage(data);
}

/** Server odpovedal 404: zoznam divák nesmie vidieť alebo ho niet (skrytá, neaktívny vlastník, blok, zmazané). */
export function isLikersNotFound(error: unknown): boolean {
  return (error as { response?: { status?: unknown } } | null | undefined)?.response?.status === 404;
}
