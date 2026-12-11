// Graphiques en SVG, sans bibliothèque.
import { formatMoneyShort } from '../logic.js';

/** Demi-anneau des dépenses par catégorie. segments: [{ value, color, name }] */
export function HalfDonut({ segments, size = 260, stroke = 34 }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const h = size / 2 + stroke / 2;
  const gap = segments.length > 1 ? 0.035 : 0; // petit espace entre les segments (radians)
  let angle = Math.PI;
  const arcs = [];
  if (total > 0) {
    for (const s of segments) {
      const sweep = (s.value / total) * Math.PI;
      const a0 = angle + gap / 2;
      const a1 = angle + Math.max(sweep - gap / 2, gap / 2 + 0.001);
      angle += sweep;
      const p = (a) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
      arcs.push(
        <path key={s.name} d={`M ${p(a0)} A ${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`}
          stroke={s.color} stroke-width={stroke} fill="none" stroke-linecap="round">
          <title>{`${s.name} : ${formatMoneyShort(s.value)}`}</title>
        </path>
      );
    }
  }
  return (
    <svg class="half-donut" viewBox={`0 0 ${size} ${h}`} role="img"
      aria-label={total ? 'Répartition des dépenses par catégorie' : 'Aucune dépense ce mois-ci'}>
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} stroke="var(--track)" stroke-width={stroke}
        fill="none" stroke-linecap="round" />
      {arcs}
    </svg>
  );
}

/** Barres verticales arrondies. bars: [{ label, value, highlight }] */
export function Bars({ bars, height = 120, color = 'var(--indigo)', muted = 'var(--track)', showValues = false }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <div class="bars" style={{ '--bars-h': `${height}px` }}>
      {bars.map((b) => (
        <div class="bar-col" key={b.label}>
          {showValues && <span class="bar-value">{b.value ? formatMoneyShort(b.value) : ''}</span>}
          <div class="bar-track">
            <div class="bar-fill" title={formatMoneyShort(b.value)}
              style={{ height: `${Math.max(6, (b.value / max) * 100)}%`, background: b.highlight ? color : muted }} />
          </div>
          <span class="bar-label">{b.label}</span>
        </div>
      ))}
    </div>
  );
}
