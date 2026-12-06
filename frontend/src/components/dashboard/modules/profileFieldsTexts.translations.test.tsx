import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import cs from '../../../../messages/cs.json';
import de from '../../../../messages/de.json';
import en from '../../../../messages/en.json';
import hu from '../../../../messages/hu.json';
import pl from '../../../../messages/pl.json';
import sk from '../../../../messages/sk.json';
import type { User } from '@/types';
import AccountTypeModule from './AccountTypeModule';
import ProfileEditFields from './ProfileEditFields';
import { ProfileDesktopTabs } from './profile/ProfileDesktopTabs';
import PhotoUpload from './profile/PhotoUpload';
import ProfileWebsitesModal from './profile/ProfileWebsitesModal';
import { FlipButton } from './profile/offerCard/FlipButton';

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
jest.mock('../../../lib/api', () => ({ api: { patch: jest.fn() } }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }) }));
jest.mock('./settings/SettingsDetailHeader', () => ({ __esModule: true, default: () => null }));
jest.mock('./profile/DesktopCardFlipHint', () => ({ DesktopCardFlipHint: () => null }));

/**
 * Pevné texty profilu v šiestich jazykoch (nález 176): popisy riadkov úpravy firemného profilu („Meno / Názov“, „Bio / O nás“, „Lokalita / Sídlo“,
 * „IČO“, „Pridať IČO“, „Email“, „Pridať email“), tlačidlo „Prepnúť typ účtu“, popis záložiek profilu, nadpis „Odkazy“, chyby nahrania fotky
 * a popis tlačidla na otočenie karty („Otočiť“). Očakávané texty sú zapísané výslovne pre každý jazyk, nie odvodené z kódu.
 */
type Locale = 'sk' | 'cs' | 'pl' | 'en' | 'de' | 'hu';

const LOCALES: Locale[] = ['sk', 'cs', 'pl', 'en', 'de', 'hu'];

type Texts = {
  nameBusiness: string; bioBusiness: string; locationBusiness: string; ico: string; addIco: string; email: string; addEmail: string;
  switchType: string; sections: string; links: string; selectImage: string; tooLarge: string; addPhoto: string; flip: string;
};

const TEXTS: Record<Locale, Texts> = {
  sk: { nameBusiness: 'Meno / Názov', bioBusiness: 'Bio / O nás', locationBusiness: 'Lokalita / Sídlo', ico: 'IČO', addIco: 'Pridať IČO', email: 'Email', addEmail: 'Pridať email', switchType: 'Prepnúť typ účtu', sections: 'Sekcie profilu', links: 'Odkazy', selectImage: 'Prosím vyber obrázok (JPG, PNG, GIF)', tooLarge: 'Obrázok je príliš veľký. Maximálna veľkosť je 5 MB.', addPhoto: 'Pridať fotku', flip: 'Otočiť' },
  cs: { nameBusiness: 'Jméno / Název', bioBusiness: 'Bio / O nás', locationBusiness: 'Lokalita / Sídlo', ico: 'IČO', addIco: 'Přidat IČO', email: 'Email', addEmail: 'Přidat e-mail', switchType: 'Přepnout typ účtu', sections: 'Sekce profilu', links: 'Odkazy', selectImage: 'Vyberte prosím obrázek (JPG, PNG, GIF)', tooLarge: 'Obrázek je příliš velký. Maximální velikost je 5 MB.', addPhoto: 'Přidat fotku', flip: 'Otočit' },
  pl: { nameBusiness: 'Imię i nazwisko / Nazwa', bioBusiness: 'Bio / O nas', locationBusiness: 'Lokalizacja / Siedziba', ico: 'IČO', addIco: 'Dodaj IČO', email: 'Email', addEmail: 'Dodaj e-mail', switchType: 'Przełącz typ konta', sections: 'Sekcje profilu', links: 'Linki', selectImage: 'Wybierz obraz (JPG, PNG, GIF)', tooLarge: 'Obraz jest za duży. Maksymalny rozmiar to 5 MB.', addPhoto: 'Dodaj zdjęcie', flip: 'Obróć' },
  en: { nameBusiness: 'Name / Company name', bioBusiness: 'Bio / About us', locationBusiness: 'Location / Headquarters', ico: 'Company ID (IČO)', addIco: 'Add company ID', email: 'Email', addEmail: 'Add email', switchType: 'Switch account type', sections: 'Profile sections', links: 'Links', selectImage: 'Please choose an image (JPG, PNG, GIF)', tooLarge: 'The image is too large. The maximum size is 5 MB.', addPhoto: 'Add photo', flip: 'Flip' },
  de: { nameBusiness: 'Name / Firmenname', bioBusiness: 'Bio / Über uns', locationBusiness: 'Standort / Firmensitz', ico: 'IČO', addIco: 'IČO hinzufügen', email: 'E-Mail', addEmail: 'E-Mail hinzufügen', switchType: 'Kontotyp wechseln', sections: 'Profilbereiche', links: 'Links', selectImage: 'Bitte wählen Sie ein Bild (JPG, PNG, GIF) aus', tooLarge: 'Das Bild ist zu groß. Die maximale Größe beträgt 5 MB.', addPhoto: 'Foto hinzufügen', flip: 'Umdrehen' },
  hu: { nameBusiness: 'Név / Cégnév', bioBusiness: 'Bio / Rólunk', locationBusiness: 'Tartózkodási hely / Székhely', ico: 'IČO', addIco: 'IČO hozzáadása', email: 'E-mail', addEmail: 'E-mail hozzáadása', switchType: 'Fióktípus átváltása', sections: 'Profil szakaszai', links: 'Hivatkozások', selectImage: 'Kérjük, válasszon képet (JPG, PNG, GIF)', tooLarge: 'A kép túl nagy. A maximális méret 5 MB.', addPhoto: 'Fotó hozzáadása', flip: 'Megfordítás' },
};

