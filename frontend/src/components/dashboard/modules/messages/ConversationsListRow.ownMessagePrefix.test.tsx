import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ConversationsListRow } from './ConversationsListRow';
import type { ConversationListItem } from './types';
import sk from '../../../../../messages/sk.json';
import cs from '../../../../../messages/cs.json';
import pl from '../../../../../messages/pl.json';
import en from '../../../../../messages/en.json';
import de from '../../../../../messages/de.json';
import hu from '../../../../../messages/hu.json';

/**
 * Nález 387 (ručný test majiteľa po K66): označenie „Ty:“ pred náhľadom vlastnej správy v zozname konverzácií bolo napísané
 * napevno po slovensky, takže v angličtine ostalo „Ty:“ namiesto „You:“ a v nemčine namiesto „Du:“.
 *
 * Test vykreslí skutočný riadok zoznamu so skutočnými katalógmi `messages/*.json` všetkých šiestich jazykov, takže zlyhá, keď sa
 * text vráti do kódu napevno, keď kľúč v niektorom katalógu chýba alebo keď sa zmení jeho názov.
 */

type Slovnik = Record<string, unknown>;

/** Jazyk, jeho katalóg a predpona, ktorú má mať náhľad vlastnej správy. */
const JAZYKY: ReadonlyArray<readonly [string, Slovnik, string]> = [
  ['sk', sk, 'Ty:'],
  ['cs', cs, 'Ty:'],
  ['pl', pl, 'Ty:'],
  ['en', en, 'You:'],
  ['de', de, 'Du:'],
  ['hu', hu, 'Te:'],
];

const MOJE_ID = 5;
const INE_ID = 22;

/** Preklad ako v aplikácii: hodnota z katalógu podľa bodkovej cesty, inak záložný text z kódu. */
function vytvorPreklad(slovnik: Slovnik): (kluc: string, zaloha: string) => string {
  return (kluc, zaloha) => {
    const hodnota = kluc
      .split('.')
      .reduce<unknown>((aktualna, cast) => (aktualna && typeof aktualna === 'object' ? (aktualna as Slovnik)[cast] : undefined), slovnik);
    return typeof hodnota === 'string' ? hodnota : zaloha;
  };
}

/** Konverzácia, ktorej posledná správa je od používateľa s `odosielatelId`. */
function konverzacia(odosielatelId: number, doplnok: Partial<ConversationListItem> = {}): ConversationListItem {
  return {
    id: 7,
    other_user: { id: INE_ID, display_name: 'Anna' },
    last_message_preview: 'Ahoj',
    last_message_at: '2026-11-30T08:00:00Z',
    last_message_sender_id: odosielatelId,
    last_read_at: null,
    has_unread: false,
    updated_at: '2026-11-30T08:00:00Z',
    ...doplnok,
  };
}

function vykresli(polozka: ConversationListItem, t: (kluc: string, zaloha: string) => string) {
  return render(
    <ConversationsListRow
      conversation={polozka}
      currentUserId={MOJE_ID}
      selectedConversationId={null}
      isCompact={false}
      isRail={false}
      showHoverAction={false}
      onOpenConversation={jest.fn()}
      onOpenActions={jest.fn()}
      t={t}
    />,
  );
}

describe('predpona vlastnej správy v zozname konverzácií', () => {
  it.each(JAZYKY)('náhľad vlastnej správy má v jazyku %s predponu z katalógu', (_jazyk, slovnik, predpona) => {
    vykresli(konverzacia(MOJE_ID), vytvorPreklad(slovnik));

    expect(screen.getByText(`${predpona} Ahoj`)).toBeInTheDocument();
  });

  it('kľúč messages.ownMessagePrefix je vo všetkých šiestich katalógoch neprázdny text', () => {
    for (const [, slovnik] of JAZYKY) {
      const text = (slovnik.messages as Slovnik).ownMessagePrefix;
      expect(typeof text).toBe('string');
      expect((text as string).trim()).not.toBe('');
    }
  });

  it('náhľad cudzej správy ostáva bez predpony', () => {
    vykresli(konverzacia(INE_ID), vytvorPreklad(en));

    expect(screen.getByText('Ahoj')).toBeInTheDocument();
    expect(screen.queryByText(/You:|Ty:/)).not.toBeInTheDocument();
  });

  it('vlastná vymazaná správa ukáže text o vymazaní, nie predponu', () => {
    vykresli(konverzacia(MOJE_ID, { last_message_is_deleted: true }), vytvorPreklad(en));

    expect(screen.getByText('You deleted a message')).toBeInTheDocument();
    expect(screen.queryByText(/You:/)).not.toBeInTheDocument();
  });

  it('predpona sa pridá aj k textu bez náhľadu, napríklad k obrázku', () => {
    vykresli(konverzacia(MOJE_ID, { last_message_preview: null, last_message_has_image: true }), vytvorPreklad(de));

    expect(screen.getByText(`Du: ${de.messages.imageOnlyPreview}`)).toBeInTheDocument();
  });

  it('ak katalóg kľúč nemá, použije sa slovenský záložný text z kódu', () => {
    vykresli(konverzacia(MOJE_ID), (_kluc, zaloha) => zaloha);

    expect(screen.getByText('Ty: Ahoj')).toBeInTheDocument();
  });
});
