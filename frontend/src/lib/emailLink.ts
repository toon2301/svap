/**
 * Údaje z e-mailového odkazu (nález 508). Nový tvar ich nesie vo fragmente (`#token=…`), ktorý prehliadač neposiela
 * serveru, takže sa nedostane do logov ani do hlavičky Referer. Starší tvar ich má v parametri alebo v ceste a musí
 * fungovať ďalej. Fragment sa dá čítať len v prehliadači: volaj z efektu alebo po kliknutí, nie pri vykresľovaní.
 */

/** Parametre fragmentu adresy bez úvodnej mriežky. */
function fragmentParams(): URLSearchParams {
  return new URLSearchParams(window.location.hash.slice(1));
}

/** Token z fragmentu, inak z parametra adresy; `null`, ak chýba. Medzery od e-mailových klientov sa orežú. */
export function readLinkToken(query: { get(name: string): string | null } | null | undefined): string | null {
  return fragmentParams().get('token')?.trim() || query?.get('token')?.trim() || null;
}

/** uid a token obnovy hesla: starší tvar z cesty, nový z fragmentu `#uid=…&token=…`. Chýbajúca časť je prázdny text. */
export function readResetLink(pathUid: string, pathToken: string): { uid: string; token: string } {
  if (pathUid && pathToken) {
    return { uid: pathUid, token: pathToken };
  }
  const params = fragmentParams();
  return { uid: params.get('uid')?.trim() ?? '', token: params.get('token')?.trim() ?? '' };
}
