/**
 * Kontaktná stránka: chyby servera v jazyku rozhrania (nález 385, časť 5G, K80, R112). Stránka sa vykreslí so skutočným
 * `LanguageProvider` a skutočnými katalógmi, server odpovie tak, ako odpovedá kontaktný formulár (tvary kontroluje
 * `backend/tests/test_api_error_codes_contact.py`). Slovenčina ostáva pri texte zo servera, ostatné jazyky ukážu preklad
 * podľa kódu a odpoveď 429 a chyba bez textu ukážu vety rozhrania.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ContactPage from '../ContactPage';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { api } from '@/lib/api';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { GEO_DETECTION_CACHE_KEY } from '@/shared/offerCountryPreference';

jest.unmock('@/contexts/LanguageContext');

jest.mock('framer-motion', () => jest.requireActual('framer-motion'));

jest.mock('@/lib/api', () => ({ api: { post: jest.fn() } }));

const mockExecuteRecaptcha = jest.fn();
jest.mock('react-google-recaptcha-v3', () => ({
  useGoogleReCaptcha: () => ({ executeRecaptcha: mockExecuteRecaptcha }),
}));

jest.mock('@/components/ParticlesBackground', () => ({ __esModule: true, default: () => null }));

const mockApiPost = api.post as jest.MockedFunction<typeof api.post>;

const axiosChyba = (stav: number, data: unknown) => ({
  isAxiosError: true,
  message: `Request failed with status code ${stav}`,
  response: { status: stav, data },
});

const NEPLATNY_EMAIL = { email: ['Zadajte platnú emailovú adresu'], error_codes: { email: ['email_invalid'] } };
const PRAZDNA_SPRAVA = { message: ['Správa je povinná.'], error_codes: { message: ['contact_message_required'] } };
const DLHA_SPRAVA = { message: ['Správa môže mať maximálne 2000 znakov.'], error_codes: { message: ['contact_message_too_long'] } };
const CHYBA_ODOSLANIA = { error: 'Chyba pri odosielaní správy. Skúste to neskôr.', error_code: 'contact_send_failed' };

type Jazyk = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

// Očakávané texty sú zadané pevne, nie z katalógov, ktoré sa testujú (čakajú na kontrolu rodenými hovorcami, nález 176).
const TEXTY: Record<
  Jazyk,
  {
    odoslat: string;
    email: string;
    sprava: string;
    emailInvalid: string;
    spravaPovinna: string;
    spravaDlha: string;
    odoslanie: string;
    pokusy: string;
    vseobecna: string;
  }
> = {
  sk: {
    odoslat: 'Odoslať',
    email: 'Váš email',
    sprava: 'Správa',
    emailInvalid: 'Zadajte platnú emailovú adresu',
    spravaPovinna: 'Správa je povinná.',
    spravaDlha: 'Správa môže mať maximálne 2000 znakov.',
    odoslanie: 'Chyba pri odosielaní správy. Skúste to neskôr.',
    pokusy: 'Príliš veľa pokusov. Skúste to neskôr.',
    vseobecna: 'Nepodarilo sa odoslať správu. Skúste to neskôr.',
  },
  cs: {
    odoslat: 'Odeslat',
    email: 'Váš e-mail',
    sprava: 'Zpráva',
    emailInvalid: 'Zadejte platnou emailovou adresu',
    spravaPovinna: 'Zpráva je povinná.',
    spravaDlha: 'Zpráva může mít maximálně 2000 znaků.',
    odoslanie: 'Při odesílání zprávy došlo k chybě. Zkuste to prosím později.',
    pokusy: 'Příliš mnoho pokusů. Zkus to prosím později.',
    vseobecna: 'Zprávu se nepodařilo odeslat. Zkus to prosím později.',
  },
  pl: {
    odoslat: 'Wyślij',
    email: 'Twój e-mail',
    sprava: 'Wiadomość',
    emailInvalid: 'Podaj prawidłowy adres e-mail',
    spravaPovinna: 'Wiadomość jest wymagana.',
    spravaDlha: 'Wiadomość może mieć maksymalnie 2000 znaków.',
    odoslanie: 'Podczas wysyłania wiadomości wystąpił błąd. Spróbuj ponownie później.',
    pokusy: 'Zbyt wiele prób. Spróbuj ponownie za chwilę.',
    vseobecna: 'Nie udało się wysłać wiadomości. Spróbuj ponownie później.',
  },
  en: {
    odoslat: 'Send',
    email: 'Your email',
    sprava: 'Message',
    emailInvalid: 'Enter a valid email address',
    spravaPovinna: 'Please enter a message.',
    spravaDlha: 'Your message can be at most 2000 characters.',
    odoslanie: 'An error occurred while sending your message. Please try again later.',
    pokusy: 'Too many attempts. Please try again in a little while.',
    vseobecna: "We couldn't send your message. Please try again later.",
  },
  de: {
    odoslat: 'Senden',
    email: 'Deine E-Mail',
    sprava: 'Nachricht',
    emailInvalid: 'Geben Sie eine gültige E-Mail-Adresse ein',
    spravaPovinna: 'Bitte gib eine Nachricht ein.',
    spravaDlha: 'Die Nachricht darf höchstens 2000 Zeichen lang sein.',
    odoslanie: 'Beim Senden der Nachricht ist ein Fehler aufgetreten. Bitte versuche es später erneut.',
    pokusy: 'Zu viele Versuche. Bitte versuche es in Kürze erneut.',
    vseobecna: 'Die Nachricht konnte nicht gesendet werden. Bitte versuche es später erneut.',
  },
  hu: {
    odoslat: 'Küldés',
    email: 'Az e-mailed',
    sprava: 'Üzenet',
    emailInvalid: 'Adjon meg érvényes e-mail-címet',
    spravaPovinna: 'Az üzenet megadása kötelező.',
    spravaDlha: 'Az üzenet legfeljebb 2000 karakter hosszú lehet.',
    odoslanie: 'Hiba történt az üzenet elküldése közben. Próbáld újra később.',
    pokusy: 'Túl sok próbálkozás. Próbáld újra egy kicsit később.',
    vseobecna: 'Az üzenetet nem sikerült elküldeni. Próbáld újra később.',
  },
};

const INE_JAZYKY = ['cs', 'pl', 'en', 'de', 'hu'] as const;

const originalFetch = global.fetch;

/** Vykreslí stránku v danom jazyku; jazyk z úložiska sa uplatní v efekte, preto sa čaká na tlačidlo v tom jazyku. */
async function vykresliStranku(jazyk: Jazyk) {
  localStorage.setItem('appLocale', jazyk);
  render(
    <LanguageProvider>
      <ContactPage />
    </LanguageProvider>
  );
  await screen.findByRole('button', { name: TEXTY[jazyk].odoslat });
}

