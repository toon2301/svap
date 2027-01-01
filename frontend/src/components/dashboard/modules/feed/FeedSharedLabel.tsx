'use client';

/**
 * Riadok s ikonou výmeny nad zdieľaným príspevkom: „{meno} zdieľa … ďalej" alebo „Znovu zdieľané". Rovnaký na karte
 * (`FeedPostCard`) aj na mobilnej obrazovke príspevku (`FeedPostMobileDetailContent`, R170, nález 504).
 */

import ExchangeIcon from './FeedExchangeIcon';

export default function FeedSharedLabel({
  text,
  className,
}: {
  text: string;
  /** Odsadenie podľa miesta (karta, obrazovka). */
  className: string;
}) {
  return (
    <div
      data-testid="feed-shared-label"
      className={`flex items-center gap-2 text-xs font-medium text-purple-700 dark:text-purple-200 ${className}`}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-200/80 text-purple-700 dark:bg-purple-900/60 dark:text-purple-200">
        <ExchangeIcon />
      </span>
      <span className="truncate">{text}</span>
    </div>
  );
}
