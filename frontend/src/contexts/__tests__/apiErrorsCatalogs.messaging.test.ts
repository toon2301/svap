import cs from '../../../messages/cs.json';
import de from '../../../messages/de.json';
import en from '../../../messages/en.json';
import hu from '../../../messages/hu.json';
import pl from '../../../messages/pl.json';
import sk from '../../../messages/sk.json';

/**
 * Kódy chýb správ (časť 5D nálezu 385) v katalógoch `apiErrors.<kód>` v šiestich jazykoch: štyri obmedzenia počtu
 * požiadaviek, akcie so skupinou, pripnutie zmazanej správy, konverzácia so sebou a zdieľanie ponuky alebo profilu.
 * Zhodu kódov a slovenských textov so serverom kontrolujú backendové testy (`test_api_error_codes_catalogs.py`); tu je
 * zoznam kódov oblasti, pravidlo o prekladoch a diakritika slovenských viet obmedzení.
 */

type Katalog = { apiErrors: Record<string, string> };

const KATALOGY: Record<string, Katalog> = { sk, cs, pl, en, de, hu };
const JAZYKY = Object.keys(KATALOGY);
const CUDZIE_JAZYKY = JAZYKY.filter((jazyk) => jazyk !== 'sk');

const KODY_OBMEDZENI = [
  'messaging_open_rate_limited',
  'messaging_send_rate_limited',
  'messaging_mark_read_rate_limited',
  'messaging_request_action_rate_limited',
] as const;

const KODY_SKUPIN = [
  'messaging_group_name_required',
  'messaging_group_limit_exceeded',
  'messaging_group_invite_self',
  'messaging_group_invitation_not_pending',
  'messaging_group_owner_required',
  'messaging_group_access_denied',
  'messaging_group_not_found',
  'messaging_group_invitation_not_found',
  'messaging_group_action_invalid',
] as const;

const KODY_OSTATNE = [
  'messaging_action_failed',
  'messaging_pin_deleted_message',
  'messaging_self_conversation',
  'messaging_shared_offer_unavailable',
  'messaging_shared_profile_unavailable',
] as const;

const KODY_OBLASTI_5D = [...KODY_OBMEDZENI, ...KODY_SKUPIN, ...KODY_OSTATNE];

describe('katalógy chybových kódov správ (časť 5D nálezu 385)', () => {
  it('oblasť má 18 kódov a katalóg má spolu aspoň 209 kľúčov', () => {
    expect(KODY_OBLASTI_5D).toHaveLength(18);
    expect(new Set(KODY_OBLASTI_5D).size).toBe(18);
    expect(Object.keys(sk.apiErrors).length).toBeGreaterThanOrEqual(209);
  });

  it.each(JAZYKY)('jazyk %s má preklad každého kódu oblasti ako neprázdny text', (jazyk) => {
    for (const kod of KODY_OBLASTI_5D) {
      const text = KATALOGY[jazyk].apiErrors[kod];
      expect({ kod, jeText: typeof text === 'string' && text.trim() !== '' }).toEqual({ kod, jeText: true });
    }
  });

  it.each(CUDZIE_JAZYKY)('jazyk %s: preklady oblasti sa líšia od slovenčiny', (jazyk) => {
    const rovnake = KODY_OBLASTI_5D.filter((kod) => KATALOGY[jazyk].apiErrors[kod] === sk.apiErrors[kod]);

    expect(rovnake).toEqual([]);
  });

  it.each(JAZYKY)('jazyk %s: text o počte účastníkov skupiny má zástupný znak {max} práve raz', (jazyk) => {
    const text = KATALOGY[jazyk].apiErrors.messaging_group_limit_exceeded;

    expect(text.split('{max}')).toHaveLength(2);
  });

  it.each(JAZYKY)('jazyk %s: iný kód oblasti zástupný znak nemá', (jazyk) => {
    const sZastupnymZnakom = KODY_OBLASTI_5D.filter((kod) => /\{\w+\}/.test(KATALOGY[jazyk].apiErrors[kod]));

    expect(sZastupnymZnakom).toEqual(['messaging_group_limit_exceeded']);
  });

  it('slovenské vety obmedzení majú diakritiku, začínajú „Príliš veľa“ a končia „Skúste to prosím znova neskôr.“', () => {
    for (const kod of KODY_OBMEDZENI) {
      const text = sk.apiErrors[kod];
      expect({ kod, zacina: text.startsWith('Príliš veľa ') }).toEqual({ kod, zacina: true });
      expect({ kod, koniec: text.endsWith('Skúste to prosím znova neskôr.') }).toEqual({ kod, koniec: true });
      expect({ kod, bezDiakritiky: /Prilis|vela|skuste|neskor/i.test(text) }).toEqual({ kod, bezDiakritiky: false });
    }
  });

  it('štyri vety obmedzení sa líšia, aby používateľ videl, ktorá akcia bola obmedzená', () => {
    for (const jazyk of JAZYKY) {
      const texty = KODY_OBMEDZENI.map((kod) => KATALOGY[jazyk].apiErrors[kod]);
      expect({ jazyk, rozne: new Set(texty).size }).toEqual({ jazyk, rozne: 4 });
    }
  });

  it('anglické znenia sú krátke vety bez názvov poľa a stavu', () => {
    expect(en.apiErrors.messaging_group_limit_exceeded).toBe('A group can have at most {max} participants.');
    expect(en.apiErrors.messaging_send_rate_limited).toBe('Too many messages sent. Please try again later.');
    expect(en.apiErrors.messaging_group_invitation_not_pending).toBe('The invitation is no longer pending.');
    expect(en.apiErrors.messaging_action_failed).toBe("Couldn't complete the action. Please try again.");
    expect(en.apiErrors.messaging_shared_offer_unavailable).toBe('The offer is no longer available.');
    expect(en.apiErrors.messaging_shared_profile_unavailable).toBe('The profile is no longer available.');
  });

  it('vety o nedostupnej ponuke a profile nespomínajú blokovanie', () => {
    for (const jazyk of JAZYKY) {
      for (const kod of ['messaging_shared_offer_unavailable', 'messaging_shared_profile_unavailable']) {
        const text = KATALOGY[jazyk].apiErrors[kod].toLowerCase();
        expect({ jazyk, kod, blokovanie: /blok|block|sperr|blokk|zablok/.test(text) }).toEqual({ jazyk, kod, blokovanie: false });
      }
    }
  });
});