const noop = jest.fn();

/** Súbor nahraný cez vstup typu súbor (jsdom nepozná skutočnú veľkosť, preto sa nastaví vlastnosť `size`). */
function chooseFile(container: HTMLElement, file: File) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

describe.each(LOCALES)('texty profilu, jazyk %s (nález 176)', (locale) => {
  const T = TEXTS[locale];

  beforeEach(() => {
    mockLocale = locale;
  });

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('riadky úpravy firemného profilu majú popisy v jazyku rozhrania', () => {
    render(
      <ProfileEditFields
        user={{ id: 1, email: 'firma@example.test', ico: '', contact_email: '', company_name: 'Firma' } as unknown as User}
        accountType="business"
        onVisibilityChange={noop}
        setIsNameModalOpen={noop}
        setIsBioModalOpen={noop}
        setIsLocationModalOpen={noop}
        setIsContactModalOpen={noop}
        setIsContactEmailModalOpen={noop}
        setIsProfessionModalOpen={noop}
        setIsWebsiteModalOpen={noop}
        setIsInstagramModalOpen={noop}
        setIsFacebookModalOpen={noop}
        setIsLinkedinModalOpen={noop}
        setIsYouTubeModalOpen={noop}
        setIsIcoModalOpen={noop}
      />,
    );

    expect(screen.getByText(T.nameBusiness)).toBeInTheDocument();
    expect(screen.getAllByText(T.bioBusiness).length).toBeGreaterThan(0);
    expect(screen.getByText(T.locationBusiness)).toBeInTheDocument();
    expect(screen.getByText(T.ico)).toBeInTheDocument();
    expect(screen.getByText(T.addIco)).toBeInTheDocument();
    expect(screen.getByText(T.email)).toBeInTheDocument();
    expect(screen.getByText(T.addEmail)).toBeInTheDocument();
  });

  it('tlačidlo na prepnutie typu účtu má text v jazyku rozhrania', () => {
    render(
      <AccountTypeModule accountType="personal" setAccountType={noop} setIsAccountTypeModalOpen={noop} setIsPersonalAccountModalOpen={noop} />,
    );

    expect(screen.getByText(T.switchType)).toBeInTheDocument();
  });

  it('záložky profilu majú popis v jazyku rozhrania', () => {
    render(<ProfileDesktopTabs activeTab="offers" onChangeTab={noop} onTabsKeyDown={noop} />);

    expect(screen.getByRole('tablist', { name: T.sections })).toBeInTheDocument();
  });

  it('okno odkazov má nadpis v jazyku rozhrania', () => {
    render(<ProfileWebsitesModal open user={{ website: 'https://example.com' } as unknown as User} onClose={noop} />);

    expect(screen.getByText(T.links)).toBeInTheDocument();
  });

  it('nahranie súboru, ktorý nie je obrázok, ukáže chybu v jazyku rozhrania', () => {
    const { container } = render(<PhotoUpload onPhotoSelect={noop} />);

    chooseFile(container, new File(['x'], 'text.txt', { type: 'text/plain' }));

    expect(screen.getByText(T.selectImage)).toBeInTheDocument();
  });

  it('nahranie príliš veľkého obrázka ukáže chybu s limitom 5 MB v jazyku rozhrania', () => {
    const { container } = render(<PhotoUpload onPhotoSelect={noop} />);
    const big = new File(['x'], 'velky.png', { type: 'image/png' });
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 });

    chooseFile(container, big);

    expect(screen.getByText(T.tooLarge)).toBeInTheDocument();
  });

  it('tlačidlo na pridanie fotky má popis v jazyku rozhrania', () => {
    render(<PhotoUpload onPhotoSelect={noop} />);

    expect(screen.getByTitle(T.addPhoto)).toBeInTheDocument();
  });

  it('tlačidlo na otočenie karty má popis aj názov v jazyku rozhrania', () => {
    render(<FlipButton onToggle={noop} />);

    const button = screen.getByRole('button', { name: T.flip });
    expect(button).toHaveAttribute('title', T.flip);
  });
});

