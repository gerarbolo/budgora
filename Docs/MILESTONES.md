# Plan de développement — Budgora

Dernière mise à jour : 2026-12-11

## Vue d'ensemble
| Milestone | Objectif | Fonctionnalités | Avancement | Audit | Statut |
|---|---|---|---|---|---|
| M0 | Fondations | F-033 | 3/3 | 🔍 | ✅ |
| M1 | Cœur du budget : comptes, opérations, alertes | F-001 → F-014, F-034 | 4/4 | | ✅ |
| M2 | Récurrents, catégories, résumé | F-016 → F-028 | 3/3 | 🔍 | ✅ |
| M3 | Tickets de caisse | F-029 → F-031 | 2/2 | | ✅ |
| M4 | Usage réel sur téléphone | F-015, F-035, F-036, F-037 | 0/2 | 🔍 | 🚧 |
| M5 | Lecture des tickets autonome *(proposé)* | F-032 | 0/2 | | 📝 |

Statuts : 📝 À faire · 🚧 En cours · ✅ Fait · ❌ Abandonnée

> M0 à M3 ont été livrés ensemble le 2026-12-11 (commit `1f7d690`). Ce document les reconstitue après coup.
> M4 et M5 sont des propositions à valider. D'autres milestones viendront du questionnaire fonctionnalités (voir les questions ouvertes dans FONCTIONNALITES.md).

---

## M0 — Fondations
**Objectif** : une web app installable qui stocke ses données sur le téléphone.

### M0.1 — Structure du projet · ✅
- **Fonctionnalités** : —
- **Tâches** :
  - [x] Vite + Preact, police embarquée, icônes
  - [x] Configuration PWA (manifeste, service worker)
- **Critère de fin** : `npm run build` réussit et génère `sw.js`.
- **Terminée le** : 2026-12-11

### M0.2 — Stockage local · ✅
- **Fonctionnalités** : F-033
- **Tâches** :
  - [x] Schéma IndexedDB (comptes, opérations, catégories, récurrents, photos, réglages)
  - [x] Données initiales au premier lancement
- **Critère de fin** : les données survivent à un rechargement de la page.
- **Terminée le** : 2026-12-11

### M0.3 — Logique et tests · ✅
- **Fonctionnalités** : —
- **Tâches** :
  - [x] Calculs purs en centimes (`logic.js`)
  - [x] Vitest, 20 tests
- **Critère de fin** : `npm test` passe.
- **Terminée le** : 2026-12-11

**Critères de fin de la milestone**
- [x] Build, stockage et tests opérationnels

🔍 **Audit de code en fin de milestone** (skill `code-audit`) — pas encore réalisé

---

## M1 — Cœur du budget
**Objectif** : saisir ses entrées et ses sorties, voir son solde et être alerté avant le découvert.
**Dépend de** : M0
**Fonctionnalités** : F-001 → F-014, F-034

### M1.1 — Comptes et solde · ✅
- **Fonctionnalités** : F-001, F-002, F-003, F-004, F-005
- **Critère de fin** : premier lancement → solde saisi → solde affiché ; un second compte peut être ajouté et sélectionné.
- **Terminée le** : 2026-12-11

### M1.2 — Opérations · ✅
- **Fonctionnalités** : F-006, F-007, F-008, F-009, F-010
- **Critère de fin** : ajout, modification et suppression d'une opération mettent le solde à jour.
- **Terminée le** : 2026-12-11

### M1.3 — Alertes de découvert · ✅
- **Fonctionnalités** : F-011, F-012, F-013, F-014
- **Critère de fin** : avec un découvert de 500 €, les soldes −100 €, −494,30 € et −504,30 € affichent respectivement le jaune, l'orange et le rouge (vérifié dans le navigateur).
- **Terminée le** : 2026-12-11

### M1.4 — Sauvegarde · ✅
- **Fonctionnalités** : F-034
- **Critère de fin** : un export puis un import restituent les mêmes données.
- **Terminée le** : 2026-12-11

**Terminée le** : 2026-12-11

---

## M2 — Récurrents, catégories, résumé
**Objectif** : automatiser les prélèvements et comprendre où part l'argent.
**Dépend de** : M1
**Fonctionnalités** : F-016 → F-028

