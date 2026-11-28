'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import type { PortfolioRelatedOffer } from './portfolioTypes';
import { offerTitleLabel } from '../shared/offerCatalogLabels';

type PortfolioRelatedOfferCardProps = {
  offer?: PortfolioRelatedOffer | null;
};

export function PortfolioRelatedOfferCard({ offer }: PortfolioRelatedOfferCardProps) {
  const { t } = useLanguage();

  if (!offer) return null;

  // Názov súvisiacej ponuky v jazyku rozhrania: preložená podkategória, a ak chýba, preložená kategória (nález 384).
  const label = offerTitleLabel(t, offer.category, offer.subcategory);
  if (!label) return null;

  return (
    <section className="space-y-3" aria-label={t('portfolio.relatedOffer')}>
      <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
        {t('portfolio.relatedOffer')}
      </h2>
      <div className="rounded-2xl border border-gray-200 bg-white/75 p-4 shadow-sm dark:border-gray-800 dark:bg-[#0f0f10]">
        <p className="text-sm font-semibold text-gray-950 dark:text-white">
          {label}
        </p>
      </div>
    </section>
  );
}
