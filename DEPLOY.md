# Déploiement — Cloudflare Workers + Render + Supabase

Ce guide déploie le portfolio avec :
- **Frontend** : Cloudflare Workers (React/Vite, `frontend/`) — Pages possible en alternative
- **Backend** : Render Web Service Docker (Laravel 13, `backend/`)
- **Base de données** : Supabase PostgreSQL
- **Fichiers (CV, médias)** : Supabase Storage (S3-compatible)

> **Important** : Render utilise un disque éphémère. Les uploads doivent aller dans Supabase Storage (`FILESYSTEM_PUBLIC_DRIVER=s3`), sinon ils disparaissent à chaque redéploiement/redémarrage.

---

## 0. Pré-requis

- Repo poussé sur GitHub.
- Domaine géré par Cloudflare (DNS actif).
- Comptes : [Cloudflare](https://dash.cloudflare.com), [Render](https://dashboard.render.com), [Supabase](https://supabase.com/dashboard).
- Pour les commandes locales : PHP 8.4+ et Composer (ou utiliser le shell Render / Docker).

Valeurs à choisir avant de commencer :

| Variable | Exemple |
|---|---|
| Frontend actuel (Workers) | `https://portfolio.kokoujeanpaulklouvi3.workers.dev` |
| Domaine frontend custom (recommandé) | `https://portfolio.ton-domaine.com` |
| URL API Render | `https://portfolio-pjhw.onrender.com` (ou domaine custom) |
| Bucket Supabase Storage | `portfolio` |

---

## 1. Supabase — Base de données

1. **Créer un projet** Supabase (région proche de tes utilisateurs, ex. `eu-west-3`).
2. **Récupérer le mot de passe DB** (Database Settings). Si perdu, le réinitialiser.
3. **Connexion à utiliser** (Dashboard > Connect) :
   - **Recommandé (simple)** : *Session pooler* — port `5432`, host `aws-0-<region>.pooler.supabase.com`, user `postgres.<project-ref>`. Compatible IPv4 et prepared statements.
   - **Alternative perf** : *Transaction pooler* — port `6543` avec `DB_POOLED=true`. Dans ce cas, renseigner aussi `DB_DIRECT_*` (connexion directe port `5432`, host `db.<project-ref>.supabase.co`) car Laravel 13 route les migrations via la connexion directe.
4. **SSL obligatoire** : `DB_SSLMODE=require` (et `DB_DIRECT_SSLMODE=require` si utilisé).

Variables DB (session pooler, recommandé) :

```env
DB_CONNECTION=pgsql
DB_HOST=aws-0-<region>.pooler.supabase.com
DB_PORT=5432
DB_DATABASE=postgres
DB_USERNAME=postgres.<project-ref>
DB_PASSWORD=<mot-de-passe-db>
DB_SSLMODE=require
DB_POOLED=false
```

> Ne commite jamais ces valeurs. Utilise les variables d'environnement Render/Supabase.

---

## 2. Supabase — Storage (médias/CV)

1. **Storage > New bucket** : nom `portfolio`, bucket **Public**.
2. **S3 Access Keys** (Storage > S3 > Access Keys) : créer une clé. Noter `Access key ID` et `Secret access key`.
3. **Récupérer les infos S3** :
   - Endpoint S3 : `https://<project-ref>.supabase.co/storage/v1/s3`
   - Région : la région du projet Supabase (ex. `eu-west-3`)
   - URL publique des objets : `https://<project-ref>.supabase.co/storage/v1/object/public/portfolio`

4. **CORS du bucket** (important pour l'aperçu DOCX côté navigateur). Dans Supabase Storage, configurer CORS pour autoriser l'origine du frontend :

```json
[
  {
    "AllowedOrigins": ["https://portfolio.ton-domaine.com", "http://localhost:5173"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

> Adapte l'origine à ton domaine Cloudflare réel. Sans CORS, les PDF/images s'affichent généralement, mais la conversion DOCX (`fetch` + mammoth) peut échouer.

Variables Storage :

```env
FILESYSTEM_DISK=local
FILESYSTEM_PUBLIC_DRIVER=s3
AWS_ACCESS_KEY_ID=<s3-access-key-id>
AWS_SECRET_ACCESS_KEY=<s3-secret-access-key>
AWS_DEFAULT_REGION=<region-supabase>
AWS_BUCKET=portfolio
AWS_ENDPOINT=https://<project-ref>.supabase.co/storage/v1/s3
AWS_URL=https://<project-ref>.supabase.co/storage/v1/object/public/portfolio
AWS_USE_PATH_STYLE_ENDPOINT=true
```

---

## 3. Backend — Render

Le repo contient déjà `render.yaml` (Blueprint) et `backend/Dockerfile` (Nginx + PHP-FPM, port 8080, healthcheck `/up`).

### 3.1 Créer le service

Option A — **Blueprint** (recommandé) :
1. Render Dashboard > **New > Blueprint**.
2. Sélectionner le repo GitHub.
3. Render détecte `render.yaml`. Vérifier le service `portfolio-api`.
4. Renseigner les variables `sync: false` avant le premier deploy.

Option B — **Web Service manuel** :
- Type : Web Service
- Runtime : Docker
- Root Directory : `backend`
- Dockerfile Path : `./Dockerfile`
- Health Check Path : `/up`
- Region : Frankfurt (ou proche de Supabase)

### 3.2 Variables d'environnement Render

Renseigner au minimum :

```env
APP_NAME="Portfolio API"
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:...                # voir §3.3
APP_URL=https://portfolio-pjhw.onrender.com
APP_LOCALE=fr
LOG_CHANNEL=stderr
LOG_LEVEL=warning

# Supabase DB (session pooler)
DB_CONNECTION=pgsql
DB_HOST=aws-0-<region>.pooler.supabase.com
DB_PORT=5432
DB_DATABASE=postgres
DB_USERNAME=postgres.<project-ref>
DB_PASSWORD=<mot-de-passe-db>
DB_SSLMODE=require
DB_POOLED=false

# Supabase Storage
FILESYSTEM_DISK=local
FILESYSTEM_PUBLIC_DRIVER=s3
AWS_ACCESS_KEY_ID=<...>
AWS_SECRET_ACCESS_KEY=<...>
AWS_DEFAULT_REGION=<region>
AWS_BUCKET=portfolio
AWS_ENDPOINT=https://<project-ref>.supabase.co/storage/v1/s3
AWS_URL=https://<project-ref>.supabase.co/storage/v1/object/public/portfolio
AWS_USE_PATH_STYLE_ENDPOINT=true

# Frontend Cloudflare
FRONTEND_URL=https://portfolio.ton-domaine.com
SANCTUM_STATEFUL_DOMAINS=portfolio.ton-domaine.com

# Sessions/cache/queue en DB (pas de Redis requis)
SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_SECURE_COOKIE=true
CACHE_STORE=database
QUEUE_CONNECTION=database

# Admin initial (pour le seed)
ADMIN_NAME="Ton Nom"
ADMIN_EMAIL=admin@ton-domaine.com
ADMIN_PASSWORD=<mot-de-passe-fort>

# Gmail (optionnel)
GMAIL_ENABLED=false
GMAIL_FALLBACK_TO_MAIL=true
GMAIL_REDIRECT_URL=https://portfolio-pjhw.onrender.com/api/gmail/callback

# Premier déploiement uniquement
RUN_MIGRATIONS=true
RUN_SEEDERS=true
```

### 3.3 Générer `APP_KEY`

En local (dans `backend/`) :

```bash
php artisan key:generate --show
```

Copier la valeur `base64:...` dans la variable Render `APP_KEY`.

### 3.4 Premier déploiement

1. Déployer avec `RUN_MIGRATIONS=true` et `RUN_SEEDERS=true`.
2. Vérifier les logs Render : migrations OK, seed OK, healthcheck `/up` OK.
3. **Après le premier déploiement réussi**, repasser à :

```env
RUN_MIGRATIONS=false
RUN_SEEDERS=false
```

> `RUN_SEEDERS=true` réexécute les seeders à chaque démarrage : à ne laisser actif qu'une seule fois. Les migrations sont idempotentes mais il vaut mieux les lancer explicitement lors des évolutions de schéma.

### 3.5 Migrations lors des prochaines mises à jour

Option simple : mettre temporairement `RUN_MIGRATIONS=true`, déployer, puis remettre `false`.

Option propre : Render Shell / Job ponctuel :

```bash
php artisan migrate --force
```

### 3.6 Domaine custom API (optionnel)

Si tu veux `api.ton-domaine.com` au lieu de `*.onrender.com` :
1. Render > Service > Settings > Custom Domains > ajouter `api.ton-domaine.com`.
2. Cloudflare DNS : ajouter le CNAME indiqué par Render. **Désactiver le proxy Cloudflare** (DNS only / nuage gris) sauf si tu maîtrises la config proxy+Render.
3. Mettre à jour `APP_URL`, `FRONTEND_URL` côté CORS si besoin, et `GMAIL_REDIRECT_URL`.

---

## 4. Frontend — Cloudflare Workers (déploiement actuel)

Le projet contient `frontend/wrangler.jsonc`, qui déclare les assets statiques dans `frontend/dist` avec fallback SPA. **Sans ce fichier, Cloudflare sert le `index.html` source (`/src/main.tsx`) et le navigateur bloque le module avec une erreur de MIME type vide.**

### 4.1 Via le dashboard (Git)

1. Cloudflare Dashboard > **Workers & Pages > Create > Workers > Connect to Git**.
2. Sélectionner le repo GitHub.
3. Configurer le build :

| Paramètre | Valeur |
|---|---|
| Worker name | `portfolio` |
| Production branch | `main` (ou ta branche) |
| Root directory | `frontend` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

4. Variables d'environnement (Build) :

```env
VITE_API_URL=https://portfolio-pjhw.onrender.com/api
VITE_SITE_URL=https://portfolio.kokoujeanpaulklouvi3.workers.dev
NODE_VERSION=22
```

> `VITE_*` est injecté au **build**. Si tu changes l'URL API ou le domaine, relance un déploiement.

### 4.2 Via la CLI

```bash
cd frontend
npx wrangler login   # une seule fois
npm ci
npm run deploy       # build + wrangler deploy
```

### 4.3 SPA routing

`wrangler.jsonc` active le fallback :

```jsonc
"assets": {
  "directory": "./dist",
  "not_found_handling": "single-page-application"
}
```

Les routes React (`/projects/mon-slug`, etc.) fonctionnent donc au refresh direct.

### 4.4 Domaine custom

1. Workers > projet > **Settings > Domains & Routes > Add custom domain**.
2. Cloudflare configure le DNS automatiquement si le domaine est dans le même compte.
3. Activer HTTPS (automatique).

### 4.5 Alternative — Cloudflare Pages

Si tu préfères Pages : **Workers & Pages > Create > Pages > Connect to Git**, root directory `frontend`, build `npm run build`, output `dist`. Le fichier `frontend/public/_redirects` gère alors le fallback SPA.

---

## 5. Cloudflare — DNS / sécurité / cache

1. **SSL/TLS** : mode `Full (strict)` si possible (Render fournit un certificat valide).
2. **Proxy** : 
   - Domaine frontend (Workers/Pages) : géré par Cloudflare.
   - `api` sur Render : laisser **DNS only** sauf besoin spécifique.
3. **Cache Rule** : bypass cache pour `*portfolio-pjhw.onrender.com/api/*` (ou ton domaine API). L'API ne doit pas être cachée par le CDN.
4. **WAF / Rate limiting** (recommandé) : limiter `/api/login`, `/api/contact`, `/api/forgot-password`.
5. **Bot Fight / Security** : ne pas bloquer les requêtes `OPTIONS` (preflight CORS).

---

## 6. CORS / Auth — points à vérifier

Le backend utilise déjà :
- `config/cors.php` : autorise `localhost` + `FRONTEND_URL`.
- Auth par **Bearer token** (Sanctum) stocké côté frontend — pas de cookie cross-site à gérer.
- `bootstrap/app.php` : `trustProxies(at: '*')` pour HTTPS derrière Render.

Vérifications :
- `FRONTEND_URL` Render = origine exacte du frontend (`https://portfolio.ton-domaine.com`, sans slash final).
- `SANCTUM_STATEFUL_DOMAINS` = domaine frontend sans schéma.
- `VITE_API_URL` Workers/Pages = `https://<api>/api`.

---

## 7. Vérifications post-déploiement

- [ ] `https://portfolio-pjhw.onrender.com/up` renvoie 200.
- [ ] `https://portfolio-pjhw.onrender.com/api/profile` renvoie le JSON attendu.
- [ ] Frontend charge et appelle l'API (onglet Network, pas d'erreur CORS).
- [ ] Login admin fonctionne.
- [ ] Upload média/CV fonctionne ; le fichier apparaît dans Supabase Storage.
- [ ] URL du fichier uploadé est publique et charge.
- [ ] Aperçu PDF/DOCX fonctionne sur le frontend.
- [ ] Formulaire contact envoie un e-mail (ou fallback mailer selon config).
- [ ] `sitemap.xml` / `robots.txt` pointent vers le domaine frontend.
- [ ] Refresh sur une route SPA (`/projects/...`) ne renvoie pas 404.

---

## 8. Dépannage rapide

| Symptôme | Cause probable | Correctif |
|---|---|---|
| 502/503 au premier démarrage Render | Build Docker ou boot | Vérifier logs Render, `APP_KEY`, DB accessible. |
| Erreur CORS | `FRONTEND_URL` incorrect | Mettre l'origine exacte, redéployer. |
| 500 sur login/upload | DB ou Storage mal configuré | Vérifier `DB_*`, `AWS_*`, `LOG_CHANNEL=stderr`, logs Render. |
| Upload OK mais fichier perdu après redéploiement | Disque local éphémère | `FILESYSTEM_PUBLIC_DRIVER=s3` + variables AWS Supabase. |
| `Class "League\Flysystem\AwsS3V3\..." not found` | Dépendance S3 absente | `composer require league/flysystem-aws-s3-v3` puis commit lock. |
| DOCX preview en erreur | CORS bucket Supabase | Ajouter origine frontend dans CORS Storage. |
| Mixed content / URL http | Proxy non trusted | `trustProxies` déjà ajouté ; vérifier `APP_URL` en https. |
| Sitemap pointe vers l'API | Ancienne version | Déployer la version avec `SitemapController` basé sur `FRONTEND_URL`. |
| 404 au refresh sur route frontend | Fallback SPA absent | Workers : `wrangler.jsonc` (`not_found_handling`). Pages : `frontend/public/_redirects`. |
| `Failed to load module script ... MIME type of ""` | Le Worker sert les sources, pas `dist/` | Vérifier `wrangler.jsonc` (`assets.directory: ./dist`) et le build `npm run build`. |
| Migrations ne passent pas en pooler 6543 | Transaction pooler | Mettre `DB_POOLED=true` + `DB_DIRECT_*` (port 5432). |

---

## 9. Fichiers modifiés/ajoutés pour ce déploiement

- `backend/config/filesystems.php` — disque `public` configurable S3 via `FILESYSTEM_PUBLIC_DRIVER`.
- `backend/config/database.php` — support pooler Supabase (`DB_POOLED`, `DB_DIRECT_*`).
- `backend/bootstrap/app.php` — `trustProxies('*')`.
- `backend/app/Http/Controllers/SitemapController.php` — URLs basées sur `FRONTEND_URL`.
- `backend/.env.example` — variables Render/Supabase.
- `backend/composer.json` / `composer.lock` — `league/flysystem-aws-s3-v3`.
- `frontend/wrangler.jsonc` — assets statiques `dist` + fallback SPA Workers.
- `frontend/public/_redirects` — fallback SPA pour l'alternative Pages.
- `frontend/.env.production` — `VITE_API_URL` / `VITE_SITE_URL` injectés au build.
- `frontend/.env.example` — variables Vite prod documentées.
- `frontend/package.json` — scripts `deploy` / `cf:preview` (Wrangler).
- `render.yaml` — blueprint Render.
- `DEPLOY.md` — ce guide.
