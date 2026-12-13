# portfolio

Portfolio personnel avec CMS d'administration : API Laravel 13 + Sanctum, frontend React 19 / TypeScript / Vite, PostgreSQL, notifications par Gmail API.

## Démarrage

```bash
docker compose up --build
```

Le frontend est sur `http://localhost:5173`, l'API sur `http://localhost:8000/api`.

## Déploiement (production)

Voir [DEPLOY.md](DEPLOY.md) : Cloudflare Pages (frontend), Render (API Docker), Supabase (PostgreSQL + Storage).

Initialisation de la base (une fois) :

```bash
docker compose exec backend php artisan migrate --seed
```

Les identifiants du seeder sont lus depuis `ADMIN_EMAIL` / `ADMIN_PASSWORD` (voir `backend/.env.example`). En production, `ADMIN_PASSWORD` est obligatoire.

## Gmail API (notifications et messagerie)

Les e-mails suivants passent par l'API REST officielle de Gmail (OAuth 2.0) :

- notification à l'administrateur lors d'un nouveau message de contact ;
- réponses envoyées depuis la boîte de réception de l'administration ;
- lien de réinitialisation de mot de passe ;
- e-mail de test depuis les paramètres ou `php artisan gmail:test`.

Si Gmail n'est pas configuré ou échoue, le mailer Laravel prend automatiquement le relais (log en local, SMTP en production). Ce comportement est contrôlé par `GMAIL_FALLBACK_TO_MAIL`.

### Obtenir un refresh token

1. Dans Google Cloud Console : créer un projet et activer **Gmail API**.
2. Configurer l'écran de consentement OAuth, ajouter le scope `https://www.googleapis.com/auth/gmail.send` et votre adresse Gmail comme utilisateur test.
3. Créer des identifiants OAuth (client ID / secret).
4. Générer un refresh token avec le [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground) en autorisant le scope `gmail.send`, puis récupérer le `refresh_token` lors de l'échange du code.
5. Renseigner dans `backend/.env` :

```dotenv
GMAIL_ENABLED=true
GMAIL_CLIENT_ID=...
GMAIL_CLIENT_SECRET=...
GMAIL_REFRESH_TOKEN=...
GMAIL_FROM_ADDRESS=votre-adresse@gmail.com
GMAIL_FROM_NAME="Mon Portfolio"
GMAIL_ADMIN_EMAIL=vous@gmail.com
FRONTEND_URL=http://localhost:5173
```

`GMAIL_FROM_ADDRESS` doit être une adresse du compte Gmail (ou un alias vérifié), sinon Gmail rejetera l'envoi.

### Vérifier

```bash
php artisan gmail:test --to=vous@gmail.com
```

Depuis l'admin : **Paramètres → Notifications Gmail** affiche l'état des identifiants et permet d'envoyer un e-mail de test.

## Administration : messagerie, notifications et recherche

- **Messagerie** : `/klouviAdmin/messages` affiche une vraie interface de discussion (conversations à gauche, bulles à droite). Le champ en bas de la conversation envoie la réponse par e-mail via Gmail ; `Entrée` envoie, `Maj+Entrée` insère un retour à la ligne. L'historique des réponses est conservé dans la base.
- **Cloche de notifications** : elle charge les vrais messages non lus (`GET /api/klouviAdmin/notifications`, actualisation toutes les 30 s), affiche le compteur et ouvre directement la conversation correspondante. Un clic marque le message comme lu, retire la notification de la liste et fait baisser le badge immédiatement. Le badge est aussi affiché dans le menu « Messages ».
- **Recherche globale** : la barre du header (raccourci `Ctrl/Cmd + K`) interroge `GET /api/klouviAdmin/search` et recherche dans les projets, articles, messages, compétences, expériences, formations, certifications, médias, CV et paramètres. Chaque résultat ouvre sa page d'administration, y compris les fiches de détail.
- **Tableau de bord** : le graphe des visites utilise une aire dégradée avec tooltip sombre, ligne de moyenne et indicateurs intégrés (total, moyenne/journalier, meilleur jour). L'animation Recharts est désactivée pour éviter les erreurs `removeChild` lors de la navigation.
- **Stabilité du DOM** : l'interface est marquée `lang="fr" translate="no"` (meta `google: notranslate`) pour empêcher la traduction automatique du navigateur de modifier les nœuds texte et de provoquer des `NotFoundError: removeChild`. Un périmètre d'erreur global permet de relancer proprement l'interface si une extension modifie quand même le DOM.
- **Top 5 des articles** : le classement ne dépend plus d’une visite préalable. S’il n’y a pas encore assez de vues enregistrées, les derniers articles publiés complètent la liste (avec mention explicite). Les articles supprimés ou en brouillon sont exclus, et chaque entrée ouvre directement l’article.
- **Page publique /articles** : les filtres vides ne sont plus envoyés au backend (`URLSearchParams` transformait `undefined` en chaîne, ce qui masquait tous les articles). Le backend ignore aussi ces valeurs, trie par `COALESCE(published_at, created_at)` et la pagination est fonctionnelle.

