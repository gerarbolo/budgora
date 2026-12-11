# Design — Budgora

Dernière mise à jour : 2026-12-11

Les fichiers sources (références, logo) sont dans `Docs/Design/`. Les valeurs ci-dessous sont celles de `src/styles.css` (variables CSS dans `:root`).

## Intention
Une app de budget calme et lisible, qu'on consulte d'un coup d'œil sur son téléphone. Le fond menthe et les cartes blanches arrondies donnent de la douceur. Le noir profond (barre de navigation, boutons principaux) donne de la tenue.

**L'élément fort, et le seul : la carte du solde change de couleur selon la situation du compte.** On comprend son état avant même de lire le chiffre. Tout le reste reste sobre pour que cette couleur garde son sens.

Références fournies par l'utilisateur :
- `references/inspiration-1-mint-cartes.png` : fond dégradé menthe, cartes blanches, graphiques indigo et cyan, demi-anneau ;
- `references/inspiration-2-lime-nav-noire.png` : grande carte vert citron, gros chiffres fins, tuiles, barre de navigation noire en pilule.

## Couleurs
| Nom / token | Valeur | Usage |
|---|---|---|
| `--bg` | #E6EEEA | Fond général (avec halos `--bg-glow` #DCEBB8 en haut à gauche et #CFE6E0 en bas à droite) |
| `--surface` | #FFFFFF | Cartes, panneaux |
| `--surface-2` | #F3F6F4 | Champs, pastilles, boutons secondaires |
| `--track` | #E9EDEB | Fond des barres et anneaux vides |
| `--ink` | #16181B | Texte, barre de navigation, bouton principal, pastille active |
| `--ink-2` | #3A4140 | Texte secondaire fort, libellés de champs |
| `--muted` | #6A7370 | Texte d'aide, métadonnées |
| `--line` | #EDF1EF | Séparateurs de listes |
| `--lime` | #C8F04F | Carte du solde OK, bouton +, icône d'onglet actif |
| `--amber` | #FFD84D | État « à découvert » |
| `--orange` | #FF8A3D | État « limite proche » |
| `--red` | #EE4237 | État « limite atteinte », bouton de suppression confirmée |
| `--indigo` | #4B2BE0 | Liens, focus clavier, barre du mois en cours, catégorie Courses |
| `--cyan` | #6FDCEB | Catégorie Logement, second ton des graphiques |
| `--green-text` | #2E7D32 | Montants d'entrée (+) |
| `--red-text` | #C62828 | Erreurs, différence négative |

**États de la carte du solde** : `ok` → lime · `overdraft` → amber · `near` → orange · `limit` → red (texte blanc). Ne jamais réutiliser ces quatre couleurs pour de la décoration.

**Couleurs de catégories** : #4B2BE0, #6FDCEB, #FF8A3D, #B37CF5, #F25C8A, #2DBE8C, #9BCB2E, #8A94A0, #E5B800. La pastille d'icône utilise la couleur à 16 % sur blanc pour le fond et à 78 % mêlée de noir pour le pictogramme, pour garder un bon contraste.

## Typographie
Une seule famille : **Manrope Variable** (embarquée, fonctionne hors ligne), chiffres tabulaires (`tnum`) partout pour que les montants s'alignent.

| Rôle | Taille | Graisse | Interligne / approche |
|---|---|---|---|
| Solde (carte) | clamp(2.6rem, 12vw, 3.4rem) | 500 | 1.1, −0.04em |
| Montant saisi (formulaire) | 3rem | 500 | −0.04em |
| Titre d'écran | 1.5rem | 700 | −0.02em |
| Valeur de tuile | 1.45rem | 600 | −0.03em |
| Titre de carte / panneau | 1.05–1.2rem | 700 | — |
| Texte courant | 1rem | 500–650 | 1.5 |
| Métadonnées, aides | 0.82–0.92rem | 600 | 1.4–1.5 |

Les gros chiffres sont en graisse moyenne (500), comme dans la référence 2 : grands mais pas lourds. Les montants négatifs utilisent le vrai signe moins (U+2212), jamais le trait d'union.

