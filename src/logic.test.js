import { describe, expect, it } from 'vitest';
import {
  alertState, balanceOf, dueRecurring, formatMoney, monthSummary, occurrenceDate, parseAmount, upcomingThisMonth
} from './logic.js';
import { parseReceipt } from './receipt.js';

const euros = (n) => Math.round(n * 100);
const state = (balance, limit) => alertState(euros(balance), euros(limit));

describe('alertes de découvert (limite 500 €)', () => {
  it('solde positif ou nul : aucune alerte', () => {
    expect(state(120, 500)).toBe('ok');
    expect(state(0, 500)).toBe('ok');
  });
  it('passage sous zéro : à découvert', () => {
    expect(state(-0.01, 500)).toBe('overdraft');
    expect(state(-449.99, 500)).toBe('overdraft');
  });
  it('à 50 € ou moins de la limite : limite proche', () => {
    expect(state(-450, 500)).toBe('near');
    expect(state(-499.99, 500)).toBe('near');
  });
  it('limite atteinte ou dépassée', () => {
    expect(state(-500, 500)).toBe('limit');
    expect(state(-620, 500)).toBe('limit');
  });
});

describe('alertes sans découvert autorisé', () => {
  it('à 50 € ou moins de zéro : limite proche', () => {
    expect(state(60, 0)).toBe('ok');
    expect(state(30, 0)).toBe('near');
  });
  it('zéro ou négatif : limite atteinte', () => {
    expect(state(0, 0)).toBe('limit');
    expect(state(-1, 0)).toBe('limit');
  });
});

describe('solde', () => {
  const account = { id: 'a', openingBalance: euros(100) };
  const tx = [
    { accountId: 'a', type: 'in', amount: euros(50), date: '2026-12-01' },
    { accountId: 'a', type: 'out', amount: euros(30), date: '2026-12-02' },
    { accountId: 'a', type: 'out', amount: euros(999), date: '2026-12-20' }, // à venir
    { accountId: 'b', type: 'out', amount: euros(500), date: '2026-12-02' } // autre compte
  ];
  it('ignore les opérations futures et les autres comptes', () => {
    expect(balanceOf(account, tx, '2026-12-11')).toBe(euros(120));
  });
  it('résumé du mois', () => {
    const s = monthSummary(tx, 'a', '2026-12');
    expect(s.income).toBe(euros(50));
    expect(s.spending).toBe(euros(1029));
  });
});

describe('prélèvements récurrents', () => {
  const rule = { id: 'r', accountId: 'a', type: 'out', label: 'Loyer', amount: euros(700), day: 31, startMonth: '2026-10', skipped: [] };

  it('le 31 devient le dernier jour des mois courts', () => {
    expect(occurrenceDate(rule, '2026-11')).toBe('2026-11-30');
    expect(occurrenceDate(rule, '2027-02')).toBe('2027-02-28');
  });
  it('crée chaque échéance passée une seule fois', () => {
    const due = dueRecurring([rule], [], '2026-12-11');
    expect(due.map((t) => t.date)).toEqual(['2026-10-31', '2026-11-30']);
    const again = dueRecurring([rule], due, '2026-12-11');
    expect(again).toEqual([]);
  });
  it('ne recrée pas une échéance supprimée', () => {
    expect(dueRecurring([{ ...rule, skipped: ['2026-11'] }], [], '2026-12-11').map((t) => t.date)).toEqual(['2026-10-31']);
  });
  it('rien pour une règle en pause', () => {
    expect(dueRecurring([{ ...rule, paused: true }], [], '2026-12-11')).toEqual([]);
  });
  it('liste les échéances encore à venir ce mois-ci', () => {
    const up = upcomingThisMonth([rule], [], 'a', '2026-12-11');
    expect(up.map((o) => o.date)).toEqual(['2026-12-31']);
  });
});

describe('saisie et affichage des montants', () => {
  it('lit les formats français', () => {
    expect(parseAmount('12,5')).toBe(1250);
    expect(parseAmount('1 250,40')).toBe(125040);
    expect(parseAmount('3.99 €')).toBe(399);
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('1,234')).toBeNull();
  });
  it('utilise le vrai signe moins', () => {
    expect(formatMoney(-20860)).toMatch(/^−208,60\s€$/);
  });
});

describe('lecture des tickets', () => {
  it('prend le total, pas la TVA ni les lignes d’articles', () => {
    const r = parseReceipt('CARREFOUR MARKET\nPAIN 1,20\nTVA 5,5% 0,12\nTOTAL TTC 23,45\nCB 23,45\n11/12/26 10:32');
    expect(r).toEqual({ amount: 2345, date: '2026-12-11', merchant: 'CARREFOUR MARKET' });
  });
  it('se rabat sur le plus grand montant sans mot « total »', () => {
    expect(parseReceipt('BOULANGERIE\nBAGUETTE 1,10\nCROISSANT 1,30\n2,40').amount).toBe(240);
  });
  it('ignore les espèces données et la monnaie rendue', () => {
    expect(parseReceipt('TOTAL 18,20\nESPECES 20,00\nRENDU 1,80').amount).toBe(1820);
  });
  it('utilise le paiement carte quand la ligne total est illisible', () => {
    expect(parseReceipt('PAIN 2,40\nFROMAGE 6,85\nT0T4L 9,25\nCB 9,25').amount).toBe(925);
  });
  it('renvoie null quand aucun montant n’est lisible', () => {
    expect(parseReceipt('MERCI DE VOTRE VISITE').amount).toBeNull();
  });
});
