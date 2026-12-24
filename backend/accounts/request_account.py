"""
Zápis z karty, ktorá ukazuje iný účet, než na ktorý patrí cookie (nález 480).

Karta posiela v hlavičke `X-Svaply-Account` číslo účtu, ktorý zobrazuje. Keď sa v inej karte prihlásil niekto iný,
cookies už patria jemu a zápis z pôvodnej karty by sa vykonal pod ním. Taký zápis server odmietne stavom 409 a karta sa
načíta znova. Hlavička je len poistka proti omylu v prehliadači, nie oprávnenie: totožnosť vždy určuje token. Žiadosť
bez nej sa posudzuje ako doteraz.
"""

from rest_framework.exceptions import APIException
from rest_framework.permissions import SAFE_METHODS

ACCOUNT_HEADER = "HTTP_X_SVAPLY_ACCOUNT"


class AccountMismatch(APIException):
    """Zápis z karty, ktorá zobrazuje iný účet než prihlásený."""

    status_code = 409
    default_detail = "Prihlásenie sa medzitým zmenilo. Stránka sa obnoví."
    default_code = "account_mismatch"


def ensure_request_account(request, user) -> None:
    """Pri zápise s hlavičkou účtu, ktorá nepatrí prihlásenému používateľovi, vyhodí `AccountMismatch`."""
    if request.method in SAFE_METHODS:
        return
    expected = request.META.get(ACCOUNT_HEADER)
    if expected is not None and expected != str(user.pk):
        raise AccountMismatch()
