import ResetPasswordClient from './[uidb64]/[token]/ResetPasswordClient';

/**
 * Nový tvar odkazu na obnovu hesla `/reset-password#uid=…&token=…`: uid a token sú vo fragmente, ktorý sa serveru
 * neposiela (nález 508). Starší tvar s cestou obsluhuje `[uidb64]/[token]/page.tsx`.
 */
export default function ResetPasswordFragmentPage() {
  return <ResetPasswordClient />;
}
