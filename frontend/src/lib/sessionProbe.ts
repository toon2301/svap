/**
 * Overenie prihlásenia po neúspešnej obnove relácie (nález 463). Stratu dokazuje len 401 z `/auth/me/`, a to dvakrát
 * po sebe: hneď po chybe môže iná karta ešte len zapisovať nové cookies. Výpadok siete či servera nič nedokazuje.
 */
import axios from 'axios';

export type SessionProbe =
  | { state: 'alive'; headers: unknown }
  | { state: 'lost' }
  | { state: 'unknown' };

/** Odstupy pred prvým a druhým overením v milisekundách. */
const PROBE_DELAYS_MS = [250, 1_500] as const;

export async function probeSession(meUrl: string): Promise<SessionProbe> {
  for (const delayMs of PROBE_DELAYS_MS) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    try {
      const response = await axios.get(meUrl, { withCredentials: true, headers: { Accept: 'application/json' } });
      return response.status === 200 ? { state: 'alive', headers: response.headers } : { state: 'unknown' };
    } catch (error) {
      if ((error as { response?: { status?: number } }).response?.status !== 401) {
        return { state: 'unknown' };
      }
    }
  }
  return { state: 'lost' };
}
