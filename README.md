# Swaply - Skills Exchange Platform
<!-- dummy -->

Swaply je inovatívna webová platforma, ktorá umožňuje ľuďom vymieňať si zručnosti namiesto platenia. Je to ako "Tinder pre zručnosti" - ty môžeš naučiť niekoho svoju zručnosť a on zase teba svoju.

## 🎯 Cieľová skupina
- **Osoby** - výmena zručností medzi jednotlivcami
- **Firmy** - tréningy a výmena zručností pre zamestnancov
- **Školy** - organizovanie výmenných programov

## 🏗️ Technológie
- **Backend**: Django + Django REST Framework
- **Frontend**: Next.js 14 + TypeScript
- **Database**: PostgreSQL
- **Styling**: Tailwind CSS
- **Cache**: Redis
- **Tasks**: Celery

## 📱 Mobilita
- Progressive Web App (PWA)
- Mobile-first responsive design
- API pripravené pre natívne mobilné aplikácie

## 🚀 Spustenie projektu
```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver

# Frontend
cd frontend
npm install
npm run dev
```

## 🔒 Moderácia profilových fotiek (Google Cloud Vision SafeSearch)

Backend kontroluje nahrávané profilové fotky proti Google Vision SafeSearch.

### Prahy (default)
- adult: POSSIBLE
- violence: LIKELY
- racy: LIKELY

### Lokálne spustenie
1. Vytvor service account v Google Cloud a stiahni JSON kľúč.
2. Nastav env premenné (Windows PowerShell):
   ```powershell
   $env:SAFESEARCH_ENABLED="true"
   $env:SAFESEARCH_FAIL_OPEN="true"
   $env:SAFESEARCH_TIMEOUT="5"
   $env:SAFESEARCH_MIN_ADULT="POSSIBLE"
   $env:SAFESEARCH_MIN_VIOLENCE="LIKELY"
   $env:SAFESEARCH_MIN_RACY="LIKELY"
   $env:GOOGLE_APPLICATION_CREDENTIALS="backend\.secrets\gcp-vision.json"
   ```

### Railway hosting
- V Project → Variables nastav:
  - `SAFESEARCH_ENABLED=true`
  - `SAFESEARCH_FAIL_OPEN=true`
  - `SAFESEARCH_TIMEOUT=5`
  - `SAFESEARCH_MIN_ADULT=POSSIBLE`
  - `SAFESEARCH_MIN_VIOLENCE=LIKELY`
  - `SAFESEARCH_MIN_RACY=LIKELY`
  - `GCP_VISION_SERVICE_ACCOUNT_JSON` = celý JSON kľúč (obsah súboru)

### Testovanie
- Testy preskakujú Vision volanie cez `SAFESEARCH_SKIP_IN_TESTS=True`.

## 👤 Avatary na Railway (S3)

Profilové fotky (avatary) sa v produkcii ukladajú do **S3**. Bez nastavených AWS premenných sa avatar na profile nezobrazí.

### Backend – Railway Variables (backend service)
Nastav v Railway → Project → Variables (pre backend službu):

| Premenná | Popis |
|----------|-------|
| `AWS_ACCESS_KEY_ID` | IAM access key |
| `AWS_SECRET_ACCESS_KEY` | IAM secret |
| `AWS_STORAGE_BUCKET_NAME` | Názov S3 bucketu |
| `AWS_S3_REGION_NAME` | Región, napr. `eu-north-1` |
| `AWS_S3_CUSTOM_DOMAIN` | (voliteľné) CloudFront alebo custom doména |

### S3 bucket – verejné čítanie (po prefixoch)
**Neotváraj celý bucket.** Verejné čítanie (`s3:GetObject`) daj len prefixom, ktoré aplikácia servíruje priamou adresou S3. Všetko ostatné musí ostať súkromné: kód počíta s tým, že priama adresa fotiek portfólia, Nástenky a správ je zablokovaná politikou bucketu a tieto fotky idú cez backend, ktorý najprv skontroluje prístup (komentár v `backend/accounts/feed_serializers.py`).

