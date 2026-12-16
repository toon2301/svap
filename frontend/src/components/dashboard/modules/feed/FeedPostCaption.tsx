'use client';

/**
 * Text príspevku – dlhý sa zbalí na pár riadkov s prepínačom „Viac"/„Menej".
 *
 * Orezáva sa CSS-kom (`line-clamp-3`, tú istú utilitu appka používa napr.
 * v náhľade zdieľaného príspevku), nie skrátením reťazca: koľko sa zmestí,
 * závisí od šírky karty, veľkosti písma aj jazyka, takže počítať znaky by
 * v jednom jazyku orezalo priskoro a v druhom vôbec. Text v DOM ostáva celý,
 * takže vyhľadávanie v stránke aj čítačky obrazovky vidia všetko.
 *
 * Či text vôbec PRESAHUJE tri riadky, sa nedá odhadnúť – meria sa až na
 * vyrenderovanom uzle (`scrollHeight` > `clientHeight` pri zapnutom orezaní).
 * Meria sa preto len v ZBALENOM stave; v rozbalenom sú obe výšky zhodné,
 * takže by prepínač zmizol hneď po prvom kliknutí.
 *
 * Stav je lokálny pre túto inštanciu, takže karty vo feede sa neovplyvňujú.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

/**
 * Triedy orezania podľa počtu riadkov. Píšu sa DOSLOVA (nie cez interpoláciu):
 * Tailwind hľadá celé názvy tried v zdroji, takže `line-clamp-${n}` by sa do
 * buildu nemuselo dostať vôbec. Preto je to mapa hotových názvov, nie výpočet.
 */
const CLAMP_CLASSES: Record<number, string> = {
  3: 'line-clamp-3',
  5: 'line-clamp-5',
  10: 'line-clamp-[10]',
};

/** Karta vo feede – text ustúpi fotke a ostatným príspevkom v zozname. */
export const CARD_CAPTION_LINES = 3;
/**
 * Detail príspevku len s textom – je oveľa väčší než karta, takže tri riadky by pôsobili zbytočne: mobilný detail,
 * jednostĺpcové okno pod 1 024 px a text zdieľajúceho v dvojstĺpcovom okne len s textom (R77).
 */
export const DETAIL_CAPTION_LINES = 10;
/**
 * Detail príspevku s fotkou, ponukou, portfóliom alebo náhľadom zdieľaného obsahu: text je tu komentár k obsahu a desať
 * riadkov bolo veľa, preto päť a „Viac" od šiesteho riadku (R77). Platí pre mobilný detail a pre text voľného príspevku
 * s fotkou v dvojstĺpcovom okne; text zdieľajúceho nad kartou v okne má päť riadkov vlastnou konštantou
 * (`SPLIT_SHARED_CAPTION_LINES` vo `FeedPostSharedBlock.tsx`).
 */
export const DETAIL_MEDIA_CAPTION_LINES = 5;

/**
 * Zhluk PRÁZDNYCH riadkov (dva a viac) sa scvrkne na jedno zalomenie.
 *
 * Jeden prázdny riadok je bežné oddelenie odsekov a ostáva; až séria ďalších
 * robí v texte veľké diery, ktoré v okne zaberajú miesto komentárom.
 */
function collapseBlankRuns(text: string): string {
  return text.replace(/[ \t]*\n(?:[ \t]*\n){2,}[ \t]*/g, '\n');
}
/**
 * Sub-pixelová tolerancia. Zaokrúhľovanie výšky riadku vie vyrobiť rozdiel
 * pár desatín pixela aj pri texte, ktorý sa v skutočnosti celý zmestí.
 */
const OVERFLOW_TOLERANCE_PX = 1;

/**
 * Stropy rozbaleného textu. Píšu sa DOSLOVA z rovnakého dôvodu ako
 * `CLAMP_CLASSES` (Tailwind hľadá v zdroji celé názvy tried).
 *
 * - `compact` = jednostĺpcové okno detailu: text, akcie aj komentáre sú pod
 *   sebou, takže text si smie vziať štvrtinu obrazovky, no nikdy menej než
 *   14 rem. Zbalený text má 10 riadkov po 20 px (12,5 rem) a rozbalený rámik
 *   nesmie byť nižší než zbalený, inak by „Viac" ukázalo MENEJ riadkov než pred
 *   ním (nález 364; samotná štvrtina obrazovky je pod 800 px nižšia než 12,5 rem).
 * - `roomy` = dvojstĺpcové okno pri príspevku s fotkou: v ľavom stĺpci je s
 *   textom už len hlavička, fotka a riadok akcií, takže text má miesta viac.
 *   Strop je tam POISTKA, nie bežný stav – reálny caption (limit 500 znakov)
 *   sa pri šírke stĺpca zmestí do ~8 riadkov (~10 % výšky obrazovky), takže
 *   sa nadobudne len pri texte plnom vynútených zalomení. Práve on ale drží
 *   záruku, že ľavý stĺpec nikdy nescrolluje – viď FeedPostDetailSplitLayout.
 *   Hodnota sa NEMENÍ na `max(40vh, 14rem)`: `40vh` je nad 14 rem už od výšky
 *   obrazovky 560 px, takže by to nič nezmenilo.
 * - `viewer` = prehliadač fotky na mobile: text sedí NA fotke (na tmavom
 *   podklade), preto ho rozbalený smie zakryť najviac štyri desatiny obrazovky;
 *   dlhší sa posúva vnútri.
 */
