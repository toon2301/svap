"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { api, endpoints } from '@/lib/api';
import { getProfileDisplayName } from '@/lib/profileDisplayName';
import { type User } from '@/types';
import { type SearchResults, type SearchSkill } from '../types';
import { getUserProfileFromCache } from '../../profile/profileUserCache';
import { recentSearchDeletions, writeRecentSearchesIfPresent } from '../recentSearchStorage';
import { type SearchStateProps } from './useSearchState';

export interface RecentSearchesProps {
  recentSearches: SearchResults[];
  handleRecentResultClick: (result: SearchResults) => void;
}

interface UseRecentSearchesParams {
  user: User;
  searchState: SearchStateProps;
}

/**
 * Custom hook pre spravovanie posledných vyhľadávaní
 */
export function useRecentSearches({ user, searchState }: UseRecentSearchesParams): RecentSearchesProps {
  const [recentSearches, setRecentSearches] = useState<SearchResults[]>([]);
  
  const { 
    setResults, 
    setHasSearched, 
    setIsFromRecentSearch, 
    setError,
    setIsSearching,
    searchAbortControllerRef,
  } = searchState;

  // Controller posledného kliku na históriu; slúži len na zrušenie kliku pri odmontovaní hooku.
  const clickControllerRef = useRef<AbortController | null>(null);
  // Stav počítadla zmazaní pri načítaní zoznamu do pamäte; po zmazaní sa z pamäte už nezapisuje (nález 463).
  const loadedDeletionsRef = useRef('');

  // Odmontovanie ruší rozbehnutý klik: po ňom sa už nič nezapíše do stavu ani do histórie.
  useEffect(() => () => {
    clickControllerRef.current?.abort();
  }, []);

  // Načítať posledné vyhľadávania (výsledky) z localStorage pri mounte alebo zmene používateľa
  useEffect(() => {
    if (typeof window === 'undefined' || !user?.id) {
      setRecentSearches([]);
      return;
    }
    
    try {
      // Použiť kľúč per používateľ
      const storageKey = `searchRecentResults_${user.id}`;
      loadedDeletionsRef.current = recentSearchDeletions();
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const searches = JSON.parse(stored) as SearchResults[];
        // Obmedziť na 20 posledných (história) – zobrazovať budeme max 5
        const limited = searches.slice(0, 20);
        setRecentSearches(limited);
      } else {
        // Ak nie sú žiadne vyhľadávania pre tohto používateľa, vymazať state
        setRecentSearches([]);
      }
    } catch {
      // Ignorovať chyby pri parsovaní
      setRecentSearches([]);
    }
  }, [user?.id]);

  // Aktualizovať mená v histórii vyhľadávania, ak sa zmení profil aktuálneho používateľa
  // Alebo ak máme novšie dáta v userProfileCache (pre cudzích používateľov)
  useEffect(() => {
    if (!user) return;
    if (recentSearches.length === 0) return;

    setRecentSearches((prev) => {
      let hasChanges = false;
      const newSearches = prev.map((result) => {
        let resultChanged = false;

        // Aktualizácia users
        const newUsers = result.users?.map((u) => {
          // 1. Kontrola či je to aktuálny používateľ
          if (u.id === user.id) {
            const newName = getProfileDisplayName(user);

            if (u.display_name !== newName || u.slug !== user.slug) {
              hasChanges = true;
              resultChanged = true;
              return { ...u, display_name: newName, slug: user.slug };
            }
          } 
          // 2. Kontrola či máme novšie dáta v cache (pre cudzích používateľov)
          else {
            const cachedUser = getUserProfileFromCache(u.id);
            if (cachedUser) {
              const newName = getProfileDisplayName(cachedUser);
              
              if (u.display_name !== newName || u.slug !== cachedUser.slug) {
                hasChanges = true;
                resultChanged = true;
                return { ...u, display_name: newName, slug: cachedUser.slug };
              }
            }
          }
          return u;
        });

        // Aktualizácia skills (ak obsahujú user_display_name)
        const newSkills = result.skills?.map((s) => {
          // 1. Kontrola či je to aktuálny používateľ
          if (s.user_id === user.id) {
            const newName = getProfileDisplayName(user);

            const currentName = s.user_display_name;
            if (currentName && currentName !== newName) {
              hasChanges = true;
              resultChanged = true;
              return { ...s, user_display_name: newName };
            }
          }
          // 2. Kontrola či máme novšie dáta v cache
          else if (s.user_id) {
             const cachedUser = getUserProfileFromCache(s.user_id);
             if (cachedUser) {
               const newName = getProfileDisplayName(cachedUser);
               
               const currentName = s.user_display_name;
               if (currentName && currentName !== newName) {
                 hasChanges = true;
                 resultChanged = true;
                 return { ...s, user_display_name: newName };
               }
             }
          }
          return s;
        });

        if (resultChanged) {
          return {
            ...result,
            users: newUsers || result.users,
            skills: newSkills || result.skills,
          };
        }
        return result;
      });

      if (hasChanges) {
        // Zapísať len ak históriu medzitým nezmazala iná karta ani strata prihlásenia (nálezy 461 a 463).
        writeRecentSearchesIfPresent(user.id, newSearches, loadedDeletionsRef.current);
        return newSearches;
      }
      return prev;
    });
  }, [user, recentSearches]);

  /**
   * Zobrazí položku histórie: overí ponuky cez API (localStorage môže mať zastarané dáta), zapíše výsledok a na pozadí
   * obnoví mená používateľov. Klik zruší predchádzajúce hľadanie aj klik; zrušený klik už nič nezapíše.
   */
  const handleRecentResultClick = useCallback((result: SearchResults) => {
    // Rovnako ako nové hľadanie: klik zruší predchádzajúce hľadanie aj klik cez zdieľaný controller a sám sa zruší,
    // keď ho nahradí novší klik, nové hľadanie, vymazanie alebo odmontovanie. Zrušený klik už nič nezapíše.
    searchAbortControllerRef.current?.abort();
    const controller = new AbortController();
    searchAbortControllerRef.current = controller;
    clickControllerRef.current = controller;
    const { signal } = controller;

    void (async () => {
      setIsSearching(true);
      setError(null);

      // Vytvoriť kópiu výsledkov pre aktualizáciu
      const updatedResult: SearchResults = { ...result };

      // Overiť ponuky cez API (localStorage môže mať zastarané dáta)
      // Pre cudzie profily endpoint vracia len is_hidden=false, takže to vieme použiť ako "truth source".
      const skills = Array.isArray(updatedResult.skills) ? updatedResult.skills : [];
      // Údaje z localStorage môžu byť poškodené, preto sa `id` a `user_id` overujú aj za behu.
      const candidates = skills.filter(
        (s): s is SearchSkill & { user_id: number } => typeof s?.id === 'number' && typeof s?.user_id === 'number',
      );

      const ownerIds = Array.from(new Set<number>(candidates.map((s) => s.user_id)));
      const allowedSkillIds = new Set<number>();

      await Promise.all(
        ownerIds.map(async (ownerId) => {
          try {
            const resp = await api.get(endpoints.dashboard.userSkills(ownerId), { signal });
            const list = Array.isArray(resp.data) ? resp.data : [];
            for (const item of list) {
              if (item && typeof item.id === 'number') {
                allowedSkillIds.add(item.id);
              }
            }
          } catch {
            // Ak sa nedá overiť, tak nič nepridáme => karty toho používateľa sa nezobrazia
          }
        }),
      );

      // Zrušený klik (novší klik, nové hľadanie, vymazanie alebo odmontovanie) nič nezapíše.
      if (signal.aborted) return;

      updatedResult.skills = candidates.filter((s) => allowedSkillIds.has(s.id));

    // Aktualizovať používateľov v results podľa aktuálneho usera alebo cache
    if (updatedResult.users && updatedResult.users.length > 0) {
      updatedResult.users = updatedResult.users.map(u => {
        // 1. Ak je to aktuálny používateľ, použi jeho aktuálne dáta
        if (user && u.id === user.id) {
          const newName = getProfileDisplayName(user);
          
          if (u.display_name !== newName || u.slug !== user.slug) {
            return { ...u, display_name: newName, slug: user.slug };
          }
        } 
        // 2. Ak je to iný používateľ, skús pozrieť do cache
        else {
          const cachedUser = getUserProfileFromCache(u.id);
          if (cachedUser) {
            const newName = getProfileDisplayName(cachedUser);
            
            if (u.display_name !== newName || u.slug !== cachedUser.slug) {
              return { ...u, display_name: newName, slug: cachedUser.slug };
            }
          }
        }
        return u;
      });
    }

    setResults(updatedResult);
    setHasSearched(true);
    setIsFromRecentSearch(true);
    setError(null);
    setIsSearching(false);

    // Spustiť asynchrónnu aktualizáciu dát na pozadí pre istotu
    if (updatedResult.users && updatedResult.users.length > 0) {
      updatedResult.users.forEach(async (u) => {
        // Preskočiť ak to som ja (už aktualizované vyššie)
        if (user && u.id === user.id) return;
        
        try {
          const response = await api.get(endpoints.dashboard.userProfile(u.id), { signal });
          // Obnova patrí ku kliku, ktorý ju spustil: po jeho zrušení nezapíše ani výsledky, ani históriu.
          if (signal.aborted) return;
          const freshUser = response.data;
          
          // Ak sme dostali čerstvé dáta, aktualizujeme UI ak sa niečo zmenilo
          if (freshUser) {
             const freshName = getProfileDisplayName(freshUser);
             
             // Ak sa líši meno alebo slug, aktualizuj results state
             if (freshUser.slug !== u.slug || freshName !== u.display_name) {
               setResults((currentResults) => {
                 if (!currentResults) return null;
                 const newUsers = currentResults.users.map(currU => {
                   if (currU.id === freshUser.id) {
                     return { ...currU, display_name: freshName, slug: freshUser.slug };
                   }
                   return currU;
                 });
                 return { ...currentResults, users: newUsers };
               });

               // A tiež aktualizuj v histórii localStorage
               setRecentSearches((prev) => {
                 const newSearches = prev.map(search => {
                   const searchUsers = search.users.map(searchU => {
                     if (searchU.id === freshUser.id) {
                       return { ...searchU, display_name: freshName, slug: freshUser.slug };
                     }
                     return searchU;
                   });
                   return { ...search, users: searchUsers };
                 });
                 // Zapísať len ak históriu medzitým nezmazala iná karta ani strata prihlásenia (nálezy 461 a 463).
                 writeRecentSearchesIfPresent(user.id, newSearches, loadedDeletionsRef.current);
                 return newSearches;
               });
             }
          }
        } catch {
          // Ticho ignorovať chyby pri refreshovaní dát na pozadí
        }
      });
    }
    })();
  }, [user, setResults, setHasSearched, setIsFromRecentSearch, setError, setIsSearching, setRecentSearches, searchAbortControllerRef]);

  return {
    recentSearches,
    handleRecentResultClick,
  };
}
