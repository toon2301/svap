/**
 * Chyba nahrávania fotky ponuky, ktorá nepochádza zo servera (nález 397): neplatná odpoveď prípravy nahrávania,
 * zlyhanie nahrania do úložiska alebo výpadok siete pri ňom. Jej `message` je anglická technická hláška len pre
 * vývojárov, preto ju používateľ nikdy nevidí: toast ukáže preklad `skills.imageUploadFailed`.
 *
 * Označenie je vlastnosť chyby, nie trieda: moduly, ktoré `offerImageUpload` v testoch nahrádzajú, tak o chybe stále
 * vedia.
 */

type OfferImageTransportError = Error & { offerImageTransportError: true };

/** Vytvorí chybu nahrávania fotky ponuky mimo servera; `message` je len pre vývojárov. */
export function createOfferImageTransportError(message: string): Error {
  const error = new Error(message) as OfferImageTransportError;
  error.offerImageTransportError = true;
  return error;
}

/** Je to chyba nahrávania fotky ponuky mimo servera (pozri `createOfferImageTransportError`)? */
export function isOfferImageTransportError(error: unknown): boolean {
  return (error as Partial<OfferImageTransportError> | null | undefined)?.offerImageTransportError === true;
}