export const BOUNDED_EXPANDED_MAX_HEIGHT = {
  compact: 'max-h-[max(25vh,14rem)]',
  roomy: 'max-h-[40vh]',
  viewer: 'max-h-[40vh]',
} as const;

export type CaptionExpansionBound = keyof typeof BOUNDED_EXPANDED_MAX_HEIGHT;

/**
 * Keďže sa v rámiku scrolluje, musí sa doň dať dostať aj Tabom – inak by časť
 * textu ostala pre ovládanie klávesnicou neprístupná (WCAG 2.1.1). Prsteň
 * fokusu je ten istý ako pri zozname komentárov, čo je jediná ďalšia takáto
 * oblasť v Nástenke.
 *
 * `subtle-scrollbar` je appkina utilita (tenký, zaoblený, so svetlým aj tmavým
 * variantom v globals.css) – tú istú má composer, zdieľací dialóg aj zoznam
 * komentárov, takže scrollbary vyzerajú všade rovnako.
 */
const BOUNDED_EXPANDED_CLASS =
  'subtle-scrollbar overflow-y-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60';

type FeedPostCaptionProps = {
  text: string;
  /** Kvôli testom a prípadnému druhému výskytu na tej istej obrazovke. */
  testId?: string;
  /**
   * Rozbalený text dostane vlastný ohraničený rámik a scrolluje sa v ňom.
   *
   * V okne detailu je text súčasťou PEVNÉHO bloku nad komentármi. Bez stropu
   * by dosť dlhý rozbalený text vytlačil riadok akcií aj komentáre mimo
   * orezanú plochu okna, kam sa nedá doscrollovať. Na karte vo feede strop
   * netreba – tam sa stránka jednoducho predĺži.
   */
  boundedExpansion?: boolean;
  /**
   * Ako vysoko smie rozbalený text siahnuť, keď je `boundedExpansion` zapnuté.
   * Predvolene `compact`; dvojstĺpcové okno s fotkou si pýta `roomy`.
   */
  expansionBound?: CaptionExpansionBound;
  /**
   * Koľko riadkov je vidno pred „Viac". Karta vo feede musí ustúpiť fotke a
   * ďalším príspevkom, okno detailu má miesta podstatne viac. `0` = bez
   * orezania: text sa ukáže celý a „Viac" sa neukáže (voľný príspevok len s textom v dvojstĺpcovom okne, R73).
   */
  maxLines?: number;
  /**
   * Scvrknúť zhluky prázdnych riadkov na jedno zalomenie.
   *
   * Veľké diery v texte tlačia na karte fotku a v okne akcie aj komentáre
   * nižšie – v oboch prípadoch bez toho, aby čokoľvek pridali. Prepínač ostáva
   * kvôli miestam, kde by sa text mal ukázať PRESNE tak, ako ho autor napísal
   * (napr. náhľad pri úprave).
   */
  collapseBlankLines?: boolean;
  /**
   * Ťuk na samotný TEXT (nie na prepínač „Viac").
   *
   * Mobilná obrazovka detailu sa tým otvára aj z textu príspevku. Prepínač
   * ostáva vyhradený rozbaleniu – preto handler visí na odseku, nie na obale.
   *
   * Text je naďalej TEXT, nie tlačidlo: čítačkám by sa ako ovládací prvok
   * čítal celý príspevok naraz. Tú istú obrazovku otvára aj ikona komentárov
   * v riadku akcií, ktorá tlačidlo JE – klávesnica ani asistenčné technológie
   * teda o nič neprídu.
   */
  onTextClick?: () => void;
  /**
   * Text na fotke (prehliadač fotky na mobile): biely text a po rozbalení tmavý podklad so zjemneným pozadím, aby sa
   * dal čítať na akejkoľvek fotke. Predvolene `default` (text na svetlom podklade karty a okna).
   */
  tone?: 'default' | 'onPhoto';
  /**
   * Obalí ODSEK, napríklad tlačidlom s prekliknutím na pôvodný príspevok (text pôvodného príspevku v reposte).
   * Prepínač „Viac"/„Menej" ostáva MIMO obalu: tlačidlo v tlačidle je neplatné HTML a ťuk na prepínač nemá
   * nič otvárať.
   */
  wrapText?: (paragraph: ReactElement) => ReactNode;
  /**
   * Rozbalený text nemá pevný strop, ale vyplní miesto, ktoré mu rodič (flex stĺpec) ponechá, a posúva sa v ňom.
   * Dvojstĺpcové okno to dáva textu nad kartou ponuky, portfólia alebo reposta s fotkou a pôvodnému textu v reposte:
   * karta sa nikdy neposúva a text ustúpi, keď sa karta nezmestí (najmenej päť riadkov a prepínač). Platí spolu s
   * `boundedExpansion`.
   */
  fillParent?: boolean;
};

