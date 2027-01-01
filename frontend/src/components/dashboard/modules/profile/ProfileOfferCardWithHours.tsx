'use client';

import React, { useState } from 'react';
import ProfileOfferCard from './ProfileOfferCard';
import { ProfileOpeningHoursMobileModal } from './ProfileOpeningHoursMobileModal';
import { activeOpeningHours } from './activeOpeningHours';
import type { OpeningHours } from '../skills/skillDescriptionModal/types';

/**
 * Karta ponuky, ktorá tlačidlo „Otváracie hodiny“ obsluhuje sama oknom v strede obrazovky (nález OW-14).
 *
 * Pre miesta bez vlastnej obsluhy (vyhľadávanie a výsledky Sledovaní na počítači); profil si hodiny rieši bublinou
 * pri tlačidle a mobilné vyhľadávanie má vlastnú kartu. Bez jediného zapnutého dňa karta tlačidlo neukáže (nález 506).
 */
export function ProfileOfferCardWithHours(props: React.ComponentProps<typeof ProfileOfferCard>) {
  const [hours, setHours] = useState<OpeningHours | null>(null);

  /** Ukáže hodiny ponuky, ak má aspoň jeden deň zapnutý. */
  const openHours = () => setHours(activeOpeningHours(props.offer.opening_hours));

  return (
    <>
      <ProfileOfferCard {...props} onOpenHoursClick={props.onOpenHoursClick ?? openHours} />
      <ProfileOpeningHoursMobileModal hours={hours} onClose={() => setHours(null)} />
    </>
  );
}