/** Vyplní formulár platnými hodnotami a odošle ho. */
function odosliFormular(jazyk: Jazyk) {
  fireEvent.change(screen.getByLabelText(TEXTY[jazyk].email), { target: { value: 'meno@example.com' } });
  fireEvent.change(screen.getByLabelText(TEXTY[jazyk].sprava), { target: { value: 'Potrebujem pomoc s účtom.' } });
  fireEvent.click(screen.getByRole('button', { name: TEXTY[jazyk].odoslat }));
}

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn();
  // Čerstvý výsledok zisťovania krajiny v úložisku (bez volania `ipapi.co`).
  localStorage.setItem(GEO_DETECTION_CACHE_KEY, JSON.stringify({ country: null, detectedAt: Date.now(), status: 'failed' }));
  mockApiPost.mockReset();
  mockExecuteRecaptcha.mockReset();
  mockExecuteRecaptcha.mockResolvedValue('token-test');
});

afterEach(() => {
  global.fetch = originalFetch;
  setApiErrorTranslator(null);
});

describe('ContactPage: chyby servera v slovenčine', () => {
  it('prázdna správa ukáže vetu zo servera pri poli správy', async () => {
    mockApiPost.mockRejectedValueOnce(axiosChyba(400, PRAZDNA_SPRAVA));
    await vykresliStranku('sk');

    odosliFormular('sk');

    expect(await screen.findByText(TEXTY.sk.spravaPovinna)).toBeInTheDocument();
    expect(mockApiPost).toHaveBeenCalledWith('/contact/', {
      email: 'meno@example.com',
      message: 'Potrebujem pomoc s účtom.',
      captcha_token: 'token-test',
    });
  });

  it('neplatná adresa, dlhá správa a zlyhanie odoslania ukážu vety zo servera', async () => {
    mockApiPost
      .mockRejectedValueOnce(axiosChyba(400, NEPLATNY_EMAIL))
      .mockRejectedValueOnce(axiosChyba(400, DLHA_SPRAVA))
      .mockRejectedValueOnce(axiosChyba(500, CHYBA_ODOSLANIA));
    await vykresliStranku('sk');

    odosliFormular('sk');
    expect(await screen.findByText(TEXTY.sk.emailInvalid)).toBeInTheDocument();

    odosliFormular('sk');
    expect(await screen.findByText(TEXTY.sk.spravaDlha)).toBeInTheDocument();

    odosliFormular('sk');
    expect(await screen.findByText(TEXTY.sk.odoslanie)).toBeInTheDocument();
  });
});

