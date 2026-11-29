/**
 * Preklady názvov podkategórií (nález 176, krok 7): v jazykoch nemčine, poľštine, angličtine, maďarčine mali mnohé názvy podkategórií slovenský text („Chov psov“,
 * „Maloobchod“, „Horolezectvo“). Test berie uložené (slovenské) identifikátory z katalógu `skillsCategories`, tak ako ich nesie ponuka, žiadosť alebo
 * výsledok hľadania, a overuje, čo sa zobrazí v jazyku rozhrania. Očakávané texty sú zapísané výslovne (nie odvodené z katalógu), aby test zlyhal pri
 * zmene prekladu aj pri zmene uloženého názvu, ktorý sa nesmie meniť.
 */
import de from '../../../../../../messages/de.json';
import en from '../../../../../../messages/en.json';
import hu from '../../../../../../messages/hu.json';
import pl from '../../../../../../messages/pl.json';
import sk from '../../../../../../messages/sk.json';
import { skillsCategories } from '@/constants/skillsCategories';
import { slugifyLabel } from '../../profile/profileOffersTypes';
import { offerSubcategoryLabel } from '../offerCatalogLabels';

type Locale = 'sk' | 'de' | 'pl' | 'en' | 'hu';

const SLOVNIKY: Record<Locale, Record<string, unknown>> = {
  sk: sk as unknown as Record<string, unknown>,
  de: de as unknown as Record<string, unknown>,
  pl: pl as unknown as Record<string, unknown>,
  en: en as unknown as Record<string, unknown>,
  hu: hu as unknown as Record<string, unknown>,
};

/** Preklad podľa bodkovej cesty v súbore jazyka ako `t()` v `LanguageContext`; kľúč, ktorý neexistuje, vráti záložný text. */
function prekladac(locale: Locale) {
  return (key: string, fallback: string): string => {
    const hodnota = key
      .split('.')
      .reduce<unknown>(
        (uzol, cast) => (uzol && typeof uzol === 'object' ? (uzol as Record<string, unknown>)[cast] : undefined),
        SLOVNIKY[locale],
      );
    return typeof hodnota === 'string' ? hodnota : fallback;
  };
}

