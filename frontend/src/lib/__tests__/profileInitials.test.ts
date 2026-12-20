import { getProfileInitials } from '../profileInitials';

describe('getProfileInitials – osoba', () => {
  it.each([
    ['meno a priezvisko dajú ich prvé písmená', { first_name: 'John', last_name: 'Doe' }, 'JD'],
    ['viacslovné meno s priezviskom berie prvé písmená mena a priezviska', { first_name: 'Anna Mária', last_name: 'Kováčová' }, 'AK'],
    ['samotné meno dá prvé dve písmená', { first_name: 'Martin', last_name: '' }, 'MA'],
    ['samotné viacslovné meno dá dve písmená prvého slova', { first_name: 'Anna Mária', last_name: '' }, 'AN'],
    ['jednopísmenové meno dá jedno písmeno', { first_name: 'X', last_name: '' }, 'X'],
    ['samotné priezvisko dá jeho prvé písmeno', { first_name: '', last_name: 'Doe' }, 'D'],
    ['diakritika a malé písmená sa prevedú na veľké', { first_name: 'šimon', last_name: 'čierny' }, 'ŠČ'],
    ['okolité medzery sa ignorujú', { first_name: '  Martin  ', last_name: '  ' }, 'MA'],
  ])('%s', (_popis, polia, ocakavane) => {
    expect(getProfileInitials({ ...polia, user_type: 'individual' })).toBe(ocakavane);
  });

  it('bez mena aj priezviska použije prvé písmeno e-mailu, inak U', () => {
    expect(getProfileInitials({ first_name: '', last_name: '', email: 'jana@example.com' })).toBe('J');
    expect(getProfileInitials({ first_name: '', last_name: '' })).toBe('U');
    expect(getProfileInitials({ first_name: null, last_name: undefined, email: null })).toBe('U');
  });

  it('zvyškový názov firmy osoby sa nepoužije', () => {
    expect(
      getProfileInitials({ user_type: 'individual', first_name: 'Martin', last_name: '', company_name: 'Zvyšok' }),
    ).toBe('MA');
  });

  it('bez typu účtu sa správa ako osoba', () => {
    expect(getProfileInitials({ first_name: 'John', last_name: 'Doe', company_name: 'Firma' })).toBe('JD');
  });
});

describe('getProfileInitials – firma', () => {
  it('firma po premenovaní berie iniciály z názvu firmy, nie zo zastaraného first_name (nález 442)', () => {
    expect(
      getProfileInitials({ user_type: 'company', first_name: 'Test', last_name: '', company_name: 'Martin' }),
    ).toBe('MA');
  });

  it('viacslovný názov firmy dá dve písmená prvého slova', () => {
    expect(
      getProfileInitials({ user_type: 'company', first_name: 'Starý', last_name: '', company_name: 'Alfa Servis' }),
    ).toBe('AL');
  });

  it('priezvisko firmy sa ignoruje, lebo firma nemá priezvisko', () => {
    expect(
      getProfileInitials({ user_type: 'company', first_name: 'Test', last_name: 'Zastarané', company_name: 'Martin' }),
    ).toBe('MA');
  });

  it('firma zaregistrovaná s rovnakým first_name a názvom dáva rovnaké iniciály ako doteraz', () => {
    expect(
      getProfileInitials({ user_type: 'company', first_name: 'Test Firma', last_name: '', company_name: 'Test Firma' }),
    ).toBe('TE');
  });

  it('staršia firma bez názvu používa meno a priezvisko ako doteraz', () => {
    expect(getProfileInitials({ user_type: 'company', first_name: 'Dávna', last_name: '', company_name: '' })).toBe('DÁ');
    expect(getProfileInitials({ user_type: 'company', first_name: 'Dávna', last_name: 'Živnosť' })).toBe('DŽ');
  });

  it('názov firmy zložený len z medzier sa berie ako prázdny', () => {
    expect(getProfileInitials({ user_type: 'company', first_name: 'Dávna', last_name: '', company_name: '   ' })).toBe('DÁ');
  });

  it('firma bez názvu aj mena použije prvé písmeno e-mailu', () => {
    expect(getProfileInitials({ user_type: 'company', first_name: '', last_name: '', email: 'firma@example.com' })).toBe('F');
  });
});

describe('getProfileInitials – znaky mimo základnej roviny Unicode (kontrola PR #375)', () => {
  it.each([
    ['názov firmy: písmeno a emoji', { user_type: 'company', company_name: 'A😀' }, 'A😀'],
    ['názov firmy: emoji a písmeno', { user_type: 'company', company_name: '😀A' }, '😀A'],
    ['názov firmy: z viacerých emoji sa vezmú prvé dve', { user_type: 'company', company_name: '😀😎🙂' }, '😀😎'],
    ['názov firmy: vzácne čínske znaky mimo základnej roviny', { user_type: 'company', company_name: '𠀀𠀁𠀂' }, '𠀀𠀁'],
    ['názov firmy: čínske znaky v základnej rovine', { user_type: 'company', company_name: '公司' }, '公司'],
    ['osoba: meno aj priezvisko začínajú emoji', { user_type: 'individual', first_name: '😀Jana', last_name: '😎Doe' }, '😀😎'],
    ['osoba: samotné priezvisko začína emoji', { user_type: 'individual', first_name: '', last_name: '😎Doe' }, '😎'],
  ])('%s', (_popis, polia, ocakavane) => {
    expect(getProfileInitials(polia)).toBe(ocakavane);
  });

  it('prvý znak e-mailu mimo základnej roviny sa nerozdelí', () => {
    expect(getProfileInitials({ first_name: '', last_name: '', email: '😀@example.com' })).toBe('😀');
  });
});
