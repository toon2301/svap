import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { getSkillActionErrorMessage } from './skillActionError';

/**
 * Chyby akcií s ponukami (otvorenie karty, zmazanie karty a fotky) sa ukážu v jazyku rozhrania podľa kódu zo servera
 * (nález 385, 3. oblasť); bez kódu alebo bez prekladu ostáva text zo servera ako doteraz.
 */

const PREKLADY: Record<string, string> = {
  skill_not_found: 'Skill not found',
  skill_image_not_found: 'Image not found',
  image_too_large: 'The image is too large. The maximum size is {max_mb} MB.',
};

const chyba = (data: unknown) => ({ response: { status: 404, data } });

describe('getSkillActionErrorMessage s kódom chyby', () => {
  afterEach(() => setApiErrorTranslator(null));

  it('ukáže preklad podľa kódu v jazyku rozhrania', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    expect(
      getSkillActionErrorMessage(chyba({ error: 'Zručnosť nebola nájdená', error_code: 'skill_not_found' }), 'zaloha'),
    ).toBe('Skill not found');
  });

  it('dosadí do prekladu hodnoty z parametrov', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    expect(
      getSkillActionErrorMessage(
        chyba({ error: 'Slovensky', error_code: 'image_too_large', error_params: { max_mb: 5 } }),
        'zaloha',
      ),
    ).toBe('The image is too large. The maximum size is 5 MB.');
  });

  it('bez prekladača (slovenčina) ukáže text zo servera', () => {
    expect(
      getSkillActionErrorMessage(chyba({ error: 'Zručnosť nebola nájdená', error_code: 'skill_not_found' }), 'zaloha'),
    ).toBe('Zručnosť nebola nájdená');
  });

  it('kód bez prekladu v katalógu ukáže text zo servera', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    expect(getSkillActionErrorMessage(chyba({ error: 'Text servera', error_code: 'neznamy_kod' }), 'zaloha')).toBe(
      'Text servera',
    );
  });

  it('preklad s chýbajúcou hodnotou parametra sa nepoužije, ostane text zo servera', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    expect(
      getSkillActionErrorMessage(chyba({ error: 'Text servera', error_code: 'image_too_large' }), 'zaloha'),
    ).toBe('Text servera');
  });

  it('odpoveď bez kódu ukáže text zo servera ako doteraz', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    expect(getSkillActionErrorMessage(chyba({ error: 'Text servera' }), 'zaloha')).toBe('Text servera');
  });

  it('kód bez textu `error` sa nepreloží: čaká sa text, potom `detail`, potom záložný text', () => {
    setApiErrorTranslator((kod) => PREKLADY[kod]);
    expect(getSkillActionErrorMessage(chyba({ error_code: 'skill_not_found', detail: 'Podrobnosť' }), 'zaloha')).toBe(
      'Podrobnosť',
    );
    expect(getSkillActionErrorMessage(chyba({ error_code: 'skill_not_found' }), 'zaloha')).toBe('zaloha');
  });

  it.each([
    ['chyba bez odpovede servera', new Error('Network Error')],
    ['odpoveď bez tela', { response: {} }],
    ['prázdny text', chyba({ error: '   ', detail: '' })],
    ['null', null],
  ])('záložný text pri: %s', (_nazov, error) => {
    expect(getSkillActionErrorMessage(error, 'zaloha')).toBe('zaloha');
  });
});
