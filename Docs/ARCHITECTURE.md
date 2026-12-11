# Architecture — Budgora

Dernière mise à jour : 2026-12-11

## Vue d'ensemble
Budgora est une web app de suivi de budget personnel, pensée d'abord pour un téléphone Android et installable sur l'écran d'accueil (PWA). Elle fonctionne **sans serveur ni compte** : toutes les données restent dans le navigateur du téléphone (IndexedDB). La lecture des tickets de caisse (OCR) se fait aussi sur l'appareil. Les montants sont stockés **en centimes entiers** pour éviter les erreurs d'arrondi. Une version Android native pourra suivre plus tard (voir Décisions techniques).

## Stack technique
| Couche | Technologie | Version | Rôle |
|---|---|---|---|
| Interface | Preact (JSX, hooks) | 11.3.0 | Composants et état de l'interface, ~4 ko |
| Build | Vite + @preact/preset-vite | 8.4.2 / 2.10.6 | Serveur de dev, build de production |
| PWA | vite-plugin-pwa (Workbox) | 2.0.0 | Manifeste, service worker, cache hors ligne |
| Données | IndexedDB via `idb` | 8.0.4 | Stockage local des comptes, opérations, photos |
| OCR | Tesseract.js (langue `fra`) | 7.0.0 | Lecture du texte des tickets dans le navigateur |
| Police | @fontsource-variable/manrope | 5.3.2 | Police embarquée (pas d'appel à Google Fonts) |
| Tests | Vitest | 5.1.2 | Tests de la logique budgétaire et de l'analyse des tickets |
| Hébergement | GitHub Pages + GitHub Actions | — | https://gerarbolo.github.io/budgora/, publié à chaque envoi sur `main` |

## Dépendances et bibliothèques
| Bibliothèque | Version | Utilisée par (module) | Pourquoi |
|---|---|---|---|
| preact | ^11.3.0 | tous les composants | Même modèle que React, beaucoup plus léger pour un téléphone |
| idb | ^8.0.4 | `db.js` | Enveloppe IndexedDB avec des promesses |
| tesseract.js | ^7.0.0 | `ocr.js` | OCR gratuit, hors ligne après le premier chargement, sans envoi de la photo |
| @fontsource-variable/manrope | ^5.3.2 | `main.jsx` | Police auto-hébergée, fonctionne hors ligne |
| vite (dev) | ^8.4.2 | build | Outil de build |
| @preact/preset-vite (dev) | ^2.10.6 | build | JSX Preact |
| vite-plugin-pwa (dev) | ^2.0.0 | build | Génère `sw.js` et `manifest.webmanifest` |
| vitest (dev) | ^5.1.2 | `logic.test.js` | Tests unitaires |

## Arborescence
```
app/
├── index.html              # point d'entrée HTML
├── vite.config.js          # build + configuration PWA (manifeste, cache OCR)
├── public/                 # icônes de l'app (svg, png 192/512)
├── src/
│   ├── main.jsx            # démarrage, police, enregistrement du service worker
│   ├── app.jsx             # coque : onglets, barre de navigation, bandeau d'alerte, accueil 1er lancement
│   ├── store.jsx           # état global (contexte Preact) et actions d'écriture
│   ├── db.js               # IndexedDB : schéma, lecture/écriture, données initiales, export/import
│   ├── logic.js            # calculs purs : solde, alertes, récurrents, résumé, formats
│   ├── receipt.js          # analyse pure du texte d'un ticket (montant, date, magasin)
│   ├── ocr.js              # compression photo, prétraitement, appel Tesseract
│   ├── notify.js           # notifications système
│   ├── logic.test.js       # tests Vitest
│   ├── styles.css          # tous les styles (tokens en variables CSS)
│   ├── components/         # Sheet, Chips, TransactionSheet, TxRow, Charts, Icons, CategoryIcon
│   └── screens/            # Home, Operations, Summary, Settings
└── Docs/                   # cette documentation
```

## Modules
### Stockage — `db.js`
- **Rôle** : schéma IndexedDB `budgora` v1 et accès bas niveau.
- **Magasins** : `accounts`, `transactions` (index `accountId`), `categories`, `recurring`, `receipts` (photos en Blob), `settings` (clé/valeur).
- **Dépend de** : `idb`.
- **Utilisé par** : `store.jsx`, `Settings.jsx` (export/import), `TransactionSheet.jsx` (lecture d'une photo).
- **Points d'attention** : tout changement de schéma impose d'incrémenter `DB_VERSION` et d'écrire la migration dans `upgrade()`. L'import **remplace** toutes les données.

### Logique budgétaire — `logic.js`
- **Rôle** : fonctions pures, sans accès aux données ni à l'interface. Calcul du solde, état d'alerte, échéances récurrentes, résumé mensuel, formats de montants et de dates.
- **Dépend de** : rien.
- **Utilisé par** : écrans, store, notify.
- **Points d'attention** : montants en centimes. Les opérations datées dans le futur sont exclues du solde. `alertState` définit les quatre états (`ok`, `overdraft`, `near`, `limit`) ; la marge « proche de la limite » vaut `NEAR_LIMIT_MARGIN` = 5000 centimes (50 €). Couvert par `logic.test.js`.

### État de l'application — `store.jsx`
- **Rôle** : charge toutes les données au démarrage, crée les prélèvements récurrents arrivés à échéance, expose les actions (`saveTransaction`, `deleteTransaction`, `saveRule`…), vérifie les alertes après chaque écriture.
- **Dépend de** : `db.js`, `logic.js`, `notify.js`.
- **Utilisé par** : tous les écrans via `useBudget()`.
- **Points d'attention** : après chaque écriture, tout est relu (`refresh`). C'est simple et suffisant pour quelques milliers d'opérations. Les échéances récurrentes sont aussi recalculées quand l'app revient au premier plan.

### Lecture des tickets — `ocr.js` + `receipt.js`
- **Rôle** : `ocr.js` compresse la photo (JPEG, 1600 px max), la passe en niveaux de gris contrastés et la lit avec Tesseract. `receipt.js` extrait du texte le montant, la date et le magasin.
- **Dépend de** : `tesseract.js`.
- **Utilisé par** : `TransactionSheet.jsx`.
- **Points d'attention** : au premier scan, le moteur WebAssembly et la langue française (quelques Mo) sont téléchargés depuis `cdn.jsdelivr.net` et `tessdata.projectnaptha.com`, puis mis en cache par le service worker. Ordre de confiance pour le montant : ligne « total / à payer » → ligne de paiement carte → plus grand montant restant. Les lignes TVA, HT, rendu, espèces et remise sont ignorées.

### Notifications — `notify.js`
- **Rôle** : demande l'autorisation et affiche une notification système quand l'état d'un compte s'aggrave.
- **Points d'attention** : les notifications ne fonctionnent qu'en HTTPS (ou `localhost`). Il n'y a pas de serveur : aucune notification n'est envoyée quand l'app est fermée.

### Interface — `app.jsx`, `screens/`, `components/`
- **Rôle** : quatre onglets (Accueil, Opérations, Résumé, Réglages), un bouton + central, et des panneaux du bas (`Sheet`) pour tous les formulaires.
- **Points d'attention** : chaque action asynchrone d'un formulaire passe par `useBusy()` (`components/Sheet.jsx`) pour éviter les doubles enregistrements.

## Interactions entre modules
```mermaid
flowchart LR
  UI[screens/ + components/] -->|useBudget| Store[store.jsx]
  Store --> DB[db.js / IndexedDB]
  Store --> Logic[logic.js]
  UI --> Logic
  Store --> Notify[notify.js]
  TS[TransactionSheet] --> OCR[ocr.js]
  OCR --> Receipt[receipt.js]
  OCR --> Tess[tesseract.js]
```

## Flux de données
1. **Démarrage** : `seedIfEmpty()` crée le compte « Compte courant » et 9 catégories au tout premier lancement. Toutes les données sont chargées, les échéances récurrentes dues sont créées, puis les alertes sont vérifiées.
2. **Ajout d'une opération** : `TransactionSheet` → `saveTransaction` → `put('transactions')` → `refresh()` → `checkAlerts()`. Si l'état d'un compte s'est aggravé par rapport au dernier état mémorisé (`settings.alertStates`), un bandeau s'affiche dans l'app, ainsi qu'une notification si elle est autorisée.
3. **Ticket** : photo (`<input capture="environment">`) → `compressImage` → `readReceipt` → champs pré-remplis → validation par l'utilisateur → la photo est stockée dans `receipts` et référencée par `transaction.receiptId`.
4. **Prélèvement récurrent** : la règle porte un jour du mois (le 31 devient le dernier jour des mois courts) et un mois de départ. Chaque échéance passée devient une opération liée (`recurringId`, `recurringMonth`). Une échéance supprimée est mémorisée dans `rule.skipped` pour ne pas être recréée.

## Configuration et environnements
- `BASE_PATH` (build uniquement) : chemin de publication. `/` en local, `/budgora/` sur GitHub Pages (fixé par le workflow). Tous les chemins de l'app en dépendent : `index.html` (`%BASE_URL%`), manifeste (`start_url`, `scope`), icônes des notifications (`import.meta.env.BASE_URL`).
- `.github/workflows/deploy.yml` : à chaque envoi sur `main`, GitHub lance `npm ci`, `npm test` puis `npm run build`, et publie `dist/` sur Pages. Si les tests échouent, rien n'est publié.
- `npm run dev` : serveur de dev (ouvert sur le réseau local avec `--host`).
- `npm run build` : version de production dans `dist/` (service worker généré).
- `npm test` : tests Vitest.
- Le service worker n'est enregistré qu'en production (`import.meta.env.PROD`).

## Décisions techniques
| Date | Décision | Raison | Alternatives écartées |
|---|---|---|---|
| 2026-12-11 | Web app (PWA) « pour l'instant » | Choix de l'utilisateur : démarrer vite, tester sur téléphone et Mac | Android natif Kotlin/Compose (prévu plus tard) |
| 2026-12-11 | Données uniquement sur l'appareil | Vie privée, pas de serveur à maintenir | iCloud, backend avec comptes |
| 2026-12-11 | OCR dans le navigateur (Tesseract.js) | Gratuit, la photo ne quitte pas le téléphone | IA en ligne (plus précise mais payante et envoie la photo) |
| 2026-12-11 | Montants en centimes entiers | Pas d'erreur d'arrondi flottant | Nombres décimaux |
| 2026-12-11 | Preact + CSS maison, sans bibliothèque UI | Légèreté sur mobile, design sur mesure | React + kit de composants |
| 2026-12-11 | Graphiques en SVG maison | Deux graphiques simples, pas besoin d'une bibliothèque | Chart.js, Recharts |
| 2026-12-11 | GitHub Pages, dépôt rendu public | Https gratuit, requis par Android ; mise en ligne automatique | Dépôt public séparé ne contenant que la version compilée ; GitHub Pro ; Netlify |
| 2026-12-11 | Pas de synchronisation bancaire | Exige un agrégateur agréé DSP2, payant et complexe | Import de relevé CSV, envisagé plus tard |

## À préciser
- Le navigateur intégré à l'app Claude refuse les service workers (« An unknown error occurred when fetching the script »). Le mode hors ligne doit donc être vérifié dans Chrome ou sur le téléphone.
- Intégrer le moteur OCR et la langue française à l'app pour ne plus dépendre d'un CDN au premier scan.
- Stratégie de migration de schéma IndexedDB quand le modèle évoluera.