/**
 * Chyba nahrania fotky po zmene jazyka (pripomienka CodeRabbitu k PR #350): do stavu sa ukladal už preložený text, takže po zmene jazyka ostala
 * chyba v pôvodnom jazyku, hoci sa titulok tlačidla preložil. Teraz je v stave typ chyby a text sa prekladá pri vykresľovaní. Očakávané texty
 * sú rovnaké výslovné texty ako vyššie.
 */
describe.each(LOCALES.filter((locale) => locale !== 'sk'))('chyba nahrania fotky po zmene jazyka zo slovenčiny na %s', (locale) => {
  const SK = TEXTS.sk;
  const T = TEXTS[locale];

  afterEach(() => {
    mockLocale = 'sk';
  });

  it('chyba typu súboru sa preloží', () => {
    mockLocale = 'sk';
    const { container, rerender } = render(<PhotoUpload onPhotoSelect={noop} />);
    chooseFile(container, new File(['x'], 'text.txt', { type: 'text/plain' }));
    expect(screen.getByText(SK.selectImage)).toBeInTheDocument();

    mockLocale = locale;
    rerender(<PhotoUpload onPhotoSelect={noop} />);

    expect(screen.getByText(T.selectImage)).toBeInTheDocument();
    expect(screen.queryByText(SK.selectImage)).not.toBeInTheDocument();
    expect(screen.getByTitle(T.addPhoto)).toBeInTheDocument();
  });

  it('chyba veľkosti súboru sa preloží aj s dosadeným limitom 5 MB', () => {
    mockLocale = 'sk';
    const { container, rerender } = render(<PhotoUpload onPhotoSelect={noop} />);
    const big = new File(['x'], 'velky.png', { type: 'image/png' });
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 });
    chooseFile(container, big);
    expect(screen.getByText(SK.tooLarge)).toBeInTheDocument();

    mockLocale = locale;
    rerender(<PhotoUpload onPhotoSelect={noop} />);

    expect(screen.getByText(T.tooLarge)).toBeInTheDocument();
    expect(screen.queryByText(SK.tooLarge)).not.toBeInTheDocument();
    expect(screen.queryByText(/\{size\}/)).not.toBeInTheDocument();
  });
});

describe('chyba nahrania fotky: nová chyba a platný súbor po zmene jazyka (pripomienka CodeRabbitu k PR #350)', () => {
  afterEach(() => {
    mockLocale = 'sk';
  });

  it('po zmene jazyka nová chyba nahradí predchádzajúcu', () => {
    mockLocale = 'sk';
    const { container, rerender } = render(<PhotoUpload onPhotoSelect={noop} />);
    chooseFile(container, new File(['x'], 'text.txt', { type: 'text/plain' }));

    mockLocale = 'de';
    rerender(<PhotoUpload onPhotoSelect={noop} />);
    const big = new File(['x'], 'velky.png', { type: 'image/png' });
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 });
    chooseFile(container, big);

    expect(screen.getByText(TEXTS.de.tooLarge)).toBeInTheDocument();
    expect(screen.queryByText(TEXTS.de.selectImage)).not.toBeInTheDocument();
  });

  it('výber platného súboru chybu zmaže a súbor odovzdá, aj po zmene jazyka', () => {
    const onPhotoSelect = jest.fn();
    mockLocale = 'sk';
    const { container, rerender } = render(<PhotoUpload onPhotoSelect={onPhotoSelect} />);
    chooseFile(container, new File(['x'], 'text.txt', { type: 'text/plain' }));
    expect(screen.getByText(TEXTS.sk.selectImage)).toBeInTheDocument();

    mockLocale = 'en';
    rerender(<PhotoUpload onPhotoSelect={onPhotoSelect} />);
    const valid = new File(['x'], 'ok.png', { type: 'image/png' });
    chooseFile(container, valid);

    expect(screen.queryByText(TEXTS.en.selectImage)).not.toBeInTheDocument();
    expect(screen.queryByText(TEXTS.sk.selectImage)).not.toBeInTheDocument();
    expect(onPhotoSelect).toHaveBeenCalledWith(valid);
  });

  it('bez výberu súboru sa nezobrazí žiadna chyba', () => {
    render(<PhotoUpload onPhotoSelect={noop} />);

    expect(screen.queryByText(TEXTS.sk.selectImage)).not.toBeInTheDocument();
    expect(screen.queryByText(TEXTS.sk.tooLarge)).not.toBeInTheDocument();
  });
});
