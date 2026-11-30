'use client';

import React, { useEffect, useState, useCallback, Suspense, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { api, endpoints } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import SearchOfferCard from '@/components/search/SearchOfferCard';
import { SearchOfferCardAuthorHeader } from '@/components/search/SearchOfferCardAuthorHeader';
import { SearchResultSkeleton } from '@/components/search/SearchResultSkeleton';
import SearchSortSelect from '@/components/search/SearchSortSelect';
import type { Offer } from '@/components/dashboard/modules/profile/profileOffersTypes';
import { mapSearchResultToOffer } from '@/components/search/mapSearchResultToOffer';
import { SearchUsersResults, type GlobalSearchUser } from '@/components/search/SearchUsersResults';
import { SearchOffersTab } from '@/components/search/SearchOffersTab';
import { openUserProfileFromSearch } from '@/components/dashboard/modules/profile/openUserProfileFromSearch';
import { useSearchPreviewTabNavigation } from '@/components/search/useSearchPreviewTabNavigation';
import { useCatalogNamesParam } from '@/components/search/useCatalogNamesParam';
import { useLatestRequest } from '@/components/search/useLatestRequest';

type SearchOffer = Offer & { user_id?: number };

const SORT_OPTIONS = [
  { value: 'newest', labelKey: 'search.sortNewest' },
  { value: 'rating_desc', labelKey: 'search.sortRatingDesc' },
  { value: 'price_asc', labelKey: 'search.sortPriceAsc' },
  { value: 'price_desc', labelKey: 'search.sortPriceDesc' },
] as const;
const VALID_SORTS = new Set<string>(SORT_OPTIONS.map((o) => o.value));
const VALID_RATINGS = new Set(['2', '3', '4']);
const VALID_TYPES = new Set(['offer', 'seeking']);
type SearchTab = 'all' | 'users' | 'offers';

function parseTab(value: string | null): SearchTab {
  if (value === 'users' || value === 'offers') return value;
  return 'all';
}

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const safeGet = (key: string) => searchParams?.get(key) ?? null;
  const q = safeGet('q') ?? '';
  const { t } = useLanguage();
  const catalogNamesParam = useCatalogNamesParam(q);
  const beginSearchRequest = useLatestRequest();
  const beginGlobalRequest = useLatestRequest();

  const tab = parseTab(safeGet('tab'));

  const urlSort = safeGet('sort') ?? '';
  const urlRating = safeGet('rating') ?? '';
  const urlPriceMin = safeGet('price_min') ?? '';
  const urlPriceMax = safeGet('price_max') ?? '';
  const urlType = safeGet('type') ?? '';
  const urlPage = safeGet('page') ?? '';
  const urlUsersPage = safeGet('users_page') ?? '';

  const parsedSort = VALID_SORTS.has(urlSort) ? urlSort : 'newest';
  const parsedMinRating =
    urlRating && VALID_RATINGS.has(urlRating) ? Number(urlRating) : null;
  const parsedPriceMin = urlPriceMin;
  const parsedPriceMax = urlPriceMax;
  const parsedOfferType: 'all' | 'offer' | 'seeking' = VALID_TYPES.has(urlType)
    ? (urlType as 'offer' | 'seeking')
    : 'all';
  const parsedPage = (() => {
    const n = Number.parseInt(String(urlPage || ''), 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  })();
  const parsedUsersPage = (() => {
    const n = Number.parseInt(String(urlUsersPage || ''), 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  })();

  const [sort, setSort] = useState<string>(parsedSort);
  const [minRating, setMinRating] = useState<number | null>(parsedMinRating);
  const [priceMin, setPriceMin] = useState<string>(parsedPriceMin);
  const [priceMax, setPriceMax] = useState<string>(parsedPriceMax);
  const [offerType, setOfferType] = useState<'all' | 'offer' | 'seeking'>(parsedOfferType);
  const [results, setResults] = useState<Offer[]>([]);
  const [total, setTotal] = useState(0);
  const [isCapped, setIsCapped] = useState(false);
  const [page, setPage] = useState(parsedPage);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flippedCards, setFlippedCards] = useState<Set<string>>(new Set());

  // Global search (users + offers)
  const [globalUsers, setGlobalUsers] = useState<GlobalSearchUser[]>([]);
  const [globalOffers, setGlobalOffers] = useState<Offer[]>([]);
  const [globalUsersCount, setGlobalUsersCount] = useState(0);
  const [globalOffersCount, setGlobalOffersCount] = useState(0);
  const [globalUsersCapped, setGlobalUsersCapped] = useState(false);
  const [globalOffersCapped, setGlobalOffersCapped] = useState(false);
  const [globalUsersTotalPages, setGlobalUsersTotalPages] = useState(0);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const replaceSearchParams = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === '') {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      const qs = params.toString();
      if (qs === (searchParams?.toString() ?? '')) return;
      router.replace(qs ? `/search?${qs}` : '/search', { scroll: false });
    },
    [router, searchParams],
  );
  const showMore = useSearchPreviewTabNavigation(searchParams?.toString() ?? '', replaceSearchParams);

  // URL is source of truth: sync state from query params (back/forward, shared links, manual edits).
  useEffect(() => {
    if (sort !== parsedSort) setSort(parsedSort);
    if (minRating !== parsedMinRating) setMinRating(parsedMinRating);
    if (priceMin !== parsedPriceMin) setPriceMin(parsedPriceMin);
    if (priceMax !== parsedPriceMax) setPriceMax(parsedPriceMax);
    if (offerType !== parsedOfferType) setOfferType(parsedOfferType);
    if (page !== parsedPage) setPage(parsedPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedSort, parsedMinRating, parsedPriceMin, parsedPriceMax, parsedOfferType, parsedPage]);

  // page reset when filters/sort/query change (via URL): force page=1
  const filterSignature = `${q.trim()}|${parsedSort}|${parsedMinRating ?? ''}|${parsedPriceMin}|${parsedPriceMax}|${parsedOfferType}`;
  const prevSignatureRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevSignatureRef.current === null) {
      prevSignatureRef.current = filterSignature;
      return;
    }
    if (prevSignatureRef.current !== filterSignature) {
      prevSignatureRef.current = filterSignature;
      if (parsedPage !== 1) {
        replaceSearchParams({ page: '1' });
      }
    }
  }, [filterSignature, parsedPage, replaceSearchParams]);

  // users_page reset when query changes
  const usersQueryRef = useRef<string | null>(null);
  useEffect(() => {
    if (usersQueryRef.current === null) {
      usersQueryRef.current = q.trim();
      return;
    }
    if (usersQueryRef.current !== q.trim()) {
      usersQueryRef.current = q.trim();
      if (parsedUsersPage !== 1) {
        replaceSearchParams({ users_page: null });
      }
    }
  }, [q, parsedUsersPage, replaceSearchParams]);

  // Scroll to top when filters, sort, or page change (skip initial mount)
  const scrollParamsSignature = `${urlRating}|${urlPriceMin}|${urlPriceMax}|${urlType}|${urlSort}|${urlPage}|${urlUsersPage}`;
  const isInitialMountRef = useRef(true);
  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [scrollParamsSignature]);

  const fetchSearch = useCallback(async () => {
    const isCurrent = beginSearchRequest();
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      setTotal(0);
      setIsCapped(false);
      setPage(1);
      setTotalPages(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(endpoints.search, {
        params: {
          q: trimmed,
          page,
          page_size: 12,
          sort,
          min_rating: minRating ?? undefined,
          price_min: priceMin || undefined,
          price_max: priceMax || undefined,
          type: offerType === 'all' ? undefined : offerType,
          catalog_names: catalogNamesParam,
        },
      });
      if (!isCurrent()) return;

      const list = Array.isArray(data?.results) ? data.results : [];
      const mapped: SearchOffer[] = list.map((s: Record<string, unknown>) =>
        mapSearchResultToOffer(s) as SearchOffer,
      );
      const currentUserId = user?.id ?? null;
      const filtered = currentUserId != null
        ? mapped.filter((o: SearchOffer) => o.user_id !== currentUserId)
        : mapped;
      setResults(filtered);
      setTotal(Number(data?.total) ?? 0);
      setIsCapped(Boolean(data?.is_capped));
      setPage(Number(data?.page) ?? 1);
      setTotalPages(Number(data?.total_pages) ?? 0);
    } catch (err: unknown) {
      if (!isCurrent()) return;
      setResults([]);
      setTotal(0);
      setIsCapped(false);
      setPage(1);
      setTotalPages(0);
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : null;
      // Prázdny text znamená, že server žiadnu správu neposlal: ukáže sa preložená všeobecná hláška (pri vykreslení).
      setError(typeof msg === 'string' ? msg : '');
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [q, sort, page, minRating, priceMin, priceMax, offerType, user?.id, catalogNamesParam, beginSearchRequest]);

  useEffect(() => {
    if (tab !== 'offers') return;
    void fetchSearch();
  }, [tab, fetchSearch]);

  const handleToggleFlip = useCallback((cardId: string) => {
    setFlippedCards((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  }, []);

  const hasActiveFilters = Boolean(
    (urlRating && VALID_RATINGS.has(urlRating)) ||
      (urlPriceMin && urlPriceMin.trim() !== '') ||
      (urlPriceMax && urlPriceMax.trim() !== '') ||
      (urlType && VALID_TYPES.has(urlType)),
  );

  const clearAllFilters = useCallback(() => {
    replaceSearchParams({
      rating: null,
      price_min: null,
      price_max: null,
      type: null,
      page: '1',
    });
  }, [replaceSearchParams]);

  const USERS_PAGE_SIZE = 24;

  const fetchGlobal = useCallback(async () => {
    const isCurrent = beginGlobalRequest();
    const trimmed = q.trim();
    if (!trimmed) {
      setGlobalUsers([]);
      setGlobalOffers([]);
      setGlobalUsersCount(0);
      setGlobalOffersCount(0);
      setGlobalUsersCapped(false);
      setGlobalOffersCapped(false);
      setGlobalUsersTotalPages(0);
      setGlobalError(null);
      setGlobalLoading(false);
      return;
    }

    setGlobalLoading(true);
    setGlobalError(null);
    const isUsersTab = tab === 'users';
    const params: Record<string, string | number> = {
      q: trimmed,
      users_page: isUsersTab ? parsedUsersPage : 1,
      users_page_size: isUsersTab ? USERS_PAGE_SIZE : 5,
      include_offers: isUsersTab ? 'false' : 'true',
    };
    if (!isUsersTab) {
      params.offers_page = 1;
      params.offers_page_size = 9;
    }
    if (catalogNamesParam) params.catalog_names = catalogNamesParam;
    try {
      const { data } = await api.get(endpoints.searchGlobal, { params });
      if (!isCurrent()) return;
      const users = Array.isArray(data?.users) ? (data.users as GlobalSearchUser[]) : [];
      const offersRaw = Array.isArray(data?.offers) ? (data.offers as Record<string, unknown>[]) : [];
      const offersMapped = offersRaw.map((s) => mapSearchResultToOffer(s));
      const currentUserId = user?.id ?? null;
      const offersFiltered = currentUserId != null
        ? offersMapped.filter((o) => (o as Offer & { user_id?: number }).user_id !== currentUserId)
        : offersMapped;
      setGlobalUsers(users);
      setGlobalOffers(offersFiltered);
      setGlobalUsersCount(Number(data?.users_count) ?? users.length);
      setGlobalOffersCount(Number(data?.offers_count) ?? offersFiltered.length);
      setGlobalUsersCapped(Boolean(data?.users_is_capped));
      setGlobalOffersCapped(Boolean(data?.offers_is_capped));
      setGlobalUsersTotalPages(Number(data?.users_total_pages) ?? 0);
    } catch (err: unknown) {
      if (!isCurrent()) return;
      setGlobalUsers([]);
      setGlobalOffers([]);
      setGlobalUsersCount(0);
      setGlobalOffersCount(0);
      setGlobalUsersCapped(false);
      setGlobalOffersCapped(false);
      setGlobalUsersTotalPages(0);
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : null;
      setGlobalError(typeof msg === 'string' ? msg : '');
    } finally {
      if (isCurrent()) setGlobalLoading(false);
    }
  }, [q, tab, parsedUsersPage, user?.id, catalogNamesParam, beginGlobalRequest]);

  useEffect(() => {
    if (tab === 'offers') return;
    void fetchGlobal();
  }, [tab, fetchGlobal]);

  const trimmedQ = q.trim();
  const displayQ = trimmedQ || '';
  // Capped count: nad hranicou backendu zobrazíme "N+" (napr. "500+ výsledkov").
  const formatCount = (count: number, capped: boolean) =>
    capped
      ? t('search.resultsCountCapped', '{{count}}+ výsledkov').replace('{{count}}', String(count))
      : t('search.resultsCount', '{{count}} výsledkov').replace('{{count}}', String(count));
  const headerCountText = (() => {
    if (!trimmedQ) return t('search.emptyEnterQuery', 'Zadajte výraz do vyhľadávacieho poľa.');
    if (tab === 'offers') {
      // Backend (search_view) vyžaduje aspoň 2 znaky alebo aktívny filter.
      if (trimmedQ.length === 1 && !hasActiveFilters) {
        return t('search.minTwoChars', 'Zadajte aspoň 2 znaky alebo vyberte filter.');
      }
      return loading
        ? t('search.loading', 'Načítavam…')
        : formatCount(total, isCapped);
    }
    if (globalLoading) return t('search.loading', 'Načítavam…');
    if (tab === 'users') return formatCount(globalUsersCount, globalUsersCapped);
    return formatCount(
      globalUsersCount + globalOffersCount,
      globalUsersCapped || globalOffersCapped,
    );
  })();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] pt-12 lg:pt-0">
      {/* Mobile top bar (iba mobil): späť na vyhľadávanie v dashboarde */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white dark:bg-black border-b border-gray-200 dark:border-gray-800 shadow-sm">
        <div className="grid grid-cols-3 items-center px-3 h-12">
          <div className="flex items-center justify-start h-full">
            <button
              type="button"
              onClick={() => router.push('/dashboard/search')}
              className="p-2 -ml-2"
              aria-label={t('search.back', 'Späť')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
              </svg>
            </button>
          </div>
          <div className="text-center flex items-center justify-center h-full">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white whitespace-nowrap">
              {t('navigation.search', 'Vyhľadávanie')}
            </h1>
          </div>
          <div />
        </div>
      </div>

      <div className="mb-4">
        <div className="flex w-full p-1 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-[#0f0f10]">
          {([
            { id: 'all', label: t('search.tabAll', 'Všetko') },
            { id: 'users', label: t('search.tabPeople', 'Ľudia') },
            { id: 'offers', label: t('search.tabOffers', 'Ponuky') },
          ] as const).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  replaceSearchParams({
                    tab: item.id === 'all' ? null : item.id,
                    page: item.id === 'offers' ? '1' : null,
                    users_page: item.id === 'users' ? '1' : null,
                  });
                }}
                className={[
                  'flex-1 text-center px-4 py-2 text-sm font-semibold rounded-2xl transition-colors',
                  active
                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                    : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#141416] border border-transparent',
                ].join(' ')}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-1">
            {t('search.resultsFor', 'Výsledky pre:')} „{displayQ || '…'}“
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">{headerCountText}</p>
        </div>

        {trimmedQ && tab === 'offers' && (
          <div className="w-full sm:w-auto sm:min-w-[180px]">
            <SearchSortSelect
              value={sort}
              onChange={(v) => {
                if (VALID_SORTS.has(v)) {
                  setSort(v);
                  replaceSearchParams({ sort: v, page: '1' });
                }
              }}
            />
          </div>
        )}
      </div>

      <div className="w-full mb-6">
        <div className="border-t border-gray-200 dark:border-gray-700" />
      </div>

      {tab === 'offers' ? (
        <>
          {error !== null && <div className="mb-4 error-alert-modern text-sm">{error || t('search.loadFailed', 'Nepodarilo sa načítať výsledky.')}</div>}
          <SearchOffersTab
            t={t}
            trimmedQ={trimmedQ}
            loading={loading}
            results={results}
            flippedCards={flippedCards}
            onToggleFlip={handleToggleFlip}
            minRating={minRating}
            onMinRatingChange={(next) => {
              setMinRating(next);
              setPage(1);
              replaceSearchParams({ rating: next ? String(next) : null, page: '1' });
            }}
            priceMin={priceMin}
            onPriceMinChange={(next) => {
              setPriceMin(next);
              setPage(1);
              replaceSearchParams({ price_min: next || null, page: '1' });
            }}
            priceMax={priceMax}
            onPriceMaxChange={(next) => {
              setPriceMax(next);
              setPage(1);
              replaceSearchParams({ price_max: next || null, page: '1' });
            }}
            offerType={offerType}
            onOfferTypeChange={(next) => {
              setOfferType(next);
              setPage(1);
              replaceSearchParams({ type: next === 'all' ? null : next, page: '1' });
            }}
            hasActiveFilters={hasActiveFilters}
            onClearAllFilters={clearAllFilters}
            page={page}
            totalPages={totalPages}
            onPageChange={(next) => {
              setPage(next);
              replaceSearchParams({ page: String(next) });
            }}
          />
        </>
      ) : (
        <>
          {globalError !== null && <div className="mb-4 error-alert-modern text-sm">{globalError || t('search.loadFailed', 'Nepodarilo sa načítať výsledky.')}</div>}

          {!trimmedQ ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <p className="text-base font-medium text-gray-900 dark:text-white mb-2">
                {t('search.emptyEnterQuery', 'Zadajte výraz do vyhľadávacieho poľa.')}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Tab "all" = preview (max 5 users); tab "users" = full list */}
              <SearchUsersResults
                title={t('search.tabPeople', 'Ľudia')}
                users={tab === 'all' ? globalUsers.slice(0, 5) : globalUsers}
                loading={globalLoading}
                count={globalUsersCount}
                currentUserId={user?.id ?? null}
              />
              {tab === 'all' && globalUsersCount > 5 && (
                <button
                  type="button"
                  onClick={() => showMore('users')}
                  className="mt-2 w-full text-center text-sm font-semibold text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
                >
                  {t('search.showMorePeople', 'Zobraziť viac ľudí')}
                </button>
              )}

              {tab === 'users' && globalUsersTotalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <button
                    type="button"
                    disabled={parsedUsersPage === 1}
                    onClick={() =>
                      replaceSearchParams({ users_page: String(Math.max(1, parsedUsersPage - 1)) })
                    }
                    className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 dark:text-white"
                  >
                    {t('search.paginationPrevious', 'Predošlá')}
                  </button>
                  {Array.from({ length: globalUsersTotalPages }, (_, i) => i + 1).map(
                    (number) => (
                      <button
                        key={number}
                        type="button"
                        onClick={() => replaceSearchParams({ users_page: String(number) })}
                        className={`px-3 py-1.5 text-sm rounded-lg border ${
                          parsedUsersPage === number
                            ? 'bg-purple-600 text-white border-purple-600'
                            : 'border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900 text-gray-900 dark:text-white'
                        }`}
                      >
                        {number}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    disabled={parsedUsersPage >= globalUsersTotalPages}
                    onClick={() =>
                      replaceSearchParams({
                        users_page: String(Math.min(globalUsersTotalPages, parsedUsersPage + 1)),
                      })
                    }
                    className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 dark:text-white"
                  >
                    {t('search.paginationNext', 'Ďalšia')}
                  </button>
                </div>
              )}

              {tab === 'all' && (
                <section className="w-full">
                  <div className="flex items-end justify-between gap-3 mb-3">
                    <div>
                      <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{t('search.tabOffers', 'Ponuky')}</h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{formatCount(globalOffersCount, globalOffersCapped)}</p>
                    </div>
                  </div>

                  {globalLoading && globalOffers.length === 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[clamp(1rem,2vw,1.5rem)]">
                      {Array.from({ length: 6 }, (_, i) => (
                        <SearchResultSkeleton key={i} />
                      ))}
                    </div>
                  ) : globalOffers.length === 0 ? (
                    <div className="text-sm text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800 rounded-2xl bg-white/60 dark:bg-[#0f0f10] px-4 py-5">
                      {t('search.noOffers', 'Žiadne ponuky.')}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[clamp(1rem,2vw,1.5rem)]">
                        {globalOffers.slice(0, 9).map((offer) => {
                        const cardId =
                          offer.id != null
                            ? String(offer.id)
                            : `${offer.category || 'cat'}-${offer.subcategory || 'sub'}-${offer.description || 'desc'}`;
                        const isFlipped = flippedCards.has(cardId);
                        const ext = offer as Offer & {
                          user_display_name?: string;
                          owner_user_type?: string;
                          user_id?: number;
                          owner_slug?: string;
                          owner_avatar_url?: string;
                        };
                        const ownerDisplayName = typeof ext.user_display_name === 'string' ? ext.user_display_name : '';
                        const identifier = (ext.owner_slug && ext.owner_slug.trim()) || (ext.user_id != null ? String(ext.user_id) : '');

                        return (
                          <div key={offer.id} className="relative group">
                            <div className="rounded-2xl overflow-visible border border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-[#0f0f10] shadow-sm hover:shadow transition-shadow">
                              <SearchOfferCardAuthorHeader
                                displayName={ownerDisplayName || t('requests.userFallback', 'Používateľ')}
                                avatarUrl={ext.owner_avatar_url}
                                ownerUserType={ext.owner_user_type}
                                onProfileClick={() => openUserProfileFromSearch(router, identifier)}
                              />
                              <SearchOfferCard
                                offer={offer}
                                accountType={ext.owner_user_type === 'company' ? 'business' : 'personal'}
                                t={t}
                                isFlipped={isFlipped}
                                onToggleFlip={() => handleToggleFlip(cardId)}
                                isOtherUserProfile={true}
                                ownerDisplayName={ownerDisplayName || undefined}
                                onRequestClick={undefined}
                                onMessageClick={undefined}
                                requestLabel={undefined}
                                isRequestDisabled={false}
                                compactTop={true}
                              />
                            </div>
                          </div>
                        );
                      })}
                      </div>
                      {globalOffersCount > 9 && (
                        <button
                          type="button"
                          onClick={() => showMore('offers')}
                          className="mt-2 w-full text-center text-sm font-semibold text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
                        >
                          {t('search.showMoreOffers', 'Zobraziť viac ponúk')}
                        </button>
                      )}
                    </>
                  )}
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function SearchResultsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600" />
      </div>
    }>
      <SearchResultsContent />
    </Suspense>
  );
}
