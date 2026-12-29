"""User a UserProfile – vyčlenené z models.py."""

import re
import unicodedata
import uuid
from itertools import chain

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.contrib.auth.models import UserManager as DjangoUserManager
from django.db import IntegrityError, models, transaction
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from swaply.validators import validate_image_file
from ..authentication_helpers import blacklist_user_tokens, schedule_ws_disconnect
from ..avatar_images import avatar_upload_to
from ..name_normalization import get_canonical_display_name
from .enums import (
    DesktopOnboardingStep,
    MobileOnboardingStatus,
    MobileOnboardingStep,
    SubscriptionTier,
    UserType,
)
from .mfa import decrypt_mfa_secret, encrypt_mfa_secret


class UserQuerySet(models.QuerySet):
    """QuerySet pre User s bezpečnostnou poistkou pri hromadnej deaktivácii.

    Hromadný ``QuerySet.update()`` nevyvolá signály ani prepísaný ``save()`` –
    bez tohto by ostali platné refresh tokeny deaktivovaného účtu a jeho WS
    spojenia by sa neodpojili (nález 349). Prístupový token HTTP aj WS odmietne
    pri čítaní účtu z databázy (nálezy 454 a 492). Jediná dnešná produkčná
    cesta deaktivácie (``anonymize_user``) ide cez ``.save()`` a rieši si to
    sama, toto je poistka pre akékoľvek budúce hromadné
    ``.update(is_active=...)``.

    Nedá sa zachytiť priamy SQL (napr. cez ``RawSQL``/DB klienta mimo ORM) –
    ten žiadny signál ani túto poistku neobíde cez Django vôbec nevyvolá.
    """

    def update(self, **kwargs):
        """Ako ``QuerySet.update()``, ale pri kľúči ``is_active`` navyše
        zamkne dotknuté riadky (``select_for_update`` v ``transaction.atomic``)
        a účtom, ktoré po zápise ostali neaktívne, zneplatní refresh tokeny
        (``blacklist_user_tokens``) a naplánuje odpojenie WS
        (``schedule_ws_disconnect``) – podľa SKUTOČNÉHO výsledného stavu v DB,
        nie podľa tvaru ``kwargs`` (pozri komentáre nižšie)."""

        if "is_active" not in kwargs:
            return super().update(**kwargs)

        if self.query.is_sliced:
            # QuerySet.update() by na `self` zamietol rovnako (kontrola na
            # jeho začiatku) – táto vetva sa tam ale nedostane, lebo
            # update() na `self` priamo nevolá, len si z neho vyberie PK
            # (CodeRabbit, PR #378, 4. kolo). Bez tejto kontroly by sa
            # orezaný queryset potichu zapísal namiesto zamietnutia.
            raise TypeError("Cannot update a query once a slice has been taken.")

        with transaction.atomic():
            # Zamkni riadky PRED update() – bez select_for_update by súbežná
            # transakcia mohla medzi čítaním PK a zápisom zmeniť, ktoré
            # riadky filter zachytáva (nález CodeRabbit/Codex na PR #378).
            pks = list(self.select_for_update().values_list("pk", flat=True))

            # Od tohto miesta sa UPDATE aj spätné čítanie viažu len na
            # pk__in – nie na pôvodný filter zo `self` (napr. is_active=True).
            # Ten po zápise už so zapísanou hodnotou nesedí, takže by sa cez
            # `self`/`locked` znova vykonaný SELECT netrafil do žiadneho
            # riadku a poistka by sa nespustila vôbec (nález Codex na PR #378,
            # 2. kolo). `_default_manager` dá čistý queryset bez tohto rizika,
            # `using(self._db)` zachová prípadný iný DB alias zo `self`.
            affected = self.model._default_manager.using(self._db).filter(pk__in=pks)
            # `affected` je nový queryset bez aliasov/anotácií zo `self` – ak by
            # kwargs obsahoval výraz odkazujúci sa naň (napr. F("alias") z
            # self.alias(...)), update() by ho nevedel vyriešiť (CodeRabbit,
            # PR #378, 3. kolo). Preniesme ich, nech sa dajú v kwargs použiť.
            # Názov kolidujúci s reálnym poľom modelu (platný len na querysete
            # zúženom cez values(), napr. values("pk").annotate(is_active=...))
            # sa pri prenose na `affected` (bez values()) nedá – Django by
            # vyhodil ValueError "conflicts with a field on the model" aj keď
            # ho kwargs vôbec nepoužíva (CodeRabbit, PR #378, 4. kolo, overené
            # na Django 5.2). Taký názov sa preto len vynechá – rovnako, ako
            # keby `self` túto anotáciu nemal (čítanie `affected` nižšie sa
            # vždy viaže na reálne pole, nie je čím ho zatieniť).
            #
            # ZNÁMA ZVYŠKOVÁ MEDZERA (CodeRabbit, PR #378, 5. kolo, bez opravy –
            # R93 Samostatnosť, 0 produkčných volajúcich): ak by kwargs cielene
            # odkazoval na TAKTO vynechaný alias cez F() rovnakého mena (napr.
            # values("pk").annotate(is_active=Value(True)).update(is_active=
            # F("is_active"))), F() by sa po vynechaní vyriešil proti reálnemu
            # poľu namiesto proti anotácii – zápis by "uspel" (rows>0), ale bez
            # zamýšľanej zmeny hodnoty. Systematická oprava (preniesť aj takýto
            # alias pod iným menom a prepísať F() v kwargs, alebo priamo cez
            # query.add_annotation() obísť Djangovu kontrolu) by si vyžiadala
            # prístup k internému API alebo prepis výrazového stromu kwargs –
            # neprimerané pre vstup, ktorý dnes nikto v kóde nevolá.
            if self.query.annotations:
                model_field_names = set(
                    chain.from_iterable(
                        (
                            (field.name, field.attname)
                            if hasattr(field, "attname")
                            else (field.name,)
                        )
                        for field in self.model._meta.get_fields()
                    )
                )
                safe_annotations = {
                    name: expr
                    for name, expr in self.query.annotations.items()
                    if name not in model_field_names
                }
                if safe_annotations:
                    affected = affected.alias(**safe_annotations)
            rows = models.QuerySet.update(affected, **kwargs)

            # kwargs["is_active"] môže byť výraz (Value/Case/F – napr. z
            # bulk_update()), nie doslovný bool, takže sa po UPDATE číta
            # SKUTOČNÝ výsledný stav z DB (nález CodeRabbit/Codex na PR #378).
            for pk in affected.filter(is_active=False).values_list("pk", flat=True):
                blacklist_user_tokens(pk)
                schedule_ws_disconnect(pk)

        # Štandardné QuerySet.update() na konci čistí _result_cache na `self` –
        # tu sa ale zapisuje cez `affected`, nie `self`, takže by prípadný už
        # vyhodnotený (zacachovaný) výsledok na `self` ostal zastaraný
        # (CodeRabbit, PR #378, 2. kolo).
        self._result_cache = None

        return rows


