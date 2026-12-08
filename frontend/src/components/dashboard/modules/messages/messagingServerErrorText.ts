/**
 * Text chyby servera pre správy (nález 385, časť 5D): logika, ktorú používa `getMessagingErrorMessage`
 * v `messagingApi.ts` (súbor nad 500 riadkov, preto sa v ňom mení len volanie tejto funkcie, rozhodnutie R111).
 *
 * Server pošle k textu `error` aj kód `error_code` (pri texte s číslom aj `error_params`, napr. najviac účastníkov
 * skupiny), a to aj pri obmedzení počtu požiadaviek (429). Poradie: preklad kódu v jazyku rozhrania, inak text zo servera,
 * inak `null`; volajúci vtedy použije záložný text svojej akcie. Zdroje textu a ich poradie (`error`, potom `detail`
 * a `message`) určuje `getApiErrorMessage`, rovnako ako inde v aplikácii.
 *
 * Technickú anglickú vetu knižnice axios („Network Error“, „Request failed with status code 404“) nezobrazí: server buď
 * neodpovedal (výpadok siete), alebo odpovedal bez použiteľného textu (odpoveď brány, 404 bez tela), a vtedy používateľ
 * dostane záložný text v jazyku rozhrania (nálezy 306 a 412). Obyčajná chyba s vlastným textom z kódu (`new Error('…')`)
 * sa zobrazí ako doteraz.
 */

import { getApiErrorMessage } from '@/lib/apiError';

/** Text chyby servera pre správy: preklad kódu, inak text zo servera; bez použiteľného textu `null`. */
export function messagingServerErrorText(err: unknown): string | null {
  const text = getApiErrorMessage(err, '');
  return text === '' ? null : text;
}
