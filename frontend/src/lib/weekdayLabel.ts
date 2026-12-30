/** Deň v januári 2024 pre každý deň otváracích hodín (1. 1. 2024 bol pondelok); z dátumu `Intl` vie názov dňa. */
const DAY_OF_MONTH = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
} as const;

export type WeekdayKey = keyof typeof DAY_OF_MONTH;

/**
 * Názov dňa v jazyku aplikácie s veľkým začiatočným písmenom: skratka („Po“, „Mon“, „Mo“) alebo celý („Pondelok“).
 * Bodku na konci skratky (poľština) odstraňuje, rovnako ako graf návštevnosti profilu.
 */
export function weekdayLabel(day: WeekdayKey, locale = 'sk', width: 'short' | 'long' = 'short'): string {
  // Poludnie drží správny deň v každom časovom pásme.
  const date = new Date(2024, 0, DAY_OF_MONTH[day], 12);
  const label = new Intl.DateTimeFormat(locale, { weekday: width }).format(date).replace(/\.$/, '');
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}
