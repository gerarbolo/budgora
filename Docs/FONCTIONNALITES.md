# Fonctionnalités — Budgora

Dernière mise à jour : 2026-12-11

Priorités : 🔴 Indispensable · 🟠 Important · 🟡 Souhaitable · ⚪ Plus tard
Statuts : 📝 À faire · 🚧 En cours · ✅ Fait · ❌ Abandonné

## Résumé
| Thème | Nb | 🔴 | 🟠 | 🟡 | ⚪ | ✅ |
|---|---|---|---|---|---|---|
| Comptes et solde | 5 | 2 | 2 | 1 | 0 | 5 |
| Opérations | 5 | 3 | 1 | 1 | 0 | 5 |
| Alertes de découvert | 6 | 3 | 2 | 1 | 0 | 5 |
| Prélèvements récurrents | 6 | 4 | 1 | 1 | 0 | 6 |
| Catégories et résumé | 6 | 0 | 4 | 2 | 0 | 6 |
| Tickets de caisse | 4 | 2 | 2 | 0 | 0 | 3 |
| Données et application | 5 | 1 | 4 | 0 | 0 | 2 |
| Plus tard | 2 | 0 | 0 | 0 | 2 | 0 |
| **Total** | **39** | **15** | **16** | **6** | **2** | **32** |

## Comptes et solde
| ID | Fonctionnalité | Priorité | Statut | Milestone | Notes |
|---|---|---|---|---|---|
| F-001 | Au premier lancement, l'utilisateur indique le solde actuel de son compte et son découvert autorisé | 🔴 | ✅ | M1 | Modifiable ensuite dans Réglages |
| F-002 | L'utilisateur voit son solde en grand sur l'accueil | 🔴 | ✅ | M1 | Opérations futures exclues |
| F-003 | L'utilisateur peut ajouter d'autres comptes, chacun avec son solde et son découvert | 🟠 | ✅ | M1 | Un seul compte par défaut |
| F-004 | L'utilisateur passe d'un compte à l'autre depuis l'accueil | 🟠 | ✅ | M1 | Sélecteur visible dès 2 comptes |
| F-005 | L'utilisateur peut renommer, corriger ou supprimer un compte | 🟡 | ✅ | M1 | La suppression efface aussi ses opérations, avec confirmation |

## Opérations
| ID | Fonctionnalité | Priorité | Statut | Milestone | Notes |
|---|---|---|---|---|---|
| F-006 | L'utilisateur saisit une entrée d'argent (virement, dépôt, autre) | 🔴 | ✅ | M1 | |
| F-007 | L'utilisateur saisit une sortie : carte, retrait, prélèvement, virement ou autre | 🔴 | ✅ | M1 | Montant, libellé, catégorie, date |
| F-008 | L'utilisateur modifie ou supprime une opération, avec confirmation avant suppression | 🔴 | ✅ | M1 | |
| F-009 | L'utilisateur consulte ses opérations mois par mois, groupées par jour, filtrables (entrées / sorties) | 🟠 | ✅ | M1 | Total net du mois affiché |
| F-010 | L'utilisateur voit ses 6 dernières opérations sur l'accueil | 🟡 | ✅ | M1 | |

## Alertes de découvert
| ID | Fonctionnalité | Priorité | Statut | Milestone | Notes |
|---|---|---|---|---|---|
| F-011 | L'utilisateur est alerté quand le compte passe sous zéro | 🔴 | ✅ | M1 | Bandeau jaune |
| F-012 | L'utilisateur est alerté quand il reste 50 € ou moins avant la limite de découvert | 🔴 | ✅ | M1 | Bandeau orange, marge fixe de 50 € |
| F-013 | L'utilisateur est alerté quand la limite de découvert est atteinte ou dépassée | 🔴 | ✅ | M1 | Bandeau rouge, montant du dépassement |
| F-014 | La carte du solde change de couleur selon l'état (vert, jaune, orange, rouge) | 🟠 | ✅ | M1 | |
| F-015 | L'utilisateur reçoit les alertes en notification Android | 🟠 | 🚧 | M4 | Code fait ; à vérifier sur téléphone (HTTPS requis) |
| F-016 | L'utilisateur voit son solde prévu après les prélèvements à venir du mois, avec avertissement s'il franchira un seuil | 🟡 | ✅ | M2 | |

### Règle des alertes (référence)
Avec un découvert autorisé `L` et un solde `S` :
- `S ≥ 0` et `S > −L + 50 €` : aucune alerte ;
- `S < 0` : à découvert ;
- `S ≤ −L + 50 €` : limite proche ;
- `S ≤ −L` : limite atteinte.

Une alerte ne se déclenche que si l'état **s'aggrave** par rapport au dernier état connu : pas de bandeau répété à chaque ouverture.

