'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { responseData, translatedErrorText, translatedFieldMessages } from '@/lib/apiFieldErrors';
import { readLinkToken } from '@/lib/emailLink';
import { postEmailVerification } from '@/lib/emailLinkApi';
import { useReloadOnHashChange } from '@/hooks/useReloadOnHashChange';
import { logClientError } from '@/utils/clientLogging';

/**
 * Stav overenia. Texty stránky sa neukladajú do stavu, ale sa prekladajú pri vykresľovaní: overenie beží raz (token je jednorazový)
 * a efekt preto nesmie závisieť od funkcie prekladu (nález 176). Text chyby, ktorý poslal server, sa ukáže preložený podľa
 * kódu zo servera (nález 385); chýbajúci preklad nechá text zo servera bez zmeny. Obmedzenie počtu pokusov (429) je dôvod
 * `tooManyRequests` s textom rozhrania.
 */
type VerificationStatus =
  | { status: 'loading' }
  | { status: 'success'; redirecting: boolean; alreadyVerified?: boolean }
  | { status: 'error'; reason: 'missingToken' | 'failed' | 'tooManyRequests'; serverMessage?: string };

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { t } = useLanguage();
  const verifyStartedRef = useRef(false);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>({ status: 'loading' });
  useReloadOnHashChange();

  useEffect(() => {
    // Jednorazový token: React StrictMode spúšťa efekt v deve 2× – druhý request
    // by token „spotreboval" a zobrazil chybu napriek úspešnému overeniu.
    if (verifyStartedRef.current) return;
    verifyStartedRef.current = true;

    const verifyEmail = async () => {
      // Token z fragmentu alebo zo staršieho parametra; orezaný od medzier z e-mailových klientov.
      const token = readLinkToken(searchParams);

      if (!token) {
        setVerificationStatus({ status: 'error', reason: 'missingToken' });
        return;
      }

      try {
        // Token ide v tele POST, aby sa nedostal do logov (nález 508).
        const response = await postEmailVerification(token);

        if (response.data.verified) {
          // Obnov user dáta v AuthContexte, aby sa verifikačný badge zobrazil
          // hneď (bez manuálneho refreshu) – užívateľ môže byť už prihlásený.
          void refreshUser({ force: true }).catch(() => undefined);

          // Automatické prihlásenie po úspešnej verifikácii
          if (response.data.already_verified) {
            setVerificationStatus({ status: 'success', redirecting: false, alreadyVerified: true });
          } else if (response.data.tokens) {
            setVerificationStatus({ status: 'success', redirecting: true });
            
            // Presmerovanie na dashboard po 2 sekundách
            setTimeout(() => {
              router.push('/dashboard');
            }, 2000);
          } else {
            setVerificationStatus({ status: 'success', redirecting: false });
          }
        } else {
          setVerificationStatus({
            status: 'error',
            reason: 'failed',
            serverMessage: translatedErrorText(response.data),
          });
        }
      } catch (error: unknown) {
        logClientError('Verification error', error);

        if ((error as { response?: { status?: number } })?.response?.status === 429) {
          setVerificationStatus({ status: 'error', reason: 'tooManyRequests' });
          return;
        }

        // Preferuj špecifickú token chybu („Token expiroval." a pod.) pred
        // generickým obalom „Neplatné údaje" z BE validácie; oboje preložené podľa kódu.
        const data = responseData(error);
        const serverMessage = translatedFieldMessages(data, 'token')[0] ?? translatedErrorText(data);

        setVerificationStatus({ status: 'error', reason: 'failed', serverMessage });
      }
    };

    verifyEmail();
  }, [searchParams, refreshUser]);

  /** Nadpis stránky podľa stavu v jazyku rozhrania. */
  const getTitle = (): string => {
    switch (verificationStatus.status) {
      case 'loading':
        return t('auth.verifyLoading', 'Overujem email...');
      case 'success':
        if (verificationStatus.alreadyVerified) return t('auth.verifyAlreadyTitle', 'Účet už je overený');
        return verificationStatus.redirecting
          ? t('auth.verifySuccessRedirect', 'Email bol úspešne overený! Presmerovávam na dashboard...')
          : t('auth.verifySuccess', 'Email bol úspešne overený!');
      case 'error':
        return verificationStatus.reason === 'missingToken'
          ? t('common.error', 'Chyba')
          : t('auth.verifyFailedTitle', 'Chyba pri overovaní');
    }
  };

  /** Text pod nadpisom pri chybe: text zo servera bez zmeny, inak vlastný text stránky v jazyku rozhrania. */
  const getErrorText = (): string => {
    if (verificationStatus.status !== 'error') return '';
    if (verificationStatus.serverMessage) return verificationStatus.serverMessage;
    if (verificationStatus.reason === 'tooManyRequests') return t('auth.tooManyRequests', 'Príliš veľa pokusov. Skúste to o chvíľu.');
    return verificationStatus.reason === 'missingToken'
      ? t('auth.verifyMissingToken', 'Chýba verifikačný token')
      : t('auth.verifyFailed', 'Nepodarilo sa overiť email');
  };

  const getStatusIcon = () => {
    switch (verificationStatus.status) {
      case 'loading':
        return (
          <motion.div
            className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
        );
      case 'success':
        return (
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        );
      case 'error':
        return (
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
        );
    }
  };

  const getStatusColor = () => {
    switch (verificationStatus.status) {
      case 'success':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-purple-600';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <motion.div 
        className="bg-white rounded-2xl shadow-xl border border-gray-200 p-8 max-w-md w-full text-center"
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        <motion.div 
          className="flex justify-center mb-6"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {getStatusIcon()}
        </motion.div>

        <motion.h1 
          className={`text-2xl font-semibold mb-4 ${getStatusColor()}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          {getTitle()}
        </motion.h1>

        {verificationStatus.status === 'success' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <p className="text-gray-600 mb-6">
              {verificationStatus.alreadyVerified
                ? t('auth.verifyAlreadyBody', 'Tento účet už bol overený. Môžete sa prihlásiť.')
                : t('auth.verifySuccessBody', 'Váš email bol úspešne overený. Teraz sa môžete prihlásiť do svojho účtu.')}
            </p>
            <a
              href="/"
              className="inline-block bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors"
            >
              {t('auth.login', 'Prihlásiť sa')}
            </a>
          </motion.div>
        )}

        {verificationStatus.status === 'error' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <p className="text-gray-600 mb-4">
              {getErrorText()}
            </p>
            <div className="space-y-3">
              <a
                href="/register"
                className="inline-block bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors mr-3"
              >
                {t('auth.verifyRegisterAgain', 'Registrovať sa znovu')}
              </a>
              <a
                href="/"
                className="inline-block bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-700 transition-colors"
              >
                {t('auth.verifyBackHome', 'Späť na hlavnú stránku')}
              </a>
            </div>
          </motion.div>
        )}

        {verificationStatus.status === 'loading' && (
          <motion.p
            className="text-gray-600"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            {t('auth.verifyWaiting', 'Prosím počkajte, overujem váš email...')}
          </motion.p>
        )}
      </motion.div>
    </div>
  );
}

export default function VerifyEmailPage() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('common.loading', 'Načítavam...')}</p>
        </div>
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
