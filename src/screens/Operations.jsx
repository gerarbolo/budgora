import { useState } from 'preact/hooks';
import { IconChevronLeft, IconChevronRight } from '../components/Icons.jsx';
import { Chips } from '../components/Sheet.jsx';
import { TxRow } from '../components/TxRow.jsx';
import { addMonths, dayLabel, formatMoney, monthLabel, monthOf, signed, today } from '../logic.js';
import { useBudget } from '../store.jsx';

export function MonthSwitcher({ ym, onChange }) {
  const current = monthOf(today());
  return (
    <div class="month-switch">
      <button class="icon-btn" onClick={() => onChange(addMonths(ym, -1))} aria-label="Mois précédent"><IconChevronLeft /></button>
      <span aria-live="polite">{monthLabel(ym)}</span>
      <button class="icon-btn" onClick={() => onChange(addMonths(ym, 1))} disabled={ym >= current} aria-label="Mois suivant">
        <IconChevronRight />
      </button>
    </div>
  );
}

export function Operations({ onOpenTx }) {
  const { account, transactions, categories } = useBudget();
  const [ym, setYm] = useState(monthOf(today()));
  const [filter, setFilter] = useState('all');
  const catById = Object.fromEntries(categories.map((c) => [c.id, c]));

  const list = transactions
    .filter((t) => t.accountId === account.id && monthOf(t.date) === ym)
    .filter((t) => filter === 'all' || t.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));

  const groups = [];
  for (const t of list) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.date) last.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }
  const net = list.reduce((s, t) => s + signed(t), 0);

  return (
    <div class="screen">
      <header class="topbar"><h1>Opérations</h1></header>
      <MonthSwitcher ym={ym} onChange={setYm} />
      <div class="filter-row">
        <Chips label="Filtrer" value={filter} onChange={setFilter}
          options={[{ value: 'all', label: 'Tout' }, { value: 'in', label: 'Entrées' }, { value: 'out', label: 'Sorties' }]} />
        {list.length > 0 && <span class="net">{net >= 0 ? '+' : ''}{formatMoney(net)}</span>}
      </div>

      {groups.length ? (
        groups.map((g) => (
          <section class="card day-group" key={g.date}>
            <h2 class="day-title">{dayLabel(g.date)}{g.date > today() && ' (à venir)'}</h2>
            <ul class="tx-list">
              {g.items.map((t) => <TxRow key={t.id} tx={t} category={catById[t.categoryId]} onOpen={onOpenTx} />)}
            </ul>
          </section>
        ))
      ) : (
        <p class="empty card">Aucune opération en {monthLabel(ym)}.</p>
      )}
    </div>
  );
}
