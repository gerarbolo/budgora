// Calculs du budget. Tous les montants sont en centimes (entiers) pour éviter les erreurs d'arrondi.

export const NEAR_LIMIT_MARGIN = 5000; // 50 € avant la limite de découvert

const pad = (n) => String(n).padStart(2, '0');
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toISODate(new Date());
export const monthOf = (iso) => iso.slice(0, 7);
export const daysInMonth = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
export const addMonths = (ym, n) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
// Vrai signe moins typographique (U+2212) plutôt que le trait d'union.
const minus = (s) => s.replace(/^-/, '\u2212').replace(/\u00a0-/, '\u00a0\u2212');
export const formatMoney = (cents) => minus(euro.format(cents / 100));
export const formatMoneyShort = (cents) =>
  minus(new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(cents / 100)) + '\u00a0€';

/** "12,5" ou "12.50" → 1250. Renvoie null si illisible. */
export function parseAmount(text) {
  if (text == null) return null;
  const clean = String(text).replace(/\s/g, '').replace('€', '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
  return Math.round(parseFloat(clean) * 100);
}
export const centsToInput = (cents) => (cents / 100).toFixed(2).replace('.', ',');

export const signed = (t) => (t.type === 'in' ? t.amount : -t.amount);

/** Solde à une date donnée (opérations futures exclues). */
export function balanceOf(account, transactions, upTo = today()) {
  let total = account.openingBalance;
  for (const t of transactions) if (t.accountId === account.id && t.date <= upTo) total += signed(t);
  return total;
}

/**
 * État du compte par rapport au découvert autorisé (limit, en centimes positifs).
 * - limit    : la limite de découvert est atteinte ou dépassée
 * - near     : il reste 50 € ou moins avant la limite
 * - overdraft: le compte est à découvert, avec plus de 50 € de marge
 * - ok       : solde positif ou nul
 */
export function alertState(balance, limit) {
  if (balance <= -limit && (balance < 0 || limit === 0)) return 'limit';
  if (balance <= -limit + NEAR_LIMIT_MARGIN) return 'near';
  if (balance < 0) return 'overdraft';
  return 'ok';
}
export const SEVERITY = { ok: 0, overdraft: 1, near: 2, limit: 3 };

export const ALERT_COPY = {
  ok: { title: 'Solde positif', body: '' },
  overdraft: { title: 'Vous êtes à découvert', body: 'Le solde est passé sous zéro.' },
  near: { title: 'Limite de découvert proche', body: 'Il reste 50 € ou moins avant la limite.' },
  limit: { title: 'Limite de découvert atteinte', body: 'Évitez toute nouvelle dépense sur ce compte.' }
};

/** Marge restante avant la limite de découvert. */
export const marginToLimit = (balance, limit) => balance + limit;

/** Date d'une échéance récurrente pour un mois donné (le 31 devient le dernier jour du mois). */
export const occurrenceDate = (rule, ym) => `${ym}-${pad(Math.min(rule.day, daysInMonth(ym)))}`;

/**
 * Crée les opérations des prélèvements récurrents arrivés à échéance.
 * Une échéance supprimée par l'utilisateur est mémorisée dans rule.skipped et n'est pas recréée.
 */
export function dueRecurring(rules, transactions, now = today()) {
  const existing = new Set(transactions.filter((t) => t.recurringId).map((t) => `${t.recurringId}|${t.recurringMonth}`));
  const created = [];
  const current = monthOf(now);
  for (const rule of rules) {
    if (rule.paused) continue;
    for (let ym = rule.startMonth; ym <= current; ym = addMonths(ym, 1)) {
      const date = occurrenceDate(rule, ym);
      if (date > now) break;
      const key = `${rule.id}|${ym}`;
      if (existing.has(key) || (rule.skipped || []).includes(ym)) continue;
      created.push({
        accountId: rule.accountId,
        type: rule.type,
        method: rule.type === 'in' ? 'transfer' : 'debit',
        amount: rule.amount,
        label: rule.label,
        categoryId: rule.categoryId,
        date,
        recurringId: rule.id,
        recurringMonth: ym
      });
    }
  }
  return created;
}

/** Échéances récurrentes encore à venir ce mois-ci pour un compte. */
export function upcomingThisMonth(rules, transactions, accountId, now = today()) {
  const ym = monthOf(now);
  const done = new Set(transactions.filter((t) => t.recurringMonth === ym).map((t) => t.recurringId));
  return rules
    .filter((r) => !r.paused && r.accountId === accountId && r.startMonth <= ym && !done.has(r.id))
    .filter((r) => !(r.skipped || []).includes(ym))
    .map((r) => ({ rule: r, date: occurrenceDate(r, ym) }))
    .filter((o) => o.date > now)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Totaux d'un mois : entrées, sorties, et sorties par catégorie. */
export function monthSummary(transactions, accountId, ym) {
  let income = 0;
  let spending = 0;
  const byCategory = new Map();
  for (const t of transactions) {
    if (t.accountId !== accountId || monthOf(t.date) !== ym) continue;
    if (t.type === 'in') income += t.amount;
    else {
      spending += t.amount;
      byCategory.set(t.categoryId, (byCategory.get(t.categoryId) || 0) + t.amount);
    }
  }
  return { income, spending, byCategory };
}

export const METHODS = {
  card: 'Carte',
  cash: 'Retrait',
  debit: 'Prélèvement',
  transfer: 'Virement',
  other: 'Autre'
};

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const monthLabel = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
export const monthShort = (ym) => MONTHS_SHORT[Number(ym.slice(5, 7)) - 1];
export function dayLabel(iso) {
  const t = today();
  if (iso === t) return 'Aujourd’hui';
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (iso === toISODate(y)) return 'Hier';
  const [yy, mm, dd] = iso.split('-').map(Number);
  return `${dd} ${MONTHS[mm - 1]}${yy !== new Date().getFullYear() ? ' ' + yy : ''}`;
}
