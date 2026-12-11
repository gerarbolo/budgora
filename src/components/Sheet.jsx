// Panneau qui monte du bas de l'écran (formulaires).
import { useEffect, useRef, useState } from 'preact/hooks';
import { IconClose } from './Icons.jsx';

/**
 * dismissible=false : ni le fond ni Échap ne ferment le panneau (écran de bienvenue),
 * seul le bouton × le fait.
 */
export function Sheet({ title, onClose, children, dismissible = true }) {
  const ref = useRef(null);
  // Le fond ne ferme le panneau que si le clic y a aussi commencé. Sinon, sélectionner
  // le texte d'un champ à la souris et relâcher hors du panneau fermerait le formulaire
  // (le navigateur envoie alors le « click » au fond). Voir Docs/KNOWLEDGES.md, K-005.
  const pressedOnBackdrop = useRef(false);
  useEffect(() => {
    const onKey = (e) => dismissible && e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.activeElement;
    // Le formulaire a pu placer le curseur dans un champ : on ne le lui reprend pas.
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    document.body.classList.add('sheet-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('sheet-open');
      prev?.focus?.();
    };
  }, []);
  return (
    <div class="sheet-backdrop"
      onPointerDown={(e) => { pressedOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => {
        if (dismissible && pressedOnBackdrop.current && e.target === e.currentTarget) onClose();
        pressedOnBackdrop.current = false;
      }}>
      <section class="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header class="sheet-head">
          <h2>{title}</h2>
          <button class="icon-btn" onClick={onClose} aria-label="Fermer"><IconClose /></button>
        </header>
        <div class="sheet-body">{children}</div>
      </section>
    </div>
  );
}

/** Choix exclusif en boutons pilules. */
export function Chips({ options, value, onChange, label }) {
  return (
    <div class="chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button type="button" role="radio" aria-checked={value === o.value} key={o.value}
          class={`chip ${value === o.value ? 'is-on' : ''}`} onClick={() => onChange(o.value)}>
          {o.color && <span class="dot" style={{ background: o.color }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Empêche une action asynchrone (enregistrer, supprimer) d'être lancée deux fois
 * pendant qu'elle tourne. Renvoie [occupé, envelopper].
 */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const guard = (fn) => async (...args) => {
    if (running.current) {
      args[0]?.preventDefault?.();
      return;
    }
    running.current = true;
    setBusy(true);
    try {
      await fn(...args);
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return [busy, guard];
}
