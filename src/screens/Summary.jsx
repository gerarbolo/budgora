import { useState } from 'preact/hooks';
import { Bars, HalfDonut } from '../components/Charts.jsx';
import { addMonths, formatMoney, monthOf, monthShort, monthSummary, today } from '../logic.js';
import { useBudget } from '../store.jsx';
import { MonthSwitcher } from './Operations.jsx';

export function Summary() {
  const { account, transactions, categories } = useBudget();
  const [ym, setYm] = useState(monthOf(today()));
  const s = monthSummary(transactions, account.id, ym);

  const segments = [...s.byCategory.entries()]
    .map(([id, value]) => {
      const c = categories.find((x) => x.id === id);
      return { name: c?.name || 'Sans catégorie', color: c?.color || '#C7CDD3', value };
    })
    .sort((a, b) => b.value - a.value);

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const m = addMonths(ym, -i);
    months.push({ label: monthShort(m), value: monthSummary(transactions, account.id, m).spending, highlight: m === ym });
  }
  const diff = s.income - s.spending;

  return (
    <div class="screen">
      <header class="topbar"><h1>Résumé</h1></header>
      <MonthSwitcher ym={ym} onChange={setYm} />

      <section class="card">
        <h2>Dépenses par catégorie</h2>
        <div class="donut-wrap">
          <HalfDonut segments={segments} />
          <div class="donut-center">
            <p class="donut-total">{formatMoney(s.spending)}</p>
            <p class="muted">dépensés</p>
          </div>
        </div>
        {segments.length ? (
          <ul class="legend">
            {segments.map((x) => (
              <li key={x.name}>
                <span class="dot" style={{ background: x.color }} />
                <span class="legend-name">{x.name}</span>
                <span class="legend-pct">{Math.round((x.value / s.spending) * 100)} %</span>
                <span class="legend-amount">{formatMoney(x.value)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p class="empty">Aucune dépense ce mois-ci.</p>
        )}
      </section>

      <section class="card">
        <h2>Entrées et sorties</h2>
        <dl class="io">
          <div><dt>Entrées</dt><dd class="is-in">+{formatMoney(s.income)}</dd></div>
          <div><dt>Sorties</dt><dd>−{formatMoney(s.spending)}</dd></div>
          <div class="io-total"><dt>Différence</dt><dd class={diff < 0 ? 'is-neg' : 'is-in'}>{diff >= 0 ? '+' : ''}{formatMoney(diff)}</dd></div>
        </dl>
      </section>

      <section class="card">
        <h2>Sorties sur 6 mois</h2>
        <Bars bars={months} height={150} showValues />
      </section>
    </div>
  );
}
