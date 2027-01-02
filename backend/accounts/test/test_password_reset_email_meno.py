"""E-mail na reset hesla: meno používateľa sa do HTML tela vkladá escapované (nález 410).

Pri registrácii sa znaky ``first_name`` neobmedzujú, takže meno môže niesť aj HTML značky. Bez escapovania by sa také
meno v skutočnom e-maile od Svaply ukázalo ako odkaz alebo obsah v pozdrave. Textová verzia správy sa neescapuje: v
čistom texte by ``&amp;`` bolo vidieť doslova.

Pozdrav sa skladá cez zdieľané ``get_canonical_display_name`` podľa typu účtu (nález 448-A): u osoby ide o meno a
priezvisko, u firmy o aktuálny názov firmy (nie o prípadne zastarané ``first_name``, ktoré sa po premenovaní firmy
ďalej nemusí meniť).
"""

import html
import re
from html.parser import HTMLParser

from django.conf import settings
from django.core import mail
from django.test import TestCase

from accounts.models import User
from accounts.services.password_reset_email import send_password_reset_email

ZNACKA_S_ODKAZOM = '<a href="https://x.sk">klik</a>'
NEBEZPECNE_MENA = (
    ZNACKA_S_ODKAZOM,
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    '"><a href="https://x.sk">klik</a>',
    "<b>tučné</b> & <i>šikmé</i>",
)


class _Rozbor(HTMLParser):
    """Zaznamená začiatočné značky v poradí, v akom sa v tele správy vyskytujú, a ich atribúty."""

    def __init__(self):
        """Pripraví zoznamy značiek, cieľov odkazov a textov pre rozbor jednej správy."""
        super().__init__(convert_charrefs=True)
        self.znacky = []
        self.odkazy = []
        self.texty = []

    def handle_starttag(self, tag, attrs):
        """Zaznamená otváraciu značku a pri odkaze aj hodnotu atribútu href."""
        self.znacky.append(tag)
        if tag == "a":
            self.odkazy.append(dict(attrs).get("href"))

    def handle_data(self, data):
        """Uloží neprázdny úsek textu so zjednotenými medzerami."""
        if data.strip():
            self.texty.append(" ".join(data.split()))


def _rozober(telo: str) -> _Rozbor:
    """Spracuje celé HTML telo a vráti rozbor jeho značiek, odkazov a textov."""
    rozbor = _Rozbor()
    rozbor.feed(telo)
    rozbor.close()
    return rozbor


