import { METHODS, formatMoney } from '../logic.js';
import { CategoryIcon } from './CategoryIcon.jsx';
import { IconReceipt, IconRepeat } from './Icons.jsx';

const METHOD_LABELS = { ...METHODS, deposit: 'Dépôt' };

/** « Carte, courses » ; on ne répète pas la catégorie quand elle redit le moyen (« Retrait, retraits »). */
function metaText(tx, category) {
  const method = METHOD_LABELS[tx.method] || 'Autre';
  if (!category) return method;
  const cat = category.name.toLowerCase();
  return cat.startsWith(method.toLowerCase().slice(0, 6)) ? method : `${method}, ${cat}`;
}

export function TxRow({ tx, category, onOpen }) {
  const isIn = tx.type === 'in';
  return (
    <li>
      <button class="tx-row" onClick={() => onOpen(tx)}>
        <span class="tx-badge" style={{ '--cat': category?.color || '#8A94A0' }} aria-hidden="true">
          <CategoryIcon icon={category?.icon} />
        </span>
        <span class="tx-main">
          <span class="tx-label">{tx.label}</span>
          <span class="tx-meta">
            {metaText(tx, category)}
            {tx.recurringId && <IconRepeat size={14} aria-label="récurrent" />}
            {tx.receiptId && <IconReceipt size={14} aria-label="ticket joint" />}
          </span>
        </span>
        <span class={`tx-amount ${isIn ? 'is-in' : ''}`}>
          {isIn ? '+' : '−'}{formatMoney(Math.abs(tx.amount))}
        </span>
      </button>
    </li>
  );
}
