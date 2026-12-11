# Base de connaissances — bugs rencontrés

Dernière mise à jour : 2026-12-11

## Index
| ID | Titre | Module | Date |
|---|---|---|---|
| K-001 | Une opération enregistrée deux fois | Formulaires (`TransactionSheet`, `Settings`) | 2026-12-11 |
| K-002 | Le curseur n'est pas dans le champ montant à l'ouverture du formulaire | `components/Sheet.jsx` | 2026-12-11 |
| K-003 | Ticket payé en espèces : le montant lu est la somme donnée, pas le total | `receipt.js` | 2026-12-11 |
| K-004 | Le graphique des 7 jours est illisible les jours de loyer | `screens/Home.jsx` | 2026-12-11 |
| K-005 | Le panneau se ferme pendant la saisie (découvert autorisé) | `components/Sheet.jsx` | 2026-12-11 |

---

### K-001 — Une opération enregistrée deux fois
**Date** : 2026-12-11 · **Module** : formulaires · **Mots-clés** : doublon, double clic, double submit, enregistrement deux fois

**Symptômes**
- Une dépense lue sur un ticket (14,30 €) apparaît deux fois dans Opérations, et le solde est faux du même montant.
- Reproduction : appuyer deux fois rapidement sur « Ajouter la sortie », ou toucher le bouton + pendant que le panneau se ferme (le bouton + est au même endroit que le bouton d'enregistrement).

**Causes**
- L'enregistrement est asynchrone (IndexedDB + photo) et le panneau ne se ferme qu'à la fin. Pendant ce temps, le bouton restait actif.

**Remèdes**
- Hook `useBusy()` dans `src/components/Sheet.jsx` : il bloque une action tant qu'elle tourne et désactive le bouton. Il est appliqué à tous les formulaires et à toutes les confirmations de suppression.
- Toute nouvelle action asynchrone d'un formulaire doit passer par `guard(...)`.

---

### K-002 — Le curseur n'est pas dans le champ montant à l'ouverture du formulaire
**Date** : 2026-12-11 · **Module** : `Sheet` · **Mots-clés** : focus, autofocus, clavier, champ montant

**Symptômes**
- Le panneau « Nouvelle sortie » s'ouvre, mais taper au clavier n'écrit rien : aucun champ n'a le focus.

**Causes**
- Les effets Preact s'exécutent de l'enfant vers le parent. `TransactionSheet` plaçait le focus sur le champ montant, puis `Sheet` (le parent) le reprenait pour lui-même.

**Remèdes**
- `Sheet` ne prend le focus que si aucun élément du panneau ne l'a déjà (`src/components/Sheet.jsx`, dans le `useEffect`).

---

### K-003 — Ticket payé en espèces : le montant lu est la somme donnée, pas le total
**Date** : 2026-12-11 · **Module** : `receipt.js` · **Mots-clés** : OCR, ticket, espèces, rendu, monnaie, mauvais montant

**Symptômes**
- Ticket « TOTAL 18,20 / ESPECES 20,00 / RENDU 1,80 » : l'app propose 20,00 €.

**Causes**
- « Espèces » était rangé parmi les mots du total, et l'analyse prenait le plus grand montant de ces lignes. La somme donnée en espèces dépasse le total dès que la caisse rend la monnaie.
- Fausse piste : un premier test avait été écrit pour attendre 20,00 €, ce qui validait le bug. Un test doit décrire le comportement voulu, pas le comportement observé.

**Remèdes**
- `src/receipt.js` : trois niveaux de confiance (ligne total → ligne carte → autres montants). Les lignes espèces, rendu, monnaie, TVA, HT et remise sont ignorées.
- Tests ajoutés dans `src/logic.test.js` (« ignore les espèces données… », « utilise le paiement carte… »).

---

### K-004 — Le graphique des 7 jours est illisible les jours de loyer
**Date** : 2026-12-11 · **Module** : accueil · **Mots-clés** : graphique, échelle, barres plates, loyer, prélèvement

**Symptômes**
- Sur la carte du solde, une barre géante (loyer de 720 €) et six barres presque plates : les dépenses du quotidien sont invisibles.

**Causes**
- L'échelle se cale sur le plus grand jour, et un prélèvement mensuel est hors norme par rapport aux achats quotidiens.

**Remèdes**
- Le graphique n'affiche que les dépenses courantes, sans les opérations de moyen « Prélèvement » (`src/screens/Home.jsx`). La légende le précise : « hors prélèvements ».

---

### K-005 — Le panneau se ferme pendant la saisie (découvert autorisé)
**Date** : 2026-12-11 · **Module** : `Sheet` · **Mots-clés** : panneau disparaît, fenêtre se ferme, sélection texte, glisser, fond, backdrop, click, bienvenue

**Symptômes**
- Signalé par l'utilisateur sur Mac : en saisissant le découvert autorisé, « la fenêtre disparaît pendant qu'on écrit ».
- Reproduction : sélectionner le texte d'un champ à la souris (par exemple « 500,00 » pour le remplacer) et relâcher le bouton hors du panneau. Le panneau se ferme et la saisie est perdue.
- Sur l'écran de bienvenue, c'est pire : il ne revient pas, et le solde et le découvert gardent leurs valeurs par défaut.
- Taper simplement au clavier ne reproduit pas le bug.

**Causes**
- Le panneau se fermait sur un `click` dont la cible était le fond. Quand le bouton est enfoncé dans le champ et relâché sur le fond, le navigateur envoie le `click` à leur ancêtre commun, c'est-à-dire le fond. Pour le code, cela ressemblait donc à un clic sur le fond.
- Sur Mac, le panneau (520 px max) est entouré de fond : on en sort très facilement en glissant.

**Remèdes**
- `src/components/Sheet.jsx` : le fond ne ferme le panneau que si le bouton y a aussi été enfoncé (`onPointerDown` mémorisé dans `pressedOnBackdrop`).
- Nouvelle option `dismissible={false}` : ni le fond ni Échap ne ferment le panneau. Elle est utilisée pour l'écran de bienvenue (`AccountSheet` avec `firstRun`), qui ne se ferme plus que par × ou « Commencer ».
- Vérifié dans le navigateur : sélectionner en glissant hors du panneau, puis cliquer sur le fond et appuyer sur Échap, laisse l'écran de bienvenue ouvert. Sur un formulaire ordinaire, la sélection garde le panneau ouvert et un vrai clic sur le fond le ferme.
