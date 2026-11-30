import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../../messages/cs.json';
import de from '../../../../../messages/de.json';
import en from '../../../../../messages/en.json';
import hu from '../../../../../messages/hu.json';
import pl from '../../../../../messages/pl.json';
import sk from '../../../../../messages/sk.json';
import type { User } from '@/types';
import HeaderCard from './desktop/HeaderCard';
import BusinessFieldsSection from './desktop/sections/BusinessFieldsSection';
import FullNameField from './desktop/fields/FullNameField';
import FullNameInput from './fields/FullNameInput';
import LocationInput from './fields/LocationInput';
import WebsiteInput from './fields/WebsiteInput';
import ContactEmailModal from './modals/ContactEmailModal';
import IcoModal from './modals/IcoModal';
import NameModal from './modals/NameModal';
import WebsiteModal from './modals/WebsiteModal';
import MobileFullScreenModal from './shared/MobileFullScreenModal';

/** Skutočné jazykové súbory aplikácie: zástupný `t` z nich číta preklady vo vybranom jazyku. */
const mockCatalogs: Record<string, unknown> = { sk, cs, en, pl, de, hu };
let mockLocale = 'sk';

const mockTranslate = (key: string, fallback?: string): string => {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined),
      mockCatalogs[mockLocale],
    );
  return typeof value === 'string' ? value : (fallback ?? key);
};

jest.mock('@/contexts/LanguageContext', () => ({
  __esModule: true,
  useLanguage: () => ({ locale: mockLocale, searchCountry: 'SK', t: mockTranslate }),
}));
jest.mock('@/lib/api', () => ({ api: { patch: jest.fn() } }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }) }));
jest.mock('../profile/UserAvatar', () => ({ __esModule: true, default: () => null }));

