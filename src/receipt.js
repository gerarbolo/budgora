// Analyse du texte lu sur un ticket de caisse : montant total, date et magasin.

const AMOUNT_RE = /(\d{1,5})\s?[.,]\s?(\d{2})(?!\d)/g;
// Par ordre de confiance : la ligne « total », puis le paiement par carte.
// La somme remise en espèces est ignorée : elle dépasse le total quand la caisse rend la monnaie.
const TOTAL_WORDS = /(total|ttc|a\s?payer|à\s?payer|net\s?a|montant|du\s?:)/i;
const CARD_WORDS = /(\bcb\b|carte|regl)/i;
const IGNORE_WORDS = /(tva|h\.?t\.?\b|rendu|monnaie|esp[eè]ces|remise|economie|économie|fidelit|cagnotte|points?)/i;

function amountsIn(line) {
  const out = [];
  for (const m of line.matchAll(AMOUNT_RE)) out.push(parseInt(m[1], 10) * 100 + parseInt(m[2], 10));
  return out;
}

/** Extrait montant total (centimes), date (AAAA-MM-JJ) et nom du magasin. */
export function parseReceipt(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  const totals = [];
  const card = [];
  const other = [];
  for (const line of lines) {
    if (IGNORE_WORDS.test(line)) continue;
    const found = amountsIn(line).filter((a) => a > 0 && a < 1_000_000);
    if (TOTAL_WORDS.test(line)) totals.push(...found);
    else if (CARD_WORDS.test(line)) card.push(...found);
    else other.push(...found);
  }
  const best = [totals, card, other].find((list) => list.length);
  const amount = best ? Math.max(...best) : null;

  let date = null;
  const dm = text.match(/(\d{2})[\/.-](\d{2})[\/.-](\d{2,4})/);
  if (dm) {
    const [, dd, mm, yy] = dm;
    const year = yy.length === 2 ? `20${yy}` : yy;
    if (+mm >= 1 && +mm <= 12 && +dd >= 1 && +dd <= 31) date = `${year}-${mm}-${dd}`;
  }

  const merchantLine = lines.find((l) => /[a-zA-Zéèà]{3,}/.test(l) && !/ticket|bienvenue|tel|t[ée]l[ée]phone|siret/i.test(l));
  const merchant = merchantLine ? merchantLine.replace(/[^\p{L}\p{N}' &-]/gu, '').trim().slice(0, 40) : '';

  return { amount, date, merchant };
}
