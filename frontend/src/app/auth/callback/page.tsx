'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  googleOAuthErrorMessage,
  knownGoogleOAuthErrorCode,
  type GoogleOAuthErrorCode,
} from '@/lib/googleOAuthErrors';
import { logClientDebug, logClientError } from '@/utils/clientLogging';

/** Show the provider result and send one attempt-scoped completion message to the opener. */
function OAuthCallbackContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  // Kód chyby (nie hotový text): text sa zostavuje pri vykreslení, lebo jazyk sa načíta až po prvom spracovaní adresy.
  // `null` je všeobecný text (neznáma hodnota v adrese alebo adresa bez výsledku).
  const [errorCode, setErrorCode] = useState<GoogleOAuthErrorCode | null>(null);
  const { theme } = useTheme();
  const { t } = useLanguage();
  const handledRef = useRef(false);
  /** Record result state only, without credentials, identity or the attempt nonce. */
  const trace = (event: string, meta?: Record<string, unknown>) => {
    try {
      (window as any).__OAUTH_TRACE__?.log?.(event, meta);
    } catch {
      // best-effort debug only
    }
  };

  useEffect(() => {
    // Nastav dark mode pre popup okno
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    /** Deliver the originating popup's result once and keep the existing close delay. */
    const handleCallback = async () => {
      // One-shot: prevent duplicate postMessage + close loops due to re-renders (theme/language).
      if (handledRef.current) {
        trace('oauth_callback_skipped_duplicate');
        return;
      }
      handledRef.current = true;

      const userId = searchParams?.get('user_id') ?? null;
      const error = searchParams?.get('error') ?? null;
      const oauthSuccess = searchParams?.get('oauth') ?? null;
      trace('oauth_callback_loaded', {
        oauthSuccess,
        hasUserId: Boolean(userId),
        hasError: Boolean(error),
      });
      
      logClientDebug('OAuth callback loaded', {
        oauthSuccess,
        hasUserId: Boolean(userId),
        hasError: Boolean(error),
      });

      let oauthNonce: string | null = null;
      if (window.opener) {
        try { oauthNonce = sessionStorage.getItem('oauth_nonce'); }
        catch { /* The opener ignores unverifiable messages; keep error display and closure usable. */ }
      }
      
      if (error) {
        trace('oauth_callback_error_param', { hasError: true });
        logClientError('OAuth callback returned an error');
        // Hodnota z adresy sa nikdy nevypíše surová: známy kód sa preloží, inak ostane všeobecný text (nález 395).
        // Text sa tu nezostavuje: efekt beží pri prvom vykreslení, kým je jazyk ešte slovenský, takže by v ňom ostal
        // navždy (nález 401). Stránka uloží kód a text zostaví pri vykreslení; otvárajúcemu oknu ide kód.
        const code = knownGoogleOAuthErrorCode(error);
        setErrorCode(code);
        setStatus('error');

        // Pošli error správu do parent okna
        if (window.opener) {
          trace('oauth_callback_postmessage_error');
          logClientDebug('Sending OAuth error message to parent window');
          window.opener.postMessage({
            type: 'OAUTH_ERROR',
            nonce: oauthNonce,
            // `error` je len text pre staršie okná prihlásenia bez `error_code`; nové okno ho nepoužije.
            error: googleOAuthErrorMessage(code, t),
            error_code: code
          }, window.location.origin);
        }
        
        setTimeout(() => {
          window.close();
        }, 3000);
        return;
      }
      
      // Cookie-only mód: backend nastaví HttpOnly cookies, tokeny NESMÚ byť v URL.
      // Parent window aj tak spraví autoritatívny refreshUser({ force: true }),
      // takže popup nemusí robiť druhý /auth/me/ request.
      if (oauthSuccess === 'success') {
        setStatus('success');
        if (window.opener) {
          trace('oauth_callback_postmessage_success', {
            hasNonce: Boolean(oauthNonce),
          });
          window.opener.postMessage({
            type: 'OAUTH_SUCCESS',
            nonce: oauthNonce
          }, window.location.origin);
          sessionStorage.removeItem('oauth_nonce');
        }
        setTimeout(() => window.close(), 1000);
        return;
      }

      setStatus('error');
      trace('oauth_callback_unexpected_state');
      if (window.opener) {
        trace('oauth_callback_postmessage_generic_error');
        window.opener.postMessage({
          type: 'OAUTH_ERROR',
          nonce: oauthNonce,
          error: t('auth.oauthLoginFailed'),
          error_code: null,
        }, window.location.origin);
      }
      setTimeout(() => window.close(), 3000);
    };

    handleCallback();
  }, [searchParams, theme, t]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg p-8 max-w-md w-full mx-4">
        {status === 'loading' && (
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {t('auth.loggingYouIn')}
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              {t('auth.pleaseWaitProcessing')}
            </p>
          </div>
        )}
        
        {status === 'success' && (
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {t('auth.successfullyLoggedIn')}
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              {t('auth.closingWindowRedirecting')}
            </p>
          </div>
        )}
        
        {status === 'error' && (
          <div className="text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {t('auth.loginError')}
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              {googleOAuthErrorMessage(errorCode, t)}
            </p>
            <button
              onClick={() => window.close()}
              className="px-4 py-2 bg-gray-600 dark:bg-gray-700 text-white rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
            >
              {t('common.close')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Provide the suspense boundary required for callback query parameters. */
export default function OAuthCallback() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-black">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    }>
      <OAuthCallbackContent />
    </Suspense>
  );
}