| Prefix | Obsah | Verejné čítanie | Podľa kódu |
|--------|-------|-----------------|------------|
| `avatars/` | profilové fotky | áno | `accounts/avatar_images.py`; adresu dáva `default_storage.url` bez podpisu (`AWS_QUERYSTRING_AUTH = False` v `swaply/settings_production.py`) |
| `conversation-avatars/` | fotky skupinových konverzácií | áno | `messaging/models.py`; adresa z `default_storage.url` (`messaging/api/user_serialization.py`) |
| `media/offers/` | schválené fotky ponúk | áno | `swaply/tasks/offer_images.py`; adresa je `MEDIA_URL` + kľúč (`messaging/api/offer_share_serialization.py`) |
| `offers/` | staršie fotky ponúk (pole `image`) | áno | `accounts/offer_serializers.py` (`get_images`) a `messaging/api/offer_share_serialization.py` vracajú ich priamu adresu bez podpisu (`image.url`); pozri odsek pod tabuľkou |
| `media/portfolio/` | schválené fotky portfólia | **nie** | idú cez backend (`portfolio/image_file_views.py`) |
| `media/feed/` | schválené fotky Nástenky | **nie** | idú cez backend (`accounts/views/feed_image_files.py`) |
| `uploads/` | nahrané fotky pred kontrolou (ponuky, portfólio, Nástenka) | **nie** | neskontrolovaný obsah; číta ich len worker so svojimi prístupovými údajmi |
| `messages/` | fotky správ a ich náhľady | **nie** | súkromné ACL a podpísané adresy (`messaging/storage.py`), servíruje ich proxy `MessageImageView` |

**Staršie fotky ponúk (`offers/`).** Nové fotky ponúk idú cez `upload-init` do `uploads/` a po kontrole do `media/offers/`. Priame nahratie `skills/<id>/images/` (pole `image`, kľúč `offers/…`) pri nastavenom bucketi nič neuloží a vráti 400 (nález 301), takže nové objekty pod `offers/` nevznikajú. Staršie záznamy s poľom `image` však aplikácia naďalej servíruje priamou adresou a z repozitára nevidno, či ich produkčný bucket obsahuje. Kým pod `offers/` nejaké objekty sú, musí ostať verejný, inak tieto fotky vrátia 403. Zúžiť politiku len na `media/offers/` sa dá až po presune týchto fotiek do `media/offers/`; takáto migrácia zatiaľ nie je naplánovaná. Fotky nahrané touto cestou pred nálezom 282 sa ukladali v pôvodnej podobe, takže mohli niesť polohu GPS a názov súboru vo verejnej adrese; pri rozhodnutí, či má byť `offers/` verejný, to zváž.

V S3 bucket policy pridaj len verejné prefixy:
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": [
      "arn:aws:s3:::TvojBucket/avatars/*",
      "arn:aws:s3:::TvojBucket/conversation-avatars/*",
      "arn:aws:s3:::TvojBucket/offers/*",
      "arn:aws:s3:::TvojBucket/media/offers/*"
    ]
  }]
}
```

Tabuľka vychádza z kódu, nie zo skutočnej politiky produkčného bucketu (tá v repozitári nie je). Po každej zmene politiky over bez prihlásenia a bez podpisu priamu adresu objektu: pod `avatars/`, `conversation-avatars/`, `media/offers/` a `offers/` (ak v ňom sú objekty) musí vrátiť 200, pod `messages/`, `uploads/`, `media/portfolio/` a `media/feed/` musí vrátiť 403.

### Frontend – Railway Variables (frontend service)
Ak používaš iný S3 bucket alebo CloudFront doménu:
- `NEXT_PUBLIC_MEDIA_ORIGIN` – base URL pre media (napr. `https://tvoj-bucket.s3.eu-north-1.amazonaws.com`)
- `NEXT_PUBLIC_BACKEND_ORIGIN` – URL backendu (pre CSP, napr. `https://tvoj-backend.up.railway.app`)

### Diagnostika
Ak sa avatar stále nezobrazuje:
1. Skontroluj v DevTools (Network), či požiadavka na obrázok vracia 200 alebo 403/404.
2. Over v API odpovedi (`/api/auth/me/`), či `avatar_url` obsahuje platnú absolútnu URL (napr. `https://...s3...amazonaws.com/avatars/...`).
3. Over, či sú všetky AWS premenné nastavené na backende.

---

## 🖼️ Obrázky ponúk (S3 uploads/ → Celery → media/)

Pre produkciu (100k+ užívateľov) sa obrázky ponúk nahrávajú **priamo do S3** a spracovanie/moderácia beží **asynchrónne**:

- **Upload (PENDING)**: klient získa presigned POST z backendu a nahrá do `uploads/…`
- **Worker** (Celery):
  - podporuje **HEIC/HEIF** (konverzia → WebP)
  - resize + kompresia
  - SafeSearch moderácia
  - výstup uloží do `media/…` a označí obrázok ako `APPROVED` alebo `REJECTED`

### Dôležité produkčné nastavenie S3 CORS
Bucket musí povoľovať CORS pre frontend origin (kvôli presigned POST). Minimálne:
- Methods: `POST`, `GET`, `HEAD`
- AllowedOrigins: tvoj frontend (napr. `https://*.up.railway.app`)
- AllowedHeaders: `*`

### Celery na Railway
Spusti samostatný worker service (Start Command):
- `celery -A swaply worker -l info`

## 📁 Štruktúra
```
swaply/
├── backend/          # Django API
├── frontend/         # Next.js app
├── shared/           # Spoločné typy/utility
└── docker-compose.yml
```