class UserManager(DjangoUserManager.from_queryset(UserQuerySet)):
    """Pomenovaná trieda nad ``UserQuerySet`` (nález 349).

    Výsledok ``from_queryset()`` je anonymná trieda bez stabilnej cesty na
    import – Django ju preto nevie zapísať do migrácie (chyba „Could not
    find manager … Please note that you need to inherit from managers you
    dynamically generated with 'from_queryset()'.“). Pomenovaním triedy tu
    dostane stabilnú cestu ``accounts.models.user.UserManager``.
    """


class User(AbstractUser):
    """Rozšírený User model pre Swaply"""

    email = models.EmailField(_("Email"), unique=True)
    user_type = models.CharField(
        _("Typ používateľa"),
        max_length=20,
        choices=UserType.choices,
        default=UserType.INDIVIDUAL,
    )
    subscription_tier = models.CharField(
        _("Subscription tier"),
        max_length=20,
        choices=SubscriptionTier.choices,
        default=SubscriptionTier.FREE,
        db_index=True,
    )
    phone = models.CharField(_("Telefón"), max_length=15, blank=True)
    phone_visible = models.BooleanField(_("Zobraziť telefón verejne"), default=True)
    contact_email = models.EmailField(_("Kontaktný email"), blank=True)
    contact_email_visible = models.BooleanField(
        _("Zobraziť kontaktný email verejne"), default=True
    )
    bio = models.TextField(_("O mne"), blank=True)
    avatar = models.ImageField(
        _("Profilová fotka"),
        upload_to=avatar_upload_to,
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    location = models.CharField(_("Lokalita"), max_length=25, blank=True)
    district = models.CharField(_("Okres"), max_length=100, blank=True)
    ico = models.CharField(_("IČO"), max_length=14, blank=True)
    ico_visible = models.BooleanField(_("Zobraziť IČO verejne"), default=True)
    job_title = models.CharField(_("Profesia"), max_length=100, blank=True)
    job_title_visible = models.BooleanField(
        _("Zobraziť profesiu verejne"), default=True
    )

    # Pre firmy
    company_name = models.CharField(_("Názov firmy"), max_length=100, blank=True)
    website = models.URLField(_("Webstránka"), blank=True)
    additional_websites = models.JSONField(
        _("Dodatočné webstránky"), default=list, blank=True
    )

    # Sociálne siete
    linkedin = models.URLField(_("LinkedIn"), blank=True)
    facebook = models.URLField(_("Facebook"), blank=True)
    instagram = models.URLField(_("Instagram"), blank=True)
    youtube = models.URLField(_("YouTube"), blank=True)
    whatsapp = models.CharField(_("WhatsApp"), max_length=64, blank=True)

    # Nastavenia
    is_verified = models.BooleanField(_("Overený"), default=False)
    is_public = models.BooleanField(_("Verejný profil"), default=True)
    mobile_onboarding_status = models.CharField(
        _("Mobile onboarding status"),
        max_length=20,
        choices=MobileOnboardingStatus.choices,
        default=MobileOnboardingStatus.IN_PROGRESS,
    )
    mobile_onboarding_step = models.CharField(
        _("Mobile onboarding step"),
        max_length=20,
        choices=MobileOnboardingStep.choices,
        default=MobileOnboardingStep.HOME,
    )
    desktop_onboarding_status = models.CharField(
        _("Desktop onboarding status"),
        max_length=20,
        choices=MobileOnboardingStatus.choices,
        default=MobileOnboardingStatus.IN_PROGRESS,
    )
    desktop_onboarding_step = models.CharField(
        _("Desktop onboarding step"),
        max_length=20,
        choices=DesktopOnboardingStep.choices,
        default=DesktopOnboardingStep.NAVIGATION,
    )
    mobile_card_flip_hint_own_completed = models.BooleanField(
        _("Mobile card flip hint own completed"),
        default=False,
    )
    mobile_card_flip_hint_foreign_completed = models.BooleanField(
        _("Mobile card flip hint foreign completed"),
        default=False,
    )
    desktop_card_flip_hint_own_completed = models.BooleanField(
        _("Desktop card flip hint own completed"),
        default=False,
    )
    desktop_card_flip_hint_foreign_completed = models.BooleanField(
        _("Desktop card flip hint foreign completed"),
        default=False,
    )
    # Flag označujúci, že používateľ manuálne upravil meno/priezvisko cez profil
    # Ak je True, OAuth prihlásenie neprepíše meno z Google účtu
    name_modified_by_user = models.BooleanField(
        _("Meno upravené používateľom"), default=False
    )
    # URL slug pre verejný profil (napr. meno.priezvisko-1)
    # null=True kvôli existujúcim záznamom – unikátnosť platí len pre neprázdne slugy
    slug = models.SlugField(
        _("URL slug"), max_length=150, unique=True, blank=True, null=True
    )

    # Kategória odstránená

    # Timestamps
    created_at = models.DateTimeField(_("Vytvorené"), auto_now_add=True)
    updated_at = models.DateTimeField(_("Aktualizované"), auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    objects = UserManager()

    class Meta:
        verbose_name = _("Používateľ")
        verbose_name_plural = _("Používatelia")

    def __str__(self):
        """Meno na zobrazenie: meno osoby alebo názov firmy, inak `username`."""
        if self.user_type == UserType.INDIVIDUAL:
            name = f"{self.first_name} {self.last_name}".strip()
            return name if name else self.username
        return self.company_name or self.username

    @property
    def display_name(self):
        """Vráti zobrazovací názov používateľa."""
        return get_canonical_display_name(
            user_type=self.user_type,
            first_name=self.first_name,
            last_name=self.last_name,
            company_name=self.company_name,
            username=self.username,
        )

    @property
    def profile_completeness(self):
        """Vypočíta kompletnosť profilu v percentách"""
        fields = ["email", "bio", "avatar", "location"]

        if self.user_type == UserType.COMPANY:
            fields.extend(["company_name", "website"])

        completed_fields = sum(1 for field in fields if getattr(self, field))
        total_fields = len(fields)

        return int((completed_fields / total_fields) * 100)

    def _generate_base_slug(self) -> str:
        """
        Vygeneruje základný slug z display_name alebo username.
        - malé písmená
        - odstránená diakritika
        - povolené znaky: a-z, 0-9, bodka, pomlčka
        """
        name = self.display_name or self.username or ""
        if not name:
            name = str(self.pk or uuid.uuid4())

        # Odstrániť diakritiku
        normalized = unicodedata.normalize("NFKD", name)
        ascii_str = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")
        value = ascii_str.lower()

        # Medzery -> bodky
        value = re.sub(r"\s+", ".", value)
        # Povolené len a-z, 0-9, bodka, pomlčka
        value = re.sub(r"[^a-z0-9\.-]+", "", value)
        # Zhluk bodiek/pomlčiek zjednotiť
        value = re.sub(r"\.{2,}", ".", value)
        value = re.sub(r"-{2,}", "-", value)
        # Odstrániť bodky/pomlčky na kraji
        value = value.strip(".-")

        return value or "user"

    def ensure_slug(self, *, commit: bool = False, force_update: bool = False) -> None:
        """
        Zabezpečí, že používateľ má jedinečný slug.
        - Slug sa generuje len ak ešte neexistuje (stabilita URL).
        - Pri kolízii pridáva -1, -2, -3, ...
        - Ak force_update=True, slug sa aktualizuje aj keď už existuje.
        """
        if self.slug and not force_update:
            return

        base = self._generate_base_slug()
        slug = base
        idx = 1
        UserModel = type(self)

        while UserModel.objects.filter(slug=slug).exclude(pk=self.pk).exists():
            slug = f"{base}-{idx}"
            idx += 1
            if idx > 50:
                # Fallback v extrémnom prípade kolízií
                slug = f"user-{self.pk or uuid.uuid4().hex[:8]}"
                break

        self.slug = slug
        if commit and self.pk:
            UserModel.objects.filter(pk=self.pk).update(slug=slug)

    def save(self, *args, **kwargs):
        """
        Pri prvom uložení používateľa vygeneruje slug, ak chýba.
        Ak sa zmení meno (first_name, last_name alebo company_name), slug sa automaticky aktualizuje.
        """
        update_fields = kwargs.get("update_fields")
        update_fields_set = set(update_fields) if update_fields is not None else None
        slug_source_fields = {
            "first_name",
            "last_name",
            "company_name",
            "user_type",
            "username",
        }

        # Ak už existuje v DB a menia sa slug-sensitive polia, načítame starý objekt.
        old_instance = None
        should_compare_display_name = bool(
            self.pk
            and self.slug
            and (
                update_fields_set is None
                or bool(update_fields_set & slug_source_fields)
            )
        )
        if should_compare_display_name:
            try:
                old_instance = type(self).objects.get(pk=self.pk)
            except type(self).DoesNotExist:
                pass

        # Ak nemáme slug, vygenerujeme ho
        slug_changed = False
        if not self.slug:
            self.ensure_slug(commit=False)
            slug_changed = True
        # Ak sa zmenilo meno (používame display_name, ktorý pokrýva oba typy účtov), aktualizujeme slug
        elif old_instance:
            old_display_name = old_instance.display_name
            new_display_name = self.display_name
            if old_display_name != new_display_name:
                # Meno sa zmenilo - aktualizujeme slug
                self.ensure_slug(commit=False, force_update=True)
                slug_changed = True

        # Ak update_fields je nastavené a slug sa zmenil, pridaj slug do update_fields
        # aby sa predišlo INSERT namiesto UPDATE na deferred objektoch
        if update_fields_set is not None and slug_changed:
            kwargs["update_fields"] = list(update_fields_set | {"slug"})

        self._save_with_slug_retry(args, kwargs)

    def _save_with_slug_retry(self, args, kwargs, attempts: int = 3):
        """
        Uloží objekt s retry pri slug UniqueConstraint kolízii (race medzi súbežnými
        registráciami, ktoré vygenerujú rovnaký slug kandidát).

        Každý pokus beží vo vlastnom savepointe (transaction.atomic), aby
        IntegrityError neabortoval prípadnú vonkajšiu transakciu. Iné integrity
        chyby (email/username) sa nepovažujú za slug kolíziu a propagujú sa hneď.
        """
        for attempt in range(attempts):
            try:
                with transaction.atomic():
                    super().save(*args, **kwargs)
                return
            except IntegrityError:
                is_last = attempt == attempts - 1
                slug_taken = (
                    type(self)
                    .objects.filter(slug=self.slug)
                    .exclude(pk=self.pk)
                    .exists()
                )
                if is_last or not slug_taken:
                    raise
                # Regeneruj slug s náhodným suffixom – rozbi deterministickú kolíziu
                # (ensure_slug by pri súbežnosti mohol vygenerovať ten istý base-N).
                self.slug = f"{self._generate_base_slug()}-{uuid.uuid4().hex[:6]}"
                if kwargs.get("update_fields") is not None:
                    kwargs["update_fields"] = list(
                        set(kwargs["update_fields"]) | {"slug"}
                    )


class UserProfile(models.Model):
    """Rozšírené informácie o používateľovi"""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")

    # Preferencie
    preferred_communication = models.CharField(
        _("Preferovaná komunikácia"),
        max_length=20,
        choices=[
            ("online", _("Online")),
            ("offline", _("Osobne")),
            ("both", _("Oboje")),
        ],
        default="both",
    )

    # Notifikácie
    # in_app_notifications riadi vytváranie in-app notifikácií (badge/feed/WS).
    # Push notifikácie riadi samostatný push_notifications toggle.
    in_app_notifications = models.BooleanField(_("In-app notifikácie"), default=True)
    push_notifications = models.BooleanField(_("Push notifikácie"), default=True)
    # Kategórie upozornení (nález 321): každú sa dá vypnúť zvlášť a všetky sú
    # predvolene zapnuté. Vypnutá kategória znamená, že upozornenie jej typov sa
    # vôbec neuloží (rovnako ako pri in_app_notifications).
    notify_likes = models.BooleanField(_("Upozornenia: Páči sa mi to"), default=True)
    notify_comment_likes = models.BooleanField(
        _("Upozornenia: Páči sa mi to pre komentáre"), default=True
    )
    notify_comments = models.BooleanField(_("Upozornenia: Komentáre"), default=True)
    notify_tags_and_shares = models.BooleanField(
        _("Upozornenia: Označenia a zdieľania"), default=True
    )
    notify_skill_requests = models.BooleanField(
        _("Upozornenia: Žiadosť o zručnosť"), default=True
    )

    # Súkromie
    show_email = models.BooleanField(_("Zobraziť email"), default=False)
    show_phone = models.BooleanField(_("Zobraziť telefón"), default=False)

    # 2FA (mfa_secret môže byť zašifrovaný Fernetom – potrebuje väčší max_length)
    mfa_enabled = models.BooleanField(_("Zapnuté 2FA"), default=False)
    mfa_secret = models.CharField(
        _("2FA TOTP secret"), max_length=255, blank=True, default=""
    )

    created_at = models.DateTimeField(_("Vytvorené"), auto_now_add=True)
    updated_at = models.DateTimeField(_("Aktualizované"), auto_now=True)

    class Meta:
        verbose_name = _("Profil používateľa")
        verbose_name_plural = _("Profily používateľov")

    def __str__(self):
        """Textový popis profilu so zobrazovaným menom účtu."""
        return f"Profil {self.user.display_name}"

    def save(self, *args, **kwargs):
        """Pred uložením zašifruje `mfa_secret`, ak je nastavený šifrovací kľúč."""
        # Pri zápise uložíme mfa_secret zašifrovaný (ak je kľúč nastavený)
        if self.mfa_secret:
            self.mfa_secret = encrypt_mfa_secret(decrypt_mfa_secret(self.mfa_secret))
        super().save(*args, **kwargs)