### M2.1 — Prélèvements récurrents · ✅
- **Fonctionnalités** : F-016, F-017, F-018, F-019, F-020, F-021, F-022
- **Critère de fin** : un loyer au 5 créé le 11 apparaît aussitôt pour le mois en cours ; le 31 tombe le 30 en novembre (testé).
- **Terminée le** : 2026-12-11

### M2.2 — Catégories · ✅
- **Fonctionnalités** : F-023, F-024
- **Critère de fin** : une catégorie créée avec un pictogramme apparaît dans le formulaire d'opération et dans la liste.
- **Terminée le** : 2026-12-11

### M2.3 — Résumé mensuel · ✅
- **Fonctionnalités** : F-025, F-026, F-027, F-028
- **Critère de fin** : le résumé de décembre affiche les totaux et les pourcentages corrects.
- **Terminée le** : 2026-12-11

🔍 **Audit de code en fin de milestone** (fin du cœur fonctionnel) — pas encore réalisé

**Terminée le** : 2026-12-11

---

## M3 — Tickets de caisse
**Objectif** : ajouter une dépense en photographiant le ticket.
**Dépend de** : M1

### M3.1 — Photo et lecture · ✅
- **Fonctionnalités** : F-029, F-030
- **Critère de fin** : le ticket d'essai « BIO MARCHE » donne 14,30 €, le 09/12 et le nom du magasin.
- **Terminée le** : 2026-12-11

### M3.2 — Photo jointe · ✅
- **Fonctionnalités** : F-031
- **Critère de fin** : la photo s'affiche quand on rouvre la dépense et peut être reprise ou retirée.
- **Terminée le** : 2026-12-11

**Terminée le** : 2026-12-11

---

## M4 — Usage réel sur téléphone
**Objectif** : utiliser Budgora au quotidien sur le téléphone Android, installée, hors ligne et avec notifications.
**Dépend de** : M1 à M3
**Fonctionnalités** : F-015, F-035, F-036, F-037

### M4.1 — Test sur le téléphone en réseau local · ❌ abandonnée
- **Raison** : le navigateur Android de l'utilisateur refuse les adresses `http://192.168.x.x`. Le premier test sur téléphone passe directement par M4.2 (https).
- **Terminée le** : —

### M4.2 — Hébergement HTTPS · 🚧
- **Fonctionnalités** : F-037
- **Tâches** :
  - [x] Choisir l'hébergeur : GitHub Pages, dépôt public (décision de l'utilisateur)
  - [x] Rendre l'app compatible avec le chemin `/budgora/` (`BASE_PATH`)
  - [x] Workflow GitHub Actions : tests, build, publication
  - [ ] Rendre le dépôt public et activer Pages (source : GitHub Actions) — à faire par l'utilisateur
  - [ ] Envoyer sur GitHub (`git push`)
- **Critère de fin** : l'app s'ouvre en `https://` sur le téléphone.
- **Terminée le** : —

### M4.3 — Installation, hors ligne, notifications · 📝
- **Fonctionnalités** : F-015, F-035, F-036
- **Critère de fin** : l'app installée s'ouvre en mode avion, et passer à découvert déclenche une notification Android.
- **Terminée le** : —

🔍 **Audit de code en fin de milestone** (avant usage réel)

**Risques**
- Les données vivent dans le stockage du navigateur. Si l'utilisateur efface les données du site, tout est perdu : il faut rappeler l'export.

---

## M5 — Lecture des tickets autonome *(proposé, à valider)*
**Objectif** : que la lecture des tickets fonctionne sans Internet dès le premier scan.
**Dépend de** : M4

### M5.1 — Moteur OCR intégré à l'app · 📝
- **Fonctionnalités** : F-032
- **Tâches** :
  - [ ] Servir le worker, le moteur WebAssembly et `fra.traineddata` depuis l'app
- **Critère de fin** : premier scan réussi en mode avion après installation.
- **Terminée le** : —

### M5.2 — Fiabilité sur vrais tickets · 📝
- **Tâches** :
  - [ ] Constituer un jeu de tickets réels (photos de l'utilisateur)
  - [ ] Ajuster l'analyse et ajouter un test par cas raté
- **Critère de fin** : montant correct sur au moins 8 tickets sur 10 du jeu d'essai.
- **Terminée le** : —