/** Jazyk, uložená kategória, uložený názov podkategórie a text, ktorý sa v tomto jazyku zobrazí. */
const VZORKY: ReadonlyArray<readonly ['de' | 'pl' | 'en' | 'hu', string, string, string]> = [
  ['de', 'Hudba a vystúpenia', 'Balet', 'Ballett'],
  ['de', 'Zvieratá a príroda', 'Chov psov', 'Hundezucht'],
  ['de', 'Marketing a obchod', 'Cenotvorba', 'Preisgestaltung'],
  ['de', 'Marketing a obchod', 'Maloobchod', 'Einzelhandel'],
  ['de', 'Cestovanie a zážitky', 'Horolezectvo', 'Bergsteigen'],
  ['de', 'Cestovanie a zážitky', 'Jazda na koni', 'Reiten'],
  ['de', 'Fotografia a videografia', '360° fotografia', '360°-Fotografie'],
  ['de', 'Fotografia a videografia', 'Black & white fotografia', 'Schwarz-Weiß-Fotografie'],
  ['de', 'Zábava a hry', 'Hry s tvorbou obsahu (sandbox a creative mode)', 'Spiele mit Content-Erstellung (Sandbox und Creative Mode)'],
  ['de', 'Marketing a obchod', 'A/B testovanie', 'A/B-Tests'],
  ['de', 'Finančné a právne poradenstvo', 'Mergers & acquisitions poradenstvo', 'Beratung zu Mergers & Acquisitions'],
  ['de', 'Cestovanie a zážitky', 'Cestovanie vlakom, autobusom, autom', 'Reisen mit Zug, Bus und Auto'],
  ['de', 'Marketing a obchod', 'Newslettery', 'Newsletter'],
  ['de', 'Doprava a logistika', 'Nakladanie a vykladanie tovaru', 'Be- und Entladen von Waren'],
  ['de', 'Marketing a obchod', 'Door-to-door predaj', 'Haustürverkauf'],
  ['de', 'Zábava a hry', 'Hranie hier pre charitu', 'Spielen für wohltätige Zwecke'],
  ['de', 'Eventy a organizácia podujatí', 'Svadby a hostiny', 'Hochzeiten und Festessen'],
  ['de', 'Hudba a vystúpenia', 'Booking interpretov', 'Künstler-Booking'],
  ['de', 'Technická podpora a servis', 'Podpora pre audio a video zariadenia', 'Support für Audio- und Videogeräte'],
  ['de', 'Psychológia a poradenstvo', 'Poradenstvo pre LGBTQ+ komunity', 'Beratung für LGBTQ+-Communities'],
  ['de', 'Psychológia a poradenstvo', 'Work-life balance a prevencia vyhorenia', 'Work-Life-Balance und Burnout-Prävention'],
  ['de', 'Cestovanie a zážitky', 'Kajakovanie', 'Kajakfahren'],
  ['de', 'Zdravotná starostlivosť a first aid', 'Hygiena a dezinfekcia pri zdravotnej starostlivosti', 'Hygiene und Desinfektion in der Gesundheitsversorgung'],
  ['de', 'Food a gastronómia', 'Tvorba menu', 'Menügestaltung'],
  ['de', 'Zvieratá a príroda', 'Odchyt a presun zvierat', 'Einfangen und Umsiedeln von Tieren'],
  ['de', 'Food a gastronómia', 'Zero waste varenie', 'Zero-Waste-Kochen'],
  ['de', 'Zábava a hry', 'RPG a D&D hry', 'RPG- und D&D-Spiele'],
  ['pl', 'Hudba a vystúpenia', 'Mix a mastering', 'Miksowanie i mastering'],
  ['pl', 'Marketing a obchod', 'Door-to-door predaj', 'Sprzedaż door-to-door'],
  ['pl', 'Marketing a obchod', 'Cross-selling a upselling', 'Cross-selling i upselling'],
  ['pl', 'Marketing a obchod', 'PR a public relations', 'PR i public relations'],
  ['pl', 'Marketing a obchod', 'On-page a off-page SEO', 'SEO on-page i off-page'],
  ['pl', 'Marketing a obchod', 'Webdizajn', 'Projektowanie stron internetowych'],
  ['pl', 'Marketing a obchod', 'UX/UI dizajn', 'Projektowanie UX/UI'],
  ['pl', 'Marketing a obchod', 'Brand voice a tone of voice', 'Brand voice i tone of voice'],
  ['pl', 'Zábava a hry', 'Real-time stratégie', 'Strategie czasu rzeczywistego'],
  ['pl', 'Cestovanie a zážitky', 'Turistika', 'Turystyka piesza'],
  ['pl', 'Cestovanie a zážitky', 'Horolezectvo', 'Alpinizm'],
  ['pl', 'Zvieratá a príroda', 'Ekoturistika', 'Ekoturystyka'],
  ['pl', 'Finančné a právne poradenstvo', 'Compliance a regulácie', 'Compliance i regulacje'],
  ['pl', 'Fotografia a videografia', '360° video a VR video', 'Wideo 360° i wideo VR'],
  ['pl', 'Ekológia a udržateľný život', 'Zero waste a minimalizmus', 'Zero waste i minimalizm'],
  ['pl', 'Fotografia a videografia', '360° fotografia', 'Fotografia 360°'],
  ['pl', 'Fotografia a videografia', 'HDR fotografia', 'Fotografia HDR'],
  ['pl', 'Marketing a obchod', 'CSR projekty', 'Projekty CSR'],
  ['pl', 'Osobný rozvoj a mentoring', 'Konflikt management', 'Zarządzanie konfliktami'],
  ['pl', 'Marketing a obchod', 'Videomarketing', 'Wideomarketing'],
  ['pl', 'Finančné a právne poradenstvo', 'Cash flow management', 'Zarządzanie przepływami pieniężnymi'],
  ['en', 'Marketing a obchod', 'Cross-selling a upselling', 'Cross-selling and upselling'],
  ['en', 'Marketing a obchod', 'On-page a off-page SEO', 'On-page and off-page SEO'],
  ['en', 'Marketing a obchod', 'Audio reklama a jingles', 'Audio advertising and jingles'],
  ['en', 'Marketing a obchod', 'Export a import', 'Export and import'],
  ['en', 'Marketing a obchod', 'Brand voice a tone of voice', 'Brand voice and tone of voice'],
  ['en', 'Marketing a obchod', 'Outdoor reklama', 'Outdoor advertising'],
  ['en', 'Marketing a obchod', 'Billboardy a citylighty', 'Billboards and citylights'],
  ['en', 'Marketing a obchod', 'CSR projekty', 'CSR projects'],
  ['hu', 'Marketing a obchod', 'PR a public relations', 'PR és public relations'],
  ['hu', 'Marketing a obchod', 'On-page a off-page SEO', 'On-page és off-page SEO'],
  ['hu', 'Marketing a obchod', 'Webdizajn', 'Webdesign'],
  ['hu', 'Marketing a obchod', 'UX/UI dizajn', 'UX/UI tervezés'],
  ['hu', 'Cestovanie a zážitky', 'Horolezectvo', 'Hegymászás'],
  ['hu', 'Marketing a obchod', 'Videomarketing', 'Videómarketing'],
];

