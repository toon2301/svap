'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { motion } from 'framer-motion';
import * as Sentry from '@sentry/nextjs';
import { useLanguage } from '@/contexts/LanguageContext';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

/**
 * Nahlási chybu vykresľovania do Sentry. Chyba zachytená touto hranicou sa inak do Sentry nedostane
 * (nie je „nezachytená“), preto sa o hlásenie stará hranica sama (nález 33). Zlyhanie hlásenia nesmie
 * rozbiť zobrazenie chybovej stránky.
 */
function reportRenderError(error: Error, errorInfo: ErrorInfo): void {
  try {
    Sentry.captureException(error, {
      contexts: { react: { componentStack: errorInfo.componentStack } },
    });
  } catch {
    // Chyba pri hlásení sa ignoruje.
  }
}

type BoundaryTextId = 'title' | 'description' | 'technicalDetails' | 'retry' | 'home';

/**
 * Text chybovej stránky v jazyku rozhrania (nález 176). Hranica je trieda, ktorá hook nepoužije, preto texty berie tento malý
 * funkčný komponent. Hranica je v `layout.tsx` vnútri poskytovateľov, takže jazyk je dostupný; chyba, ktorá zhodí aj poskytovateľov,
 * ide na stránku `global-error` s vlastným výberom jazyka. Tlačidlo Domov používa spoločný kľúč `appError.home`.
 */
function BoundaryText({ id }: { id: BoundaryTextId }) {
  const { t } = useLanguage();
  switch (id) {
    case 'title':
      return <>{t('errorBoundary.title', 'Oops! Niečo sa pokazilo')}</>;
    case 'description':
      return (
        <>
          {t(
            'errorBoundary.description',
            'Došlo k neočakávanej chybe. Skúste obnoviť stránku alebo sa vráťte na hlavnú stránku.',
          )}
        </>
      );
    case 'technicalDetails':
      return <>{t('errorBoundary.technicalDetails', 'Technické detaily (len pre vývojárov)')}</>;
    case 'retry':
      return <>{t('errorBoundary.retry', 'Skúsiť znovu')}</>;
    case 'home':
      return <>{t('appError.home', 'Domov')}</>;
  }
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // Log error to console for debugging
    this.setState({
      error,
      errorInfo,
    });

    reportRenderError(error, errorInfo);
  }

  componentDidUpdate(prevProps: Props) {
    // Reset error state when children change
    if (prevProps.children !== this.props.children && this.state.hasError) {
      this.setState({ hasError: false, error: undefined, errorInfo: undefined });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
          <motion.div
            className="max-w-md w-full space-y-8 bg-white p-10 rounded-xl shadow-lg"
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="text-center">
              {/* Error Icon */}
              <motion.div
                className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              >
                <svg
                  className="h-6 w-6 text-red-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                  />
                </svg>
              </motion.div>

              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                <BoundaryText id="title" />
              </h2>

              <p className="text-gray-600 mb-6">
                <BoundaryText id="description" />
              </p>

              {/* Error Details (len v development mode) */}
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="mb-6 text-left">
                  <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-700">
                    <BoundaryText id="technicalDetails" />
                  </summary>
                  <div className="mt-2 p-4 bg-gray-100 rounded-lg text-xs font-mono text-gray-700 overflow-auto">
                    <div className="mb-2">
                      <strong>Error:</strong> {this.state.error.message}
                    </div>
                    <div className="mb-2">
                      <strong>Stack:</strong>
                      <pre className="whitespace-pre-wrap mt-1">{this.state.error.stack}</pre>
                    </div>
                    {this.state.errorInfo && (
                      <div>
                        <strong>Component Stack:</strong>
                        <pre className="whitespace-pre-wrap mt-1">
                          {this.state.errorInfo.componentStack}
                        </pre>
                      </div>
                    )}
                  </div>
                </details>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <motion.button
                  onClick={this.handleRetry}
                  className="px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <BoundaryText id="retry" />
                </motion.button>

                <motion.button
                  onClick={() => {
                    window.location.href = '/';
                  }}
                  className="px-6 py-3 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <BoundaryText id="home" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
