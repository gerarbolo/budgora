// Pictogrammes des catégories : même grille 24 px et même trait que les icônes de l'app.
const P = {
  cart: <><path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L19.5 8H6.2" /><circle cx="9" cy="19" r="1.4" /><circle cx="17" cy="19" r="1.4" /></>,
  home: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  car: <><path d="M5 16V11.5L7 7h10l2 4.5V16" /><path d="M4 16h16v2.5H4z" /><circle cx="8" cy="13" r=".8" /><circle cx="16" cy="13" r=".8" /></>,
  repeat: <><path d="M17 3l3 3-3 3" /><path d="M4 12V10a4 4 0 0 1 4-4h12" /><path d="M7 21l-3-3 3-3" /><path d="M20 12v2a4 4 0 0 1-4 4H4" /></>,
  ticket: <><path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z" /><path d="M14 7v10" stroke-dasharray="2 2.2" /></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  cash: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 9.5v5M18 9.5v5" /></>,
  wallet: <><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6H18v3" /><rect x="4" y="9" width="16" height="10" rx="2" /><circle cx="16" cy="14" r="1" /></>,
  food: <><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10" /><path d="M17 21V3c-2 1.5-3 4-3 7h3" /></>,
  gift: <><rect x="4" y="9" width="16" height="11" rx="1.5" /><path d="M3 9h18M12 9v11" /><path d="M12 9S10.5 4 8 5s.5 4 4 4zM12 9s1.5-5 4-4-.5 4-4 4z" /></>,
  plane: <path d="M10.5 13.5 4 11l1.5-1.5 7 1 4-4c1-1 2.5-1.3 3-.8s.2 2-.8 3l-4 4 1 7L14 21l-2.5-6.5-3 3V20L7 21l-1-3-3-1 1-1.5h2.5z" />,
  phone: <><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></>,
  bolt: <path d="M13 3 5 14h6l-1 7 8-11h-6z" />,
  child: <><circle cx="12" cy="6" r="2.5" /><path d="M8 21v-6l-2-3 3-2h6l3 2-2 3v6" /></>,
  dots: <><circle cx="6" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="18" cy="12" r="1.3" /></>
};

export const CATEGORY_ICONS = Object.keys(P);
export const ICON_LABELS = {
  cart: 'Chariot', home: 'Maison', car: 'Voiture', repeat: 'Abonnement', ticket: 'Billet', heart: 'Cœur', cash: 'Billets',
  wallet: 'Portefeuille', food: 'Repas', gift: 'Cadeau', plane: 'Avion', phone: 'Téléphone', bolt: 'Énergie', child: 'Enfant', dots: 'Divers'
};

/** Icône par défaut d'après le nom, pour les catégories créées avant les icônes. */
export function guessIcon(name = '') {
  const n = name.toLowerCase();
  const rules = [
    ['cart', /course|super|march/], ['home', /logement|loyer|maison/], ['car', /transport|voiture|essence|carbu/],
    ['repeat', /abonn/], ['ticket', /loisir|sortie|ciné/], ['heart', /santé|sante|pharma|médec/],
    ['cash', /retrait|espèce/], ['wallet', /salaire|revenu|paie/], ['food', /resto|repas/], ['gift', /cadeau/],
    ['plane', /voyage|vacance/], ['phone', /télé|phone|internet/], ['bolt', /énergie|electric|gaz/], ['child', /enfant|école/]
  ];
  return rules.find(([, re]) => re.test(n))?.[0] || 'dots';
}

export function CategoryIcon({ icon, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {P[icon] || P.dots}
    </svg>
  );
}
