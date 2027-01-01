'use client';

import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { useRouter, useParams } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';
import { resetPasswordServerErrors } from '@/lib/resetPasswordErrors';
import { readResetLink } from '@/lib/emailLink';
import { postPasswordReset, postResetLinkCheck } from '@/lib/emailLinkApi';
import { useReloadOnHashChange } from '@/hooks/useReloadOnHashChange';
import { logClientError } from '@/utils/clientLogging';

// Lazy load particle efekt
const ParticlesBackground = lazy(() => import('../../../../components/ParticlesBackground'));

interface ResetPasswordData {
  password: string;
  confirmPassword: string;
}

/**
 * Chyba formulára. Vlastná chyba je kód a jej text sa prekladá až pri vykresľovaní, takže sa po zmene jazyka preloží aj už zobrazená chyba
 * (jazyk sa na tejto stránke môže zmeniť až po načítaní, keď ho určí poloha podľa IP adresy); hláška zo servera je hotový text, preložený
 * podľa kódu zo servera v čase odpovede (nález 385). Pripomienka CodeRabbitu k PR #350.
 */
type FormErrorCode =
  | 'passwordRequired'
  | 'passwordMinLength'
  | 'passwordComplexity'
  | 'confirmPasswordRequired'
  | 'passwordsDoNotMatch'
  | 'resetFailed'
  | 'resetFailedTryAgain'
  | 'tooManyRequests';

type FormError = { code: FormErrorCode } | { message: string };

interface ResetPasswordErrors {
  general?: FormError;
  password?: FormError;
  confirmPassword?: FormError;
}

/** Hláška zo servera (neprázdny text) ako chyba formulára; iná hodnota nie je chyba. */
function serverMessage(value: unknown): FormError | undefined {
  return typeof value === 'string' && value ? { message: value } : undefined;
}

/**
 * Dôvod, prečo odkaz na zmenu hesla nejde použiť. V stave je kód, nie text: overenie odkazu beží raz pri otvorení stránky
 * a text sa prekladá až pri vykresľovaní, takže ho nemusí poznať efekt (nález 176).
 */
type LinkErrorCode = 'tokenInvalid' | 'verifyFailed' | 'invalidLink';