describe('názvy podkategórií v jazyku rozhrania po preklade (nález 176)', () => {
  it.each(VZORKY)('v jazyku %s sa uložený názov z kategórie „%s“ „%s“ zobrazí ako „%s“', (locale, kategoria, nazov, zobrazeny) => {
    expect(offerSubcategoryLabel(prekladac(locale), kategoria, nazov)).toBe(zobrazeny);
  });

  it.each(VZORKY)('v jazyku %s je uložený názov „%s“ „%s“ naozaj v katalógu a zobrazený text sa od neho líši', (locale, kategoria, nazov, zobrazeny) => {
    expect(skillsCategories[kategoria]).toContain(nazov);
    expect(zobrazeny).not.toBe(nazov);
  });

  it('slovenčina zobrazuje uložené názvy vzoriek bez zmeny', () => {
    for (const [, kategoria, nazov] of VZORKY) {
      expect(offerSubcategoryLabel(prekladac('sk'), kategoria, nazov)).toBe(nazov);
    }
  });

  it('názov, ktorý je v dvoch kategóriách, sa preloží v oboch rovnako („Ekoturistika“)', () => {
    const kategorie = Object.keys(skillsCategories).filter((kategoria) => skillsCategories[kategoria].includes('Ekoturistika'));

    expect(kategorie).toEqual(['Zvieratá a príroda', 'Cestovanie a zážitky']);
    for (const kategoria of kategorie) {
      expect(offerSubcategoryLabel(prekladac('de'), kategoria, 'Ekoturistika')).toBe('Ökotourismus');
      expect(offerSubcategoryLabel(prekladac('pl'), kategoria, 'Ekoturistika')).toBe('Ekoturystyka');
    }
  });

  it('v poľštine sa „Dane a daňové poradenstvo“ zobrazí po poľsky, nie s českým alebo slovenským textom', () => {
    const kategoria = 'Finančné a právne poradenstvo';
    const ulozeny = skillsCategories[kategoria].find((nazov) => slugifyLabel(nazov) === 'dane-a-danove-poradenstvo');

    expect(ulozeny).toBeDefined();
    expect(offerSubcategoryLabel(prekladac('pl'), kategoria, ulozeny)).toBe('Podatki i doradztwo podatkowe');
  });
});