## Espacements et grille
- Colonne unique de 480 px max, centrée ; marges latérales de 16 px.
- Écart entre blocs : 14 px ; écart dans les tuiles : 12 px.
- Rayons : carte du solde 30 px · cartes 24 px · champs 16 px · boutons 18 px · pastilles en pilule (999 px).
- Barre de navigation fixe en bas, 76 px de haut, avec les marges de sécurité (`env(safe-area-inset-*)`).
- Pas de point de rupture : sur ordinateur, la même colonne est centrée.

## Composants
### Carte du solde (`.balance-card`)
- Libellé « Solde », montant, phrase d'état (avec icône d'alerte hors état OK), puis les dépenses courantes sur 7 jours en barres blanches translucides.
- Une seule information d'état : la couleur et la phrase. Pas de pastille en plus.

### Bandeau d'alerte (`.alert-banner`)
- Collé en haut, même couleur que l'état, titre et solde à jour, bouton « OK ».
- N'apparaît que quand l'état s'aggrave.

### Barre de navigation (`.tabbar`)
- Pilule noire flottante : Accueil, Opérations, bouton + (carré arrondi lime 56 px), Résumé, Réglages.
- Onglet actif : texte blanc et icône lime.

### Panneau du bas (`Sheet`)
- Pour tous les formulaires. Monte du bas, se ferme avec ×, Échap ou en touchant le fond.
- Rayon supérieur de 28 px, en-tête collant.

### Boutons
- Principal : fond noir, texte blanc, pleine largeur.
- Secondaire : fond `--surface-2`.
- Danger : rouge, uniquement dans la confirmation de suppression (zone rose #FFF1F0).
- Lien : texte indigo gras.
- États : désactivé à 40 % d'opacité, y compris pendant un enregistrement.

### Pastilles de choix (`Chips`) et sélecteur segmenté
- Pastilles en pilule ; l'option choisie passe en noir.
- Sélecteur segmenté (Sortie / Entrée) : piste grise, option active noire.

### Ligne d'opération (`TxRow`)
- Pastille d'icône de catégorie 42 px, libellé, « moyen, catégorie » (sans répétition), icônes récurrent ou ticket, montant (+ vert pour les entrées).

### Graphiques
- Barres verticales arrondies : barre mise en avant en indigo, les autres en `--track`.
- Demi-anneau des catégories avec bouts arrondis et petit espace entre segments, total au centre.

## Iconographie et images
- Icônes au trait de 1.8–1.9 px sur une grille 24 px, coins et terminaisons arrondis, couleur héritée du texte (`components/Icons.jsx`).
- 15 pictogrammes de catégories dans le même style (`components/CategoryIcon.jsx`).
- Logo : trois barres lime croissantes sur un carré arrondi noir (`Docs/Design/logo-icone.svg`, `public/icon-*.png`).

## Animations
- Panneau : montée en 0.28 s (cubic-bezier(.2, .8, .2, 1)) ; fond qui apparaît en 0.2 s.
- Bandeau d'alerte : descente en 0.35 s.
- Carte du solde : changement de couleur en 0.5 s, pour que le passage d'un état à l'autre se voie.
- Barres : hauteur animée en 0.4 s.
- Tout est désactivé avec `prefers-reduced-motion: reduce`.

## Accessibilité
- Focus clavier visible : contour indigo de 2.5 px.
- Pastilles et sélecteurs en `role="radio"` avec `aria-checked` ; panneaux en `role="dialog"` avec `aria-modal`.
- Bandeau d'alerte en `role="alert"` ; carte du solde en `aria-live="polite"`.
- Graphiques SVG avec `role="img"` et libellé.
- Zones tactiles d'au moins 40 px.
- À vérifier : contraste du texte sur la carte orange (texte noir sur #FF8A3D) et des barres blanches translucides.

## Fichiers de Docs/Design/
| Fichier | Contenu |
|---|---|
| `logo-icone.svg` | Icône de l'app (source vectorielle) |
| `references/inspiration-1-mint-cartes.png` | Référence fournie : fond menthe, cartes, graphiques indigo/cyan |
| `references/inspiration-2-lime-nav-noire.png` | Référence fournie : carte vert citron, tuiles, navigation noire |
