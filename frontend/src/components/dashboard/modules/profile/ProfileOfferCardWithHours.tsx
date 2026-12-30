'use client';

import React, { useState } from 'react';
import ProfileOfferCard from './ProfileOfferCard';
import { ProfileOpeningHoursMobileModal } from './ProfileOpeningHoursMobileModal';
import type { OpeningHours } from '../skills/skillDescriptionModal/types';

/**
 * Karta ponuky, ktorá tlačidlo „Otváracie hodiny“ obsluhuje sama oknom v strede obrazovky (nález OW-14).
 *
 * Pre miesta bez vlastnej obsluhy (vyhľadávanie a výsledky Sledovaní na počítači); profil si hodiny rieši bublinou
 * pri tlačidle a mobilné vyhľadávanie má vlastnú kartu. Rovnako ako v profile sa bez jediného otvoreného dňa nič
 * neotvorí.
 */
export function ProfileOfferCardWithHours(props: React.ComponentProps<typeof ProfileOfferCard>) {
  const [hours, setHours] = useState<OpeningHours | null>(null);

  /** Ukáže hodiny ponuky, ak má aspoň jeden deň zapnutý. */
  const openHours = () => {
    const data = props.offer.opening_hours;
    if (data && Object.values(data).some((day) => Boolean(day?.enabled))) setHours(data);
  };

  return (
    <>
      <ProfileOfferCard {...props} onOpenHoursClick={props.onOpenHoursClick ?? openHours} />
      <ProfileOpeningHoursMobileModal hours={hours} onClose={() => setHours(null)} />
    </>
  );
}