## Prélèvements récurrents
| ID | Fonctionnalité | Priorité | Statut | Milestone | Notes |
|---|---|---|---|---|---|
| F-017 | L'utilisateur crée un prélèvement ou une entrée qui revient chaque mois (nom, montant, jour, catégorie) | 🔴 | ✅ | M2 | |
| F-018 | Les échéances sont ajoutées automatiquement à la bonne date | 🔴 | ✅ | M2 | Le 31 devient le dernier jour des mois courts |
| F-019 | L'utilisateur modifie le montant d'une seule échéance sans changer les autres | 🔴 | ✅ | M2 | Depuis l'opération elle-même |
| F-020 | L'utilisateur modifie le montant pour toutes les échéances suivantes, et éventuellement celle du mois en cours | 🔴 | ✅ | M2 | Depuis Réglages |
| F-021 | L'utilisateur met un prélèvement en pause | 🟡 | ✅ | M2 | |
| F-022 | Une échéance supprimée n'est pas recréée | 🟠 | ✅ | M2 | |

## Catégories et résumé
| ID | Fonctionnalité | Priorité | Statut | Milestone | Notes |
|---|---|---|---|---|---|
| F-023 | L'app propose des catégories par défaut (courses, logement, transport, abonnements, loisirs, santé, retraits, salaire, autres) | 🟠 | ✅ | M2 | |
| F-024 | L'utilisateur crée, modifie ou supprime une catégorie : nom, couleur, pictogramme, entrée ou sortie | 🟠 | ✅ | M2 | 15 pictogrammes, 9 couleurs |
| F-025 | L'utilisateur voit ses dépenses du mois par catégorie, en montant et en pourcentage | 🟠 | ✅ | M2 | Demi-anneau |
| F-026 | L'utilisateur compare ses entrées et ses sorties du mois | 🟠 | ✅ | M2 | |
| F-027 | L'utilisateur voit l'évolution de ses sorties sur 6 mois | 🟡 | ✅ | M2 | |
| F-028 | L'utilisateur voit ses dépenses courantes des 7 derniers jours sur l'accueil | 🟡 | ✅ | M2 | Hors prélèvements, pour garder une échelle lisible |

## Tickets de caisse
| ID | Fonctionnalité | Priorité | Statut | Milestone | Notes |
|---|---|---|---|---|---|
| F-029 | L'utilisateur photographie un ticket depuis l'accueil ou le formulaire de sortie | 🔴 | ✅ | M3 | Ouvre l'appareil photo arrière |
| F-030 | L'app lit le montant total, la date et le magasin ; l'utilisateur vérifie avant d'enregistrer | 🔴 | ✅ | M3 | Ignore TVA, HT, espèces données, monnaie rendue |
| F-031 | La photo reste jointe à la dépense ; l'utilisateur peut la revoir, la reprendre ou la retirer | 🟠 | ✅ | M3 | Compressée en JPEG 1600 px |
| F-032 | La lecture des tickets fonctionne hors ligne dès le premier scan | 🟠 | 📝 | M5 | Aujourd'hui, le moteur est téléchargé au premier scan |

## Données et application
| ID | Fonctionnalité | Priorité | Statut | Milestone | Notes |
|---|---|---|---|---|---|
| F-033 | Les données restent uniquement sur le téléphone, sans compte ni serveur | 🔴 | ✅ | M0 | |
| F-034 | L'utilisateur exporte et importe une sauvegarde complète, photos comprises | 🟠 | ✅ | M1 | L'import remplace tout |
| F-035 | L'utilisateur installe l'app sur l'écran d'accueil de son téléphone | 🟠 | 🚧 | M4 | Prêt côté code ; HTTPS requis |
| F-036 | L'app fonctionne sans connexion | 🟠 | 🚧 | M4 | Service worker prêt ; à vérifier sur téléphone |
| F-037 | L'app est accessible à une adresse sécurisée (HTTPS) | 🟠 | 📝 | M4 | Hébergeur à choisir |

## Plus tard
| ID | Fonctionnalité | Priorité | Statut | Milestone | Notes |
|---|---|---|---|---|---|
| F-038 | Version Android native | ⚪ | 📝 | — | Plan initial : Kotlin, Compose, Room, CameraX, ML Kit |
| F-039 | L'utilisateur importe un relevé bancaire (CSV) | ⚪ | 📝 | — | Alternative simple à la synchronisation bancaire |

## Hors périmètre
- Synchronisation automatique avec la banque : exige un agrégateur agréé (DSP2), payant et complexe.
- Compte en ligne, serveur ou synchronisation entre appareils.
- Envoi des photos de tickets à un service d'IA en ligne.

## Questions ouvertes
À traiter avec le questionnaire fonctionnalités :
- Protéger l'app par un code ou l'empreinte digitale ? Les données financières sont sur le téléphone.
- Budgets par catégorie (« 300 € de courses par mois ») avec alerte de dépassement ?
- Virements entre deux comptes, comptés comme une seule opération ?
- Récurrences autres que mensuelles (hebdomadaire, trimestrielle, annuelle) ?
- Recherche dans les opérations (libellé, montant) ?
- Mode sombre ?
- Rappel de sauvegarde régulière ?