export default function FeedPostCaption({
  text: rawText,
  testId = 'feed-post-caption',
  boundedExpansion = false,
  expansionBound = 'compact',
  maxLines = CARD_CAPTION_LINES,
  collapseBlankLines = false,
  onTextClick,
  tone = 'default',
  wrapText,
  fillParent = false,
}: FeedPostCaptionProps) {
  const text = collapseBlankLines ? collapseBlankRuns(rawText) : rawText;
  // `0` = bez orezania (voľný príspevok len s textom v dvojstĺpcovom okne, R73): nie je čo rozbaľovať ani prepínať.
  const clamped = maxLines !== 0;
  const clampClass = clamped
    ? (CLAMP_CLASSES[maxLines] ?? CLAMP_CLASSES[CARD_CAPTION_LINES])
    : '';
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  // Či rozbalený a ohraničený text (`scrollable`) ešte má pod aktuálnou pozíciou skrytý obsah – na rozdiel
  // od `overflows` (meria sa len v ZBALENOM stave voči orezaniu na riadky) sa počíta voči výške rámika
  // `expansionBound` a prepočítava sa aj pri posúvaní, nielen raz pri zmene textu (nález 431).
  const [reachedEnd, setReachedEnd] = useState(true);
  // Bez orezania sa prepínač neukáže, aj keby meranie hlásilo presah. Ak sa ten istý text prepne z orezaného na neorezaný
  // (napríklad pri zmene rozloženia okna), efekt nižšie zahodí stav „rozbalené", takže text nezostane v rámiku s „Menej";
  // po návrate k orezaniu je text zbalený a presah sa zmeria znova (efekt závisí od `clamped`).
  const showToggle = overflows && clamped;
  const textRef = useRef<HTMLParagraphElement | null>(null);

  const measure = useCallback(() => {
    const node = textRef.current;
    if (!node) return;
    setOverflows(node.scrollHeight - node.clientHeight > OVERFLOW_TOLERANCE_PX);
  }, []);

  /**
   * Vzdialenosť ku koncu posúvania: `<= tolerancia` aj vtedy, keď sa nedá
   * posúvať vôbec (obsah sa celý zmestí), aj vtedy, keď je scroll na konci.
   */
  const updateReachedEnd = useCallback(() => {
    const node = textRef.current;
    if (!node) return;
    const val = node.scrollHeight - node.scrollTop - node.clientHeight <= OVERFLOW_TOLERANCE_PX;
    setReachedEnd(val);
  }, []);

  /** Text, ku ktorému patrí aktuálne meranie aj stav rozbalenia. */
  const measuredTextRef = useRef(text);

  // Pred vykreslením: zmeria sa hneď po zmene textu aj po zbalení.
  useLayoutEffect(() => {
    if (measuredTextRef.current !== text) {
      measuredTextRef.current = text;
      // Iný text = iné meranie. Po úprave príspevku sa musí začať zbalene,
      // inak by nový text ostal „zamrznutý" v rozbalenom stave predošlého.
      // Meranie prebehne hneď v ďalšom behu, keď je orezanie zapnuté.
      if (expanded) {
        setExpanded(false);
        return;
      }
    }
    // Bez orezania nie je čo rozbaľovať: stav „rozbalené" z predošlého počtu riadkov sa zahodí, inak by sa po návrate
    // k orezaniu text vrátil rozbalený.
    if (!clamped && expanded) {
      setExpanded(false);
      return;
    }
    if (expanded) return;
    measure();
  }, [text, expanded, clamped, measure]);

  // Preteká/nepreteká sa mení so šírkou – prepínač musí zmiznúť aj pribudnúť.
  useEffect(() => {
    if (expanded || typeof window === 'undefined') return;
    window.addEventListener('resize', measure);

    // Karta vie zmeniť šírku aj bez zmeny okna (rozbalené komentáre, panely).
    // ResizeObserver nie je všade (ani v testovom prostredí), preto voliteľne.
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && textRef.current) {
      observer = new ResizeObserver(measure);
      observer.observe(textRef.current);
    }
    return () => {
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [expanded, measure]);

  // Scrollovateľný je len ROZBALENÝ text v ohraničenom rámiku; zbalený sa
  // orezáva CSS-kom a scrollovať sa v ňom nedá, takže by z neho tab stop bol
  // len prekážka navyše.
  const scrollable = expanded && boundedExpansion;

  // Pri prvom vykreslení rozbaleného ohraničeného textu (scrollTop je 0) zisti, či je vôbec čo posúvať –
  // inak by gradient (nález 431) chvíľu chýbal/blikol, kým ho neprepočíta prvý scroll.
  useLayoutEffect(() => {
    if (scrollable) updateReachedEnd();
  }, [scrollable, text, updateReachedEnd]);

  // Ohraničenie je `vh`-jednotka (`BOUNDED_EXPANDED_MAX_HEIGHT`), takže aj bez posunutia textu sa pomer
  // scrollHeight/clientHeight zmení zmenou výšky okna (otočenie mobilu, schovanie/zobrazenie adresového
  // riadku) – bez prepočtu by gradient po takej zmene ostal zamrznutý v starom stave (nález 431).
  useEffect(() => {
    if (!scrollable || typeof window === 'undefined') return;
    window.addEventListener('resize', updateReachedEnd);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && textRef.current) {
      observer = new ResizeObserver(updateReachedEnd);
      observer.observe(textRef.current);
    }
    return () => {
      window.removeEventListener('resize', updateReachedEnd);
      observer?.disconnect();
    };
  }, [scrollable, updateReachedEnd]);

  const sizeClass = expanded
    ? (boundedExpansion
        ? `${fillParent ? 'min-h-0 flex-1' : BOUNDED_EXPANDED_MAX_HEIGHT[expansionBound]} ${BOUNDED_EXPANDED_CLASS}`
        : '')
    : clampClass;

  const onPhoto = tone === 'onPhoto';
  // Koreň: flex stĺpec pri `fillParent` (po rozbalení s podlahou asi päť riadkov a prepínač) a tmavý obal textu na fotke.
  const rootClasses = [
    fillParent ? 'flex flex-col' : '',
    fillParent && expanded ? 'min-h-[8.6rem]' : '',
    onPhoto && expanded ? '-mx-2 rounded-xl bg-black/60 px-2 py-1.5 backdrop-blur-sm' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const paragraph = (
    <p
      ref={textRef}
      data-testid={testId}
      role={scrollable ? 'region' : undefined}
      aria-label={
        scrollable ? t('feed.captionRegion', 'Text príspevku') : undefined
      }
      tabIndex={scrollable ? 0 : undefined}
      onClick={onTextClick}
      onScroll={scrollable ? updateReachedEnd : undefined}
      className={`whitespace-pre-wrap break-words text-sm ${
        onPhoto ? 'text-white' : 'text-gray-800 dark:text-gray-100'
      } ${sizeClass} ${onTextClick ? 'cursor-pointer' : ''}`}
    >
      {text}
    </p>
  );
  // Na fotke, keď je text rozbalený a posúva sa vo vlastnom ráme (nález 431): jemný gradient dole v tom istom
  // tmavom tóne (nie čierny) naznačí PRED posunutím, že text pokračuje, a zmizne hneď, ako posúvanie dôjde na
  // koniec (`reachedEnd`). Vlastný `relative` obal je len okolo odseku, nie okolo celého koreňa (ten nesie aj
  // prepínač „Menej"), inak by gradient sedel pod prepínačom miesto pod textom.
  const caption =
    onPhoto && scrollable ? (
      <div className="relative">
        {paragraph}
        {!reachedEnd ? (
          <div
            aria-hidden="true"
            data-testid={`${testId}-fade`}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/60 to-transparent"
          />
        ) : null}
      </div>
    ) : (
      paragraph
    );

  return (
    // Na fotke dostane ROZBALENÝ text tmavý podklad (`-mx-2` a `px-2` vyrovnajú odsadenie, takže text ostane na
    // rovnakom mieste ako zbalený); zbalený sedí priamo na gradiente prehliadača.
    <div className={rootClasses || undefined}>
      {wrapText ? wrapText(caption) : caption}
      {showToggle ? (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          data-testid={`${testId}-toggle`}
          className={`mt-0.5 text-sm font-medium underline-offset-2 transition-colors hover:underline ${
            fillParent ? 'shrink-0 self-start ' : ''
          }${
            onPhoto
              ? 'text-white/80 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
              : 'text-gray-500 hover:text-purple-700 dark:text-gray-400 dark:hover:text-purple-300'
          }`}
        >
          {expanded
            ? t('feed.captionLess', 'Menej')
            : t('feed.captionMore', 'Viac')}
        </button>
      ) : null}
    </div>
  );
}