/**
 * Úprava profilu v šiestich jazykoch (nález 176): popisy polí, zástupné texty, nápovedy, tlačidlá celoobrazovkového okna (Späť a Uložiť) a
 * „IČO: …“ v hlavičke boli pevne po slovensky. Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

type Texts = {
  back: string; save: string; email: string; addEmail: string; emailHelp: string; icoLabel: string; icoHelp: string; fullName: string;
  enterFullName: string; nameBusiness: string; charsSuffix: string; location: string; enterLocation: string; website: string; emailPlaceholder: string;
};

const TEXTS: Record<Locale, Texts> = {
  sk: { back: 'Späť', save: 'Uložiť', email: 'Email', addEmail: 'Pridať email', emailHelp: 'Zadajte kontaktný email pre vašu firmu alebo organizáciu.', icoLabel: 'IČO', icoHelp: 'Zadajte svoje IČO (Identifikačné číslo organizácie). Musí mať 8 až 14 číslic.', fullName: 'Meno', enterFullName: 'Zadajte svoje meno a priezvisko', nameBusiness: 'Meno / Názov', charsSuffix: 'znakov', location: 'Lokalita', enterLocation: 'Zadajte svoje mesto alebo obec', website: 'Web', emailPlaceholder: 'kontakt@firma.sk' },
  cs: { back: 'Zpět', save: 'Uložit', email: 'Email', addEmail: 'Přidat e-mail', emailHelp: 'Zadejte kontaktní e-mail pro vaši firmu nebo organizaci.', icoLabel: 'IČO', icoHelp: 'Zadejte své IČO (identifikační číslo organizace). Musí mít 8 až 14 číslic.', fullName: 'Jméno', enterFullName: 'Zadejte své jméno a příjmení', nameBusiness: 'Jméno / Název', charsSuffix: 'znaků', location: 'Lokalita', enterLocation: 'Zadejte své město nebo obec', website: 'Webová stránka', emailPlaceholder: 'kontakt@firma.cz' },
  pl: { back: 'Wstecz', save: 'Zapisz', email: 'Email', addEmail: 'Dodaj e-mail', emailHelp: 'Wpisz e-mail kontaktowy swojej firmy lub organizacji.', icoLabel: 'IČO', icoHelp: 'Wpisz swoje IČO (numer identyfikacyjny organizacji). Musi mieć od 8 do 14 cyfr.', fullName: 'Imię i nazwisko', enterFullName: 'Wpisz swoje imię i nazwisko', nameBusiness: 'Imię i nazwisko / Nazwa', charsSuffix: 'znaków', location: 'Lokalizacja', enterLocation: 'Wpisz swoje miasto lub miejscowość', website: 'Strona internetowa', emailPlaceholder: 'kontakt@firma.pl' },
  en: { back: 'Back', save: 'Save', email: 'Email', addEmail: 'Add email', emailHelp: 'Enter a contact email for your company or organization.', icoLabel: 'Company ID (IČO)', icoHelp: 'Enter your company ID (IČO, the organization identification number). It must have 8 to 14 digits.', fullName: 'Name', enterFullName: 'Enter your first and last name', nameBusiness: 'Name / Company name', charsSuffix: 'chars', location: 'Location', enterLocation: 'Enter your city or town', website: 'Website', emailPlaceholder: 'contact@company.com' },
  de: { back: 'Zurück', save: 'Speichern', email: 'E-Mail', addEmail: 'E-Mail hinzufügen', emailHelp: 'Geben Sie eine Kontakt-E-Mail-Adresse für Ihr Unternehmen oder Ihre Organisation ein.', icoLabel: 'IČO', icoHelp: 'Geben Sie Ihre IČO (Identifikationsnummer der Organisation) ein. Sie muss 8 bis 14 Ziffern haben.', fullName: 'Name', enterFullName: 'Geben Sie Ihren Vor- und Nachnamen ein', nameBusiness: 'Name / Firmenname', charsSuffix: 'Zeichen', location: 'Standort', enterLocation: 'Geben Sie Ihre Stadt oder Gemeinde ein', website: 'Website', emailPlaceholder: 'kontakt@firma.de' },
  hu: { back: 'Vissza', save: 'Mentés', email: 'E-mail', addEmail: 'E-mail hozzáadása', emailHelp: 'Adja meg a cége vagy szervezete kapcsolattartási e-mail-címét.', icoLabel: 'IČO', icoHelp: 'Adja meg az IČO-ját (a szervezet azonosítószáma). 8–14 számjegyből kell állnia.', fullName: 'Név', enterFullName: 'Adja meg a vezeték- és keresztnevét', nameBusiness: 'Név / Cégnév', charsSuffix: 'karakter', location: 'Tartózkodási hely', enterLocation: 'Adja meg városát vagy községét', website: 'Weboldal', emailPlaceholder: 'kapcsolat@ceg.hu' },
};

const noop = jest.fn();

describe.each(LOCALES)('úprava profilu, jazyk %s (nález 176)', (locale) => {
  const T = TEXTS[locale];

  beforeEach(() => {
    mockLocale = locale;
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('celoobrazovkové okno má tlačidlá Späť a Uložiť v jazyku rozhrania', () => {
    render(<MobileFullScreenModal isOpen title="Titulok" onBack={noop} onSave={noop}>x</MobileFullScreenModal>);

    expect(screen.getByRole('button', { name: T.back })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: T.save })).toBeInTheDocument();
  });

  it('okno IČO má nadpis, popis poľa a nápovedu v jazyku rozhrania', () => {
    render(
      <IcoModal isOpen ico="" icoVisible={false} originalIco="" originalIcoVisible={false} setIco={noop} setIcoVisible={noop} onClose={noop} />,
    );

    expect(screen.getAllByText(T.icoLabel)).toHaveLength(2);
    expect(screen.getByText(T.icoHelp)).toBeInTheDocument();
  });

  it('okno kontaktného emailu má nadpis, popis, zástupný text a nápovedu v jazyku rozhrania', () => {
    render(
      <ContactEmailModal
        isOpen
        contactEmail=""
        contactEmailVisible={false}
        originalContactEmail=""
        originalContactEmailVisible={false}
        setContactEmail={noop}
        setContactEmailVisible={noop}
        onClose={noop}
      />,
    );

    expect(screen.getAllByText(T.email)).toHaveLength(2);
    expect(screen.getByPlaceholderText(T.addEmail)).toBeInTheDocument();
    expect(screen.getByText(T.emailHelp)).toBeInTheDocument();
  });

  it('pole mena (mobil) má popis, zástupný text a počítadlo znakov v jazyku rozhrania', () => {
    render(<FullNameInput firstName="Ján" lastName="Novák" setFirstName={noop} setLastName={noop} onSave={noop} />);

    expect(screen.getByText(T.fullName)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(T.enterFullName)).toBeInTheDocument();
    expect(screen.getByText(`9/25 ${T.charsSuffix}`)).toBeInTheDocument();
  });

  it('okno mena má počítadlo znakov v jazyku rozhrania', () => {
    render(
      <NameModal
        isOpen
        firstName="Ján"
        lastName="Novák"
        originalFirstName="Ján"
        originalLastName="Novák"
        setFirstName={noop}
        setLastName={noop}
        onClose={noop}
        user={{} as User}
      />,
    );

    expect(screen.getByText(`9/25 ${T.charsSuffix}`)).toBeInTheDocument();
  });

  it('pole mena na desktope má pre firmu popis „Meno / Názov“ a počítadlo znakov v jazyku rozhrania', () => {
    render(
      <FullNameField
        editableUser={{ company_name: 'Firma' } as User}
        accountType="business"
        firstName=""
        lastName=""
        setFirstName={noop}
        setLastName={noop}
        onEditableUserUpdate={noop}
      />,
    );

    expect(screen.getByText(T.nameBusiness)).toBeInTheDocument();
    expect(screen.getByText(`5/25 ${T.charsSuffix}`)).toBeInTheDocument();
  });

  it('pole lokality má popis a zástupný text v jazyku rozhrania', () => {
    render(<LocationInput location="" setLocation={noop} onSave={noop} />);

    expect(screen.getByText(T.location)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(T.enterLocation)).toBeInTheDocument();
  });

  it('pole webu má popis v jazyku rozhrania', () => {
    render(<WebsiteInput website="" setWebsite={noop} onSave={noop} />);

    expect(screen.getByText(T.website)).toBeInTheDocument();
  });

  it('okno webov má popis hlavného webu a ďalšieho webu („Web 2“) v jazyku rozhrania', () => {
    render(
      <WebsiteModal
        isOpen
        website="example.com"
        additionalWebsites={['dalsi.example.com']}
        originalWebsite="example.com"
        originalAdditionalWebsites={['dalsi.example.com']}
        setWebsite={noop}
        setAdditionalWebsites={noop}
        onClose={noop}
      />,
    );

    expect(screen.getByText(`${T.website} 2`)).toBeInTheDocument();
  });

  it('firemné polia (desktop) majú popis IČO, popis Email a zástupný text v jazyku rozhrania', () => {
    render(
      <BusinessFieldsSection
        ico=""
        setIco={noop}
        icoVisible
        onIcoSave={noop}
        onIcoVisibleToggle={noop}
        contactEmail=""
        setContactEmail={noop}
        contactEmailVisible
        onContactEmailSave={noop}
        onContactEmailVisibleToggle={noop}
      />,
    );

    expect(screen.getByText(T.icoLabel)).toBeInTheDocument();
    expect(screen.getByText(T.email)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(T.emailPlaceholder)).toBeInTheDocument();
  });

  it('hlavička firemného profilu ukáže „IČO: číslo“ v jazyku rozhrania', () => {
    render(
      <HeaderCard
        user={{ email: 'firma@example.test', ico: '12345678', user_type: 'company', company_name: 'Firma' } as User}
        firstName="Firma"
        lastName=""
        isUploading={false}
        onPhotoUploadClick={noop}
        onAvatarClick={noop}
        accountType="business"
      />,
    );

    expect(screen.getByText(`${T.icoLabel}: 12345678`)).toBeInTheDocument();
  });
});
