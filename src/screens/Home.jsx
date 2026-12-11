import { useState } from 'preact/hooks';
import { Bars } from '../components/Charts.jsx';
import { IconArrowDown, IconArrowUp, IconCamera, IconChevronDown, IconRepeat, IconWarning } from '../components/Icons.jsx';
import { TxRow } from '../components/TxRow.jsx';
import {
  ALERT_COPY, alertState, balanceOf, dayLabel, formatMoney, marginToLimit, monthOf, monthSummary, toISODate,
  today, upcomingThisMonth
} from '../logic.js';
import { useBudget } from '../store.jsx';

const WEEKDAYS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];

function statusLine(state, balance, limit) {
  const margin = marginToLimit(balance, limit);
  if (state === 'limit')
    return margin < 0 ? `Limite dépassée de ${formatMoney(-margin)}` : 'Limite de découvert atteinte';
  if (state === 'near') return `Plus que ${formatMoney(margin)} avant la limite de découvert`;
  if (state === 'overdraft') return `À découvert. ${formatMoney(margin)} avant la limite`;
  return limit ? `Découvert autorisé : ${formatMoney(limit)}` : 'Aucun découvert autorisé';
}

export function Home({ onOpenTx, onScan, onGoTo }) {
  const { account, accounts, transactions, categories, recurring, setActiveAccount } = useBudget();
  const [pickAccount, setPickAccount] = useState(false);

  const balance = balanceOf(account, transactions);
  const state = alertState(balance, account.overdraftLimit);
  const ym = monthOf(today());
  const month = monthSummary(transactions, account.id, ym);
  const upcoming = upcomingThisMonth(recurring, transactions, account.id);
  const upcomingTotal = upcoming.reduce((s, o) => s + (o.rule.type === 'in' ? -o.rule.amount : o.rule.amount), 0);
  const projected = balance - upcomingTotal;
  const projectedState = alertState(projected, account.overdraftLimit);

  // Sorties des 7 derniers jours pour la carte du solde.
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = toISODate(d);
    const value = transactions
      // Dépenses courantes : les prélèvements (loyer…) écraseraient l'échelle du quotidien.
      .filter((t) => t.accountId === account.id && t.type === 'out' && t.method !== 'debit' && t.date === iso)
      .reduce((s, t) => s + t.amount, 0);
    week.push({ label: i === 0 ? 'auj.' : WEEKDAYS[d.getDay()], value, highlight: true });
  }

  const weekTotal = week.reduce((sum, d) => sum + d.value, 0);

  const recent = transactions
    .filter((t) => t.accountId === account.id && t.date <= today())
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 6);
  const catById = Object.fromEntries(categories.map((c) => [c.id, c]));

  return (
    <div class="screen">
      <header class="topbar">
        <h1 class="brand">Budgora</h1>
        {accounts.length > 1 ? (
          <div class="account-picker">
            <button class="pill" aria-expanded={pickAccount} onClick={() => setPickAccount((v) => !v)}>
              {account.name} <IconChevronDown size={18} />
            </button>
            {pickAccount && (
              <ul class="menu" role="listbox" aria-label="Choisir un compte">
                {accounts.map((a) => (
                  <li key={a.id}>
                    <button role="option" aria-selected={a.id === account.id}
                      onClick={() => { setActiveAccount(a.id); setPickAccount(false); }}>
                      <span>{a.name}</span>
                      <span class="menu-amount">{formatMoney(balanceOf(a, transactions))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <span class="account-name">{account.name}</span>
        )}
      </header>

      <section class={`balance-card state-${state}`} aria-live="polite">
        <p class="balance-head">Solde</p>
        <p class="balance-amount">{formatMoney(balance)}</p>
        <p class="balance-status">
          {state !== 'ok' && <IconWarning size={18} />}
          {statusLine(state, balance, account.overdraftLimit)}
        </p>
        <div class="balance-week">
          {weekTotal > 0 ? (
            <>
              <Bars bars={week} height={72} color="var(--hero-bar)" />
              <p class="balance-week-caption">{formatMoney(weekTotal)} dépensés en 7 jours, hors prélèvements</p>
            </>
          ) : (
            <p class="balance-week-caption">Aucune dépense courante ces 7 derniers jours</p>
          )}
        </div>
      </section>

      <label class="scan-cta">
        <IconCamera />
        <span>
          <strong>Photographier un ticket</strong>
          <small>Le montant est lu automatiquement</small>
        </span>
        <input type="file" accept="image/*" capture="environment" class="visually-hidden"
          onChange={(e) => { const f = e.currentTarget.files[0]; e.currentTarget.value = ''; if (f) onScan(f); }} />
      </label>

      <div class="tiles">
        <article class="tile">
          <IconArrowDown class="tile-icon in" />
          <p class="tile-value">{formatMoney(month.income)}</p>
          <p class="tile-label">Entrées ce mois-ci</p>
        </article>
        <article class="tile">
          <IconArrowUp class="tile-icon out" />
          <p class="tile-value">{formatMoney(month.spending)}</p>
          <p class="tile-label">Sorties ce mois-ci</p>
        </article>
        <article class="tile tile-wide">
          <IconRepeat class="tile-icon" />
          {upcoming.length ? (
            <>
              <p class="tile-value">{formatMoney(projected)}</p>
              <p class="tile-label">
                Solde après {upcoming.length === 1 ? 'le prélèvement' : `les ${upcoming.length} prélèvements`} à venir ce mois-ci
                {projectedState !== 'ok' && projectedState !== state && (
                  <strong class={`projected-warn state-text-${projectedState}`}> ({ALERT_COPY[projectedState].title.toLowerCase()})</strong>
                )}
              </p>
              <p class="tile-sub">Prochain : {upcoming[0].rule.label}, {dayLabel(upcoming[0].date).toLowerCase()}, {formatMoney(upcoming[0].rule.amount)}</p>
            </>
          ) : (
            <>
              <p class="tile-value small">Aucun prélèvement à venir ce mois-ci</p>
              <button class="link-btn" onClick={() => onGoTo('settings')}>Gérer les prélèvements récurrents</button>
            </>
          )}
        </article>
      </div>

      <section class="card">
        <div class="card-head">
          <h2>Dernières opérations</h2>
          {recent.length > 0 && <button class="link-btn" onClick={() => onGoTo('operations')}>Tout voir</button>}
        </div>
        {recent.length ? (
          <ul class="tx-list">
            {recent.map((t) => <TxRow key={t.id} tx={t} category={catById[t.categoryId]} onOpen={onOpenTx} />)}
          </ul>
        ) : (
          <p class="empty">Aucune opération pour l’instant. Ajoutez votre première entrée ou sortie avec le bouton +.</p>
        )}
      </section>
    </div>
  );
}
