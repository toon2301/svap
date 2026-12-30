'use client';

import React from 'react';

type ConversationsListVariant = 'default' | 'sidebar' | 'rail';

const DEFAULT_ROWS = 6;

export function ConversationsListSkeleton({
  variant = 'default',
  rows = DEFAULT_ROWS,
  className = '',
}: {
  variant?: ConversationsListVariant;
  rows?: number;
  className?: string;
}) {
  const isSidebar = variant === 'sidebar';
  const isRail = variant === 'rail';
  const isCompact = isSidebar || isRail;
  const containerClassName =
    className || (isCompact ? 'space-y-2' : 'max-w-4xl mx-auto space-y-2');

  const block = 'animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-700/70';

  return (
    <div
      className={containerClassName}
      data-testid="conversations-list-skeleton"
      aria-hidden="true"
    >
      {/* Zástupky záložiek, tlačidla skupiny a vyhľadávania v rozmeroch hlavičky z `ConversationsList`, aby
          riadky po načítaní neposkočili (nález 284). Bočný panel (`rail`) tlačidlo nemá, je v jeho hlavičke. */}
      <div
        className={isCompact ? 'mb-3 px-3' : 'mx-3 mt-4 mb-3 lg:mx-0 lg:mt-0 lg:px-3'}
        data-testid="conversation-skeleton-tabs"
      >
        <div className={`h-11 ${block}`} />
      </div>
      {!isRail ? (
        <div
          className={
            isCompact
              ? 'mb-3 flex justify-end px-3'
              : 'mx-3 mt-4 mb-1 lg:mx-0 lg:mt-0 lg:mb-3 lg:flex lg:justify-end lg:px-3'
          }
          data-testid="conversation-skeleton-group-button"
        >
          <div className={`${block} ${isCompact ? 'h-[34px] w-24' : 'h-[42px] w-full lg:h-[34px] lg:w-24'}`} />
        </div>
      ) : null}
      <div
        className={isCompact ? '' : 'mx-3 pt-1 pb-2 lg:mx-0 lg:pt-0 lg:pb-0'}
        data-testid="conversation-skeleton-search"
      >
        <div className={`h-[42px] ${block}`} />
      </div>

      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          data-testid="conversation-skeleton-row"
          className={`relative flex items-center gap-3 overflow-hidden ${
            isRail
              ? 'rounded-2xl px-3 py-2.5'
              : `${isCompact ? 'px-3 py-2.5' : 'px-4 py-3.5'}`
          }`}
        >
          <div
            className={`animate-pulse rounded-full bg-gray-200 dark:bg-gray-700/70 ${
              isCompact ? 'h-9 w-9' : 'h-11 w-11'
            }`}
          />

          <div className={`min-w-0 flex-1 ${isRail ? 'pr-7' : ''}`}>
            <div className="flex items-center gap-2">
              <div
                className={`animate-pulse rounded bg-gray-200 dark:bg-gray-700/70 ${
                  isCompact ? 'h-3 w-28' : 'h-4 w-36'
                }`}
              />
              <div
                className={`animate-pulse rounded-full bg-gray-200 dark:bg-gray-700/70 ${
                  isCompact ? 'h-4 w-10' : 'h-5 w-12'
                }`}
              />
            </div>
            <div
              className={`mt-2 animate-pulse rounded bg-gray-200 dark:bg-gray-700/70 ${
                isCompact ? 'h-3 w-4/5' : 'h-3.5 w-3/4'
              }`}
            />
          </div>

          {isRail ? (
            <div className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 rounded-sm bg-gray-200 dark:bg-gray-700/70 animate-pulse" />
          ) : null}
        </div>
      ))}
    </div>
  );
}