export default function ResetPasswordClient() {
  const router = useRouter();
  const params = useParams();
  const { t } = useLanguage();

  const pickParam = (value: unknown): string => {
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
    return '';
  };

  // Starší tvar odkazu má uid a token v ceste; nový (`/reset-password#uid=…&token=…`) vo fragmente (nález 508).
  const pathUid = pickParam((params as Record<string, unknown> | null)?.uidb64);
  const pathToken = pickParam((params as Record<string, unknown> | null)?.token);
  const linkRef = useRef({ uid: '', token: '' });
  useReloadOnHashChange();

  const [formData, setFormData] = useState<ResetPasswordData>({
    password: '',
    confirmPassword: ''
  });
  
  const [errors, setErrors] = useState<ResetPasswordErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isValidating, setIsValidating] = useState(true);
  const [validationError, setValidationError] = useState<LinkErrorCode | null>(null);

  useEffect(() => {
    const { uid, token } = readResetLink(pathUid, pathToken);
    linkRef.current = { uid, token };

    const validateToken = async () => {
      try {
        const response = await postResetLinkCheck(uid, token);
        if (response.data.valid) {
          setIsValidating(false);
        } else {
          setValidationError('tokenInvalid');
          setIsValidating(false);
        }
      } catch (error) {
        setValidationError('verifyFailed');
        setIsValidating(false);
      }
    };

    if (uid && token) {
      validateToken();
    } else {
      setValidationError('invalidLink');
      setIsValidating(false);
    }
  }, [pathUid, pathToken]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Vymaž chybu pre toto pole
    if (errors[name as keyof ResetPasswordErrors]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined
      }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: ResetPasswordErrors = {};

    if (!formData.password) {
      newErrors.password = { code: 'passwordRequired' };
    } else if (formData.password.length < 8) {
      newErrors.password = { code: 'passwordMinLength' };
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = { code: 'passwordComplexity' };
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = { code: 'confirmPasswordRequired' };
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = { code: 'passwordsDoNotMatch' };
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const { uid, token } = linkRef.current;
      const response = await postPasswordReset(uid, token, formData.password, formData.confirmPassword);

      if (response.status === 200) {
        setIsSuccess(true);
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    } catch (error: any) {
      logClientError('Reset password error', error);
      
      if (error.response?.data?.errors) {
        const apiErrors = error.response.data.errors;
        setErrors({
          general: serverMessage(apiErrors.non_field_errors?.[0]) ?? { code: 'resetFailed' },
          password: serverMessage(apiErrors.password?.[0]),
          confirmPassword: serverMessage(apiErrors.confirm_password?.[0])
        });
      } else if (error.response?.status === 429) {
        setErrors({ general: { code: 'tooManyRequests' } });
      } else {
        // Dôvod zo servera (zamietnuté heslo, vypršaný odkaz), inak všeobecná chyba stránky (nález 393)
        const fromServer = resetPasswordServerErrors(error);
        setErrors(
          fromServer
            ? {
                general: { message: fromServer.general },
                ...(fromServer.password ? { password: { message: fromServer.password } } : {}),
              }
            : { general: { code: 'resetFailedTryAgain' } },
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  /** Text dôvodu neplatného odkazu v jazyku rozhrania. */
  const linkErrorText = (code: LinkErrorCode): string => {
    switch (code) {
      case 'tokenInvalid':
        return t('auth.resetTokenInvalid', 'Token je neplatný alebo expiroval');
      case 'verifyFailed':
        return t('auth.resetTokenVerifyFailed', 'Chyba pri overovaní tokenu');
      default:
        return t('auth.resetInvalidLink', 'Neplatný odkaz');
    }
  };

  /** Text chyby formulára v jazyku rozhrania; hláška zo servera sa ukáže bez zmeny. */
  const formErrorText = (error: FormError): string => {
    if ('message' in error) return error.message;
    switch (error.code) {
      case 'passwordRequired':
        return t('auth.passwordRequired', 'Heslo je povinné');
      case 'passwordMinLength':
        return t('auth.passwordMinLength', 'Heslo musí mať aspoň 8 znakov');
      case 'passwordComplexity':
        return t('auth.passwordComplexity', 'Heslo musí obsahovať veľké písmeno, malé písmeno a číslo');
      case 'confirmPasswordRequired':
        return t('auth.confirmPasswordRequired', 'Potvrdenie hesla je povinné');
      case 'passwordsDoNotMatch':
        return t('auth.passwordsDoNotMatch', 'Heslá sa nezhodujú');
      case 'resetFailed':
        return t('auth.resetFailed', 'Chyba pri zmene hesla');
      case 'resetFailedTryAgain':
        return t('auth.resetFailedTryAgain', 'Chyba pri zmene hesla. Skúste to znovu.');
      case 'tooManyRequests':
        return t('auth.tooManyRequests', 'Príliš veľa pokusov. Skúste to o chvíľu.');
    }
  };

  if (isValidating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('auth.resetValidating', 'Overujem token...')}</p>
        </div>
      </div>
    );
  }

  if (validationError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">{t('auth.resetInvalidLink', 'Neplatný odkaz')}</h1>
          <p className="text-gray-600 mb-6">{linkErrorText(validationError)}</p>
          <button
            onClick={() => router.push('/forgot-password')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {t('auth.resetRequestNewLink', 'Požiadať o nový odkaz')}
          </button>
        </div>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Suspense fallback={<div>{t('common.loading', 'Načítavam...')}</div>}>
          <ParticlesBackground />
        </Suspense>
        <div className="relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-white p-8 rounded-2xl shadow-xl max-w-md mx-4"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-green-500 text-6xl mb-4"
            >
              ✅
            </motion.div>
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="text-2xl font-bold text-gray-900 mb-4"
            >
              {t('auth.resetSuccessTitle', 'Heslo úspešne zmenené!')}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="text-gray-600 mb-6"
            >
              {t('auth.resetSuccessMessage', 'Vaše heslo bolo úspešne zmenené. Budete presmerovaní na prihlasovaciu stránku.')}
            </motion.p>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.8 }}
              className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"
            ></motion.div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Suspense fallback={<div>{t('common.loading', 'Načítavam...')}</div>}>
        <ParticlesBackground />
      </Suspense>
      <div className="relative z-10 w-full max-w-md mx-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white p-8 rounded-2xl shadow-xl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-center mb-8"
          >
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {t('auth.resetTitle', 'Zmena hesla')}
            </h1>
            <p className="text-gray-600">
              {t('auth.resetSubtitle', 'Zadajte nové heslo pre váš účet')}
            </p>
          </motion.div>

          {errors.general && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 error-alert-modern"
            >
              <p className="text-sm">{formErrorText(errors.general)}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                {t('auth.newPassword', 'Nové heslo')}
              </label>
              {/* Výslovné farby polí: stránka je len svetlá a bez nich ich WebKit kreslí podľa systému (nález 320). */}
              <input
                type="password"
                id="password"
                name="password"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? 'password-error' : undefined}
                value={formData.password}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors ${
                  errors.password ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-white'
                }`}
                placeholder={t('auth.newPasswordPlaceholder', 'Zadajte nové heslo')}
                disabled={isLoading}
              />
              {errors.password && (
                <p id="password-error" className="mt-1 text-sm text-red-600">{formErrorText(errors.password)}</p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                {t('auth.confirmPassword', 'Potvrdenie hesla')}
              </label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                aria-invalid={errors.confirmPassword ? true : undefined}
                aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors ${
                  errors.confirmPassword ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-white'
                }`}
                placeholder={t('auth.confirmNewPasswordPlaceholder', 'Potvrďte nové heslo')}
                disabled={isLoading}
              />
              {errors.confirmPassword && (
                <p id="confirmPassword-error" className="mt-1 text-sm text-red-600">{formErrorText(errors.confirmPassword)}</p>
              )}
            </motion.div>

            <motion.button
              type="submit"
              disabled={isLoading}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="w-full py-3 px-4 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  {t('auth.resetSubmitting', 'Mením heslo...')}
                </div>
              ) : (
                t('auth.resetSubmit', 'Zmeniť heslo')
              )}
            </motion.button>
          </form>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="mt-6 text-center"
          >
            <button
              onClick={() => router.push('/login')}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
            >
              {t('auth.backToLogin', 'Späť na prihlásenie')}
            </button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