class ResetEmailMenoTests(TestCase):
    """E-mail s odkazom na reset hesla pre účty s rôznymi menami."""

    def _posli(self, first_name: str, poradie: int = 1):
        """Vytvorí aktívny účet s daným menom, pošle mu e-mail a vráti správu z odchádzajúcej pošty."""
        pouzivatel = User.objects.create_user(
            username=f"meno{poradie}",
            email=f"meno{poradie}@example.com",
            password="StrongPass123",
            first_name=first_name,
            is_verified=True,
        )
        mail.outbox.clear()
        self.assertTrue(send_password_reset_email(user_id=pouzivatel.pk))
        self.assertEqual(len(mail.outbox), 1)
        return mail.outbox[0]

    @staticmethod
    def _html_telo(sprava) -> str:
        """Vráti HTML telo z prvej alternatívy testovacej e-mailovej správy."""
        return sprava.alternatives[0][0]

    def test_znacka_v_mene_sa_v_html_tele_ukaze_ako_text(self):
        """Odkaz v mene neostane odkazom: v tele je jediný odkaz, tlačidlo na reset, a meno je vidieť ako text."""
        sprava = self._posli(ZNACKA_S_ODKAZOM)

        telo = self._html_telo(sprava)
        self.assertNotIn(ZNACKA_S_ODKAZOM, telo)
        self.assertIn("&lt;a href=&quot;https://x.sk&quot;&gt;klik&lt;/a&gt;", telo)
        rozbor = _rozober(telo)
        self.assertEqual(len(rozbor.odkazy), 1, "jediný odkaz v tele je tlačidlo na reset hesla")
        self.assertNotIn("https://x.sk", rozbor.odkazy)
        self.assertIn(f"Ahoj {ZNACKA_S_ODKAZOM},", rozbor.texty)

    def test_nebezpecne_mena_nevyrobia_ziadnu_novu_znacku(self):
        """Pre každé meno so značkami sú v tele rovnaké značky v rovnakom poradí ako pri bežnom mene."""
        ocakavane = _rozober(self._html_telo(self._posli("Jana", poradie=1))).znacky
        for poradie, meno in enumerate(NEBEZPECNE_MENA, start=2):
            with self.subTest(meno=meno):
                rozbor = _rozober(self._html_telo(self._posli(meno, poradie=poradie)))
                self.assertEqual(rozbor.znacky, ocakavane)
                self.assertIn(f"Ahoj {meno},", rozbor.texty)

    def test_ampersand_sa_escapuje_a_v_prehliadaci_je_vidno_povodne_meno(self):
        """Znak ``&`` ide do HTML ako ``&amp;`` a po prečítaní prehliadačom je z neho znova ``&``."""
        telo = self._html_telo(self._posli("Tom & Jerry"))

        self.assertIn("Ahoj Tom &amp; Jerry,", telo)
        self.assertNotIn("Ahoj Tom & Jerry,", telo)
        self.assertIn("Ahoj Tom & Jerry,", _rozober(telo).texty)

    def test_apostrof_v_mene_sa_zobrazi_spravne(self):
        """Meno ako O'Brien sa v tele zobrazí rovnako ako zadané: bez viditeľných kódov znakov a bez dvojitého escapovania."""
        telo = self._html_telo(self._posli("O'Brien"))

        self.assertIn("Ahoj O'Brien,", _rozober(telo).texty)
        self.assertNotIn("&amp;#", telo)

    def test_meno_s_diakritikou_ostane_necitatelne_nezmenene(self):
        """Písmená s diakritikou escapovanie nemení: v tele je meno presne tak, ako bolo zadané."""
        telo = self._html_telo(self._posli("Žofia Ľubická"))

        self.assertIn("Ahoj Žofia Ľubická,", telo)

    def test_bez_mena_plati_pouzivatel(self):
        """Účet bez mena dostane pozdrav „používateľ“ v HTML aj v textovej verzii."""
        sprava = self._posli("")

        self.assertIn("Ahoj používateľ,", sprava.body)
        self.assertIn("Ahoj používateľ,", _rozober(self._html_telo(sprava)).texty)

    def test_textova_verzia_ostava_bez_escapovania(self):
        """V čistom texte nie je čo escapovať: meno je v ňom presne tak, ako bolo zadané."""
        sprava = self._posli(f"Tom & {ZNACKA_S_ODKAZOM}")

        self.assertIn(f"Ahoj Tom & {ZNACKA_S_ODKAZOM},", sprava.body)
        self.assertNotIn("&amp;", sprava.body)
        self.assertNotIn("&lt;", sprava.body)

    def test_odkaz_na_reset_hesla_je_v_oboch_verziach_nezmeneny(self):
        """Escapovanie mena sa odkazu nedotkne: začína adresou frontendu a mení sa len uid a token."""
        sprava = self._posli(ZNACKA_S_ODKAZOM)

        tvar = re.escape(settings.FRONTEND_URL) + r"/reset-password#uid=[A-Za-z0-9_-]+&token=[0-9a-z]+-[0-9a-f]+"
        odkazy = _rozober(self._html_telo(sprava)).odkazy
        self.assertEqual(len(odkazy), 1)
        self.assertRegex(odkazy[0], rf"^{tvar}$")
        self.assertIn(odkazy[0], sprava.body)
        self.assertEqual(html.unescape(odkazy[0]), odkazy[0])


class ResetEmailOsloveniePodlaTypuUctuTests(TestCase):
    """Pozdrav v e-maile na reset hesla podľa typu účtu (nález 448-A)."""

    def _posli_ucet(self, poradie: int, **polia) -> object:
        """Vytvorí aktívny účet so zadanými poliami, pošle mu e-mail a vráti správu z odchádzajúcej pošty."""
        pouzivatel = User.objects.create_user(
            username=f"typ{poradie}",
            email=f"typ{poradie}@example.com",
            password="StrongPass123",
            is_verified=True,
            **polia,
        )
        mail.outbox.clear()
        self.assertTrue(send_password_reset_email(user_id=pouzivatel.pk))
        self.assertEqual(len(mail.outbox), 1)
        return mail.outbox[0]

    def test_osoba_s_priezviskom_dostane_v_pozdrave_cele_meno(self):
        """Osobný účet s menom aj priezviskom dostane v pozdrave oboje, nielen krstné meno."""
        sprava = self._posli_ucet(1, first_name="Ján", last_name="Novák")

        self.assertIn("Ahoj Ján Novák,", sprava.body)

    def test_firma_so_zastaralym_menom_dostane_aktualny_nazov_firmy(self):
        """Firma s neaktuálnym `first_name` (po premenovaní) dostane pozdrav s aktuálnym `company_name`."""
        sprava = self._posli_ucet(
            2,
            user_type="company",
            first_name="Starýnázov",
            company_name="Novýnázov",
        )

        self.assertIn("Ahoj Novýnázov,", sprava.body)
        self.assertNotIn("Starýnázov", sprava.body)

    def test_firma_bez_nazvu_sa_uz_nepozdravi_podla_zvysneho_first_name(self):
        """Firma bez `company_name` dostane záchranný pozdrav, aj keď v `first_name` ostala stará hodnota."""
        sprava = self._posli_ucet(3, user_type="company", first_name="Firma Novák")

        self.assertIn("Ahoj používateľ,", sprava.body)
        self.assertNotIn("Firma Novák", sprava.body)

    def test_firma_bez_akehokolvek_mena_plati_pouzivatel(self):
        """Firma bez `company_name` aj bez `first_name` dostane rovnaký záchranný pozdrav ako osoba bez mena."""
        sprava = self._posli_ucet(4, user_type="company")

        self.assertIn("Ahoj používateľ,", sprava.body)
