'use client';

/**
 * Ako sa otvorí profil človeka zo zoznamu lajkujúcich (nález 262, rozhodnutie R86 iii).
 *
 * V dashboarde to robí okenná udalosť `goToUserProfile`, ktorú počúva dashboard, a dialóg ju pošle sám. Stránka
 * výsledkov `/search` má samostatné rozloženie bez tohto počúvadla (počúva ho len počas otvorených upozornení), takže
 * klik na človeka by tam nič neurobil. Preto ju `SearchLayout` obalí poskytovateľom s vlastným otvorením profilu
 * (rovnaké ako pri výsledkoch vyhľadávania: označenie pôvodu a zapamätaná poloha výsledkov).
 *
 * `undefined` znamená „bez poskytovateľa“, teda predvolené správanie dialógu (okenná udalosť).
 */

import { createContext, useContext } from 'react';

/** Otvorí profil podľa identifikátora (slug, inak číselné ID), ako ho posiela `FeedLikersDialog`. */
export type OpenLikerProfile = (identifier: string) => void;

const LikersProfileOpenerContext = createContext<OpenLikerProfile | undefined>(undefined);

export const LikersProfileOpenerProvider = LikersProfileOpenerContext.Provider;

/** Funkcia na otvorenie profilu z okolia, alebo `undefined`, keď okolie nič nenastavilo. */
export function useLikersProfileOpener(): OpenLikerProfile | undefined {
  return useContext(LikersProfileOpenerContext);
}