## Site public : animations et lecture

- **Animations au défilement** : chaque section et chaque carte du site public (accueil, projets, articles, formations, certifications, médias, contact et pages de détail) se révèle progressivement avec un léger effet en cascade. Une barre de progression du défilement reste fixée en haut, le retour en haut est animé et les transitions respectent `prefers-reduced-motion`.
- **Lecture des projets et articles** : dans les listes publiques (accueil et `/projects`), toute la carte projet est cliquable (« Lire le projet »), comme pour les articles, tout en gardant les liens GitHub/démo actifs. La carte reprend des détails inspirés de l'admin (étoile vedette, catégorie, date). Les fiches `/projects/:slug` et `/articles/:slug` utilisent une mise en page éditoriale (en-tête en dégradé, cartes de lecture, colonne latérale pour la stack ou le sommaire, galerie agrandissable). L'article garde ses titres ancrés, ses blocs de code sombres et son bouton « copier le lien ». Aucun classement n'est affiché sur le site public : le top 5 reste réservé au tableau de bord administrateur.
- **Certificats, médias et CV en modal** : la section Certifications de l'accueil et la page `/certifications` utilisent la même lectrice centrée que la page `/media`. Le CV (boutons du header et du hero, ainsi que l'aperçu admin) utilise aussi cette lectrice, avec aperçu PDF plein écran, téléchargement et ouverture dans un nouvel onglet. Cliquer une carte ouvre une fenêtre soignée (fond flouté, animation douce, image ou PDF agrandi, métadonnées et actions), avec navigation précédent/suivant au clavier. Plus de navigation vers une page de détail depuis ces listes.
- **Lecture DOCX** : les fichiers `.docx` sont convertis localement en HTML avec `mammoth` (dans les deux lectrices), sans dépendre d’un service externe ni d’une URL HTTPS publique. Si la conversion échoue, des boutons Ouvrir/Télécharger prennent le relais.
- **Partage piloté par l’admin** : le réglage « Autorisation de partage » (`share_buttons_enabled`) dans `Paramètres` affiche ou masque tous les boutons de partage. Une icône apparaît au survol des cartes de projet, d'article, de certification et de média (accueil et pages de liste), et reste visible dans les modales de lecture. Le partage natif est utilisé quand le navigateur le supporte, sinon le lien est copié (avec repli sur les anciens navigateurs). Les liens de certification et de média pointent vers `#certification-<id>` / `#media-<id>` et ouvrent directement la bonne fiche. Les fiches projets et articles conservent aussi « Partager » / « Copier le lien ».
- **Meta SEO automatique** : `frontend/src/lib/seo.ts` génère le titre, la description (texte propre, ~155 caractères), l’image OpenGraph et l’URL canonique depuis le contenu des articles et projets. Les balises obsolètes sont nettoyées lors des changements de page. Le domaine des canoniques se configure via `VITE_SITE_URL`. Un aperçu « Meta SEO généré » avec copie rapide est affiché dans les fiches admin des articles et projets.

## Sécurité et correctifs appliqués

- limitation des tentatives de connexion avant vérification du mot de passe (5/min) et throttling de `/contact`, `/forgot-password`, `/reset-password`, `/page-views` ;
- les projets en brouillon ne sont plus accessibles publiquement par slug ;
- rôle non-administrateur par défaut pour les nouveaux comptes ; identifiants du seeder configurables par environnement ;
- validation du rôle depuis `/me` avant l'affichage de l'administration ; déconnexion automatique sur 401 ;
- types MIME des uploads restreints et détectés côté serveur ; lien `storage:link` créé au démarrage du conteneur et proxy Vite `/storage` ;
- doublons de migrations, services et fichiers morts supprimés ; vues de projets/articles comptées une seule fois.

## Vérifications

```bash
cd backend && php artisan test
cd frontend && npm run lint && npm run build
```