describe('ContactPage: chyby servera v iných jazykoch', () => {
  it.each(INE_JAZYKY)('jazyk %s: chyby polí a zlyhanie odoslania sa ukážu preložené podľa kódu', async (jazyk) => {
    mockApiPost
      .mockRejectedValueOnce(axiosChyba(400, NEPLATNY_EMAIL))
      .mockRejectedValueOnce(axiosChyba(400, PRAZDNA_SPRAVA))
      .mockRejectedValueOnce(axiosChyba(400, DLHA_SPRAVA))
      .mockRejectedValueOnce(axiosChyba(500, CHYBA_ODOSLANIA));
    await vykresliStranku(jazyk);
    const texty = TEXTY[jazyk];

    odosliFormular(jazyk);
    expect(await screen.findByText(texty.emailInvalid)).toBeInTheDocument();
    expect(screen.queryByText(NEPLATNY_EMAIL.email[0])).not.toBeInTheDocument();

    odosliFormular(jazyk);
    expect(await screen.findByText(texty.spravaPovinna)).toBeInTheDocument();
    expect(screen.queryByText(PRAZDNA_SPRAVA.message[0])).not.toBeInTheDocument();

    odosliFormular(jazyk);
    expect(await screen.findByText(texty.spravaDlha)).toBeInTheDocument();
    expect(screen.queryByText(DLHA_SPRAVA.message[0])).not.toBeInTheDocument();

    odosliFormular(jazyk);
    expect(await screen.findByText(texty.odoslanie)).toBeInTheDocument();
    expect(screen.queryByText(CHYBA_ODOSLANIA.error)).not.toBeInTheDocument();
  });

  it('chyba poľa sa ukáže pri svojom poli a chyba odoslania nad formulárom', async () => {
    mockApiPost
      .mockRejectedValueOnce(axiosChyba(400, PRAZDNA_SPRAVA))
      .mockRejectedValueOnce(axiosChyba(500, CHYBA_ODOSLANIA));
    await vykresliStranku('en');

    odosliFormular('en');
    const chybaPola = await screen.findByText(TEXTY.en.spravaPovinna);
    expect(chybaPola).toHaveAttribute('role', 'alert');
    expect(screen.getByLabelText(TEXTY.en.sprava).parentElement).toContainElement(chybaPola);

    odosliFormular('en');
    const chybaOdoslania = await screen.findByText(TEXTY.en.odoslanie);
    expect(chybaOdoslania).toHaveAttribute('role', 'alert');
    expect(screen.queryByText(TEXTY.en.spravaPovinna)).not.toBeInTheDocument();
    expect(screen.getByLabelText(TEXTY.en.sprava).parentElement).not.toContainElement(chybaOdoslania);
  });

  it('odpoveď bez kódov (starší server) ukáže text zo servera aj v angličtine', async () => {
    mockApiPost.mockRejectedValueOnce(axiosChyba(400, { message: ['Správa je povinná.'] }));
    await vykresliStranku('en');

    odosliFormular('en');

    expect(await screen.findByText('Správa je povinná.')).toBeInTheDocument();
  });
});

describe('ContactPage: obmedzenie počtu pokusov a chyby bez textu', () => {
  it.each(Object.keys(TEXTY) as Jazyk[])('jazyk %s: odpoveď 429 ukáže vetu rozhrania o pokusoch', async (jazyk) => {
    mockApiPost.mockRejectedValueOnce(
      axiosChyba(429, { error: 'Príliš veľa pokusov. Skúste to znovu neskôr.', error_code: 'rate_limited' })
    );
    await vykresliStranku(jazyk);

    odosliFormular(jazyk);

    expect(await screen.findByText(TEXTY[jazyk].pokusy)).toBeInTheDocument();
  });

  it.each(Object.keys(TEXTY) as Jazyk[])('jazyk %s: chyba siete ukáže všeobecnú vetu rozhrania', async (jazyk) => {
    mockApiPost.mockRejectedValueOnce(new Error('Network Error'));
    await vykresliStranku(jazyk);

    odosliFormular(jazyk);

    expect(await screen.findByText(TEXTY[jazyk].vseobecna)).toBeInTheDocument();
  });

  it('po chybe sa tlačidlo odomkne a ďalší pokus s úspechom ukáže potvrdenie bez chyby', async () => {
    mockApiPost.mockRejectedValueOnce(axiosChyba(500, CHYBA_ODOSLANIA)).mockResolvedValueOnce({ data: {} });
    await vykresliStranku('en');

    odosliFormular('en');
    expect(await screen.findByText(TEXTY.en.odoslanie)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: TEXTY.en.odoslat })).toBeEnabled());

    odosliFormular('en');

    expect(await screen.findByRole('heading', { name: 'Message sent' })).toBeInTheDocument();
    expect(screen.queryByText(TEXTY.en.odoslanie)).not.toBeInTheDocument();
    expect(mockApiPost).toHaveBeenCalledTimes(2);
  });
});
