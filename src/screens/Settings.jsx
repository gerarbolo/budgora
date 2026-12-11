import { useState } from 'preact/hooks';
import { exportAll, importAll } from '../db.js';
import { Chips, Sheet, useBusy } from '../components/Sheet.jsx';
import { CATEGORY_ICONS, CategoryIcon, ICON_LABELS } from '../components/CategoryIcon.jsx';
import { IconChevronRight, IconPlus } from '../components/Icons.jsx';
import { balanceOf, centsToInput, formatMoney, monthOf, parseAmount, today } from '../logic.js';
import { askNotificationPermission, notificationsGranted, notificationsSupported } from '../notify.js';
import { useBudget } from '../store.jsx';

const PALETTE = ['#4B2BE0', '#6FDCEB', '#FF8A3D', '#B37CF5', '#F25C8A', '#2DBE8C', '#9BCB2E', '#8A94A0', '#E5B800'];

export function Settings() {
  const { accounts, transactions, recurring, categories } = useBudget();
  const [sheet, setSheet] = useState(null); // { kind, item }
  const [notif, setNotif] = useState(notificationsGranted() ? 'granted' : notificationsSupported() ? Notification.permission : 'unsupported');
  const [backupMsg, setBackupMsg] = useState('');
  const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
  const accById = Object.fromEntries(accounts.map((a) => [a.id, a]));

  async function doExport() {
    const data = await exportAll();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `budgora-sauvegarde-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setBackupMsg('Sauvegarde téléchargée.');
  }
  async function doImport(file) {
    if (!file) return;
    try {
      await importAll(JSON.parse(await file.text()));
      location.reload();
    } catch (e) {
      setBackupMsg(e.message.startsWith('Ce fichier') ? e.message : 'Fichier illisible : choisissez une sauvegarde Budgora (.json).');
    }
  }

  return (
    <div class="screen">
      <header class="topbar"><h1>Réglages</h1></header>

      <section class="card">
        <div class="card-head">
          <h2>Comptes</h2>
          <button class="link-btn" onClick={() => setSheet({ kind: 'account', item: null })}><IconPlus size={18} /> Ajouter</button>
        </div>
        <ul class="settings-list">
          {accounts.map((a) => (
            <li key={a.id}>
              <button onClick={() => setSheet({ kind: 'account', item: a })}>
                <span class="sl-main"><strong>{a.name}</strong><small>Découvert autorisé : {formatMoney(a.overdraftLimit)}</small></span>
                <span class="sl-value">{formatMoney(balanceOf(a, transactions))}</span>
                <IconChevronRight size={18} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section class="card">
        <div class="card-head">
          <h2>Prélèvements récurrents</h2>
          <button class="link-btn" onClick={() => setSheet({ kind: 'rule', item: null })}><IconPlus size={18} /> Ajouter</button>
        </div>
        {recurring.length ? (
          <ul class="settings-list">
            {[...recurring].sort((a, b) => a.day - b.day).map((r) => (
              <li key={r.id}>
                <button onClick={() => setSheet({ kind: 'rule', item: r })}>
                  <span class="sl-main">
                    <strong>{r.label}{r.paused && ' (en pause)'}</strong>
                    <small>
                      Le {r.day} de chaque mois{catById[r.categoryId] && `, ${catById[r.categoryId].name.toLowerCase()}`}
                      {accounts.length > 1 && `, ${accById[r.accountId]?.name}`}
                    </small>
                  </span>
                  <span class="sl-value">{r.type === 'in' ? '+' : '−'}{formatMoney(r.amount)}</span>
                  <IconChevronRight size={18} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p class="empty">Loyer, abonnements, assurance… Ajoutez-les une fois : ils seront comptés chaque mois à la bonne date.</p>
        )}
      </section>

      <section class="card">
        <div class="card-head">
          <h2>Catégories</h2>
          <button class="link-btn" onClick={() => setSheet({ kind: 'category', item: null })}><IconPlus size={18} /> Ajouter</button>
        </div>
        <ul class="cat-grid">
          {categories.map((c) => (
            <li key={c.id}>
              <button class="cat-pill" onClick={() => setSheet({ kind: 'category', item: c })}>
                <span class="tx-badge small" style={{ '--cat': c.color }} aria-hidden="true"><CategoryIcon icon={c.icon} size={16} /></span>
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section class="card">
        <h2>Alertes de découvert</h2>
        <p class="muted">Une alerte s’affiche quand le compte passe à découvert, quand il reste 50 € avant la limite, et quand la limite est atteinte.</p>
        {notif === 'granted' && <p class="ok-text">Notifications activées sur cet appareil.</p>}
        {notif === 'default' && (
          <button class="btn-secondary" onClick={async () => setNotif(await askNotificationPermission())}>
            Recevoir aussi les alertes en notification
          </button>
        )}
        {notif === 'denied' && <p class="muted">Notifications bloquées : autorisez-les dans les réglages du navigateur pour ce site.</p>}
        {notif === 'unsupported' && <p class="muted">Ce navigateur n’affiche pas de notifications. Les alertes restent visibles dans l’app.</p>}
      </section>

      <section class="card">
        <h2>Sauvegarde</h2>
        <p class="muted">Vos données restent uniquement sur ce téléphone. Exportez-les régulièrement pour ne rien perdre.</p>
        <div class="btn-row">
          <button class="btn-secondary" onClick={doExport}>Exporter</button>
          <label class="btn-secondary">
            Importer
            <input type="file" accept="application/json,.json" class="visually-hidden"
              onChange={(e) => doImport(e.currentTarget.files[0])} />
          </label>
        </div>
        <p class="muted small">Importer remplace toutes les données actuelles.</p>
        {backupMsg && <p class="ok-text" role="status">{backupMsg}</p>}
      </section>

      {sheet?.kind === 'account' && <AccountSheet item={sheet.item} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'rule' && <RuleSheet item={sheet.item} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'category' && <CategorySheet item={sheet.item} onClose={() => setSheet(null)} />}
    </div>
  );
}

function ConfirmDelete({ text, onConfirm, label }) {
  const [ask, setAsk] = useState(false);
  const [busy, guard] = useBusy();
  if (!ask) return <button type="button" class="btn-ghost danger" onClick={() => setAsk(true)}>{label}</button>;
  return (
    <div class="confirm">
      <p>{text}</p>
      <div class="confirm-actions">
        <button type="button" class="btn-ghost" onClick={() => setAsk(false)}>Annuler</button>
        <button type="button" class="btn-danger" disabled={busy} onClick={guard(onConfirm)}>Supprimer</button>
      </div>
    </div>
  );
}

export function AccountSheet({ item, onClose, firstRun = false }) {
  const { accounts, transactions, saveAccount, deleteAccount, setActiveAccount } = useBudget();
  const [busy, guard] = useBusy();
  const [name, setName] = useState(item?.name || '');
  const current = item ? balanceOf(item, transactions) : 0;
  const [balance, setBalance] = useState(item ? centsToInput(current) : '');
  const [limit, setLimit] = useState(item ? centsToInput(item.overdraftLimit) : '500,00');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    const negative = String(balance).trim().startsWith('-') || String(balance).trim().startsWith('−');
    const abs = parseAmount(String(balance).replace(/^[-−]/, '') || '0');
    const lim = parseAmount(limit || '0');
    if (!name.trim()) return setError('Donnez un nom au compte.');
    if (abs == null) return setError('Solde illisible : écrivez par exemple 1250,40 ou -80.');
    if (lim == null) return setError('Découvert illisible : écrivez par exemple 500.');
    const wanted = negative ? -abs : abs;
    // Le solde saisi est le solde actuel : on ajuste le solde de départ en conséquence.
    const opening = item ? item.openingBalance + (wanted - current) : wanted;
    const saved = await saveAccount({ ...(item || {}), name: name.trim(), openingBalance: opening, overdraftLimit: lim });
    if (!item && !firstRun) await setActiveAccount(saved.id);
    onClose();
  }

  return (
    <Sheet title={firstRun ? 'Bienvenue dans Budgora' : item ? 'Modifier le compte' : 'Nouveau compte'} onClose={onClose} dismissible={!firstRun}>
      <form class="form" onSubmit={guard(submit)} noValidate>
        {firstRun && <p class="muted">Indiquez le solde actuel de votre compte et votre découvert autorisé. Vous pourrez les modifier dans Réglages.</p>}
        <label class="field"><span>Nom du compte</span>
          <input value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="Compte courant" maxLength={40} />
        </label>
        <label class="field"><span>Solde actuel (€)</span>
          <input inputMode="decimal" value={balance} onInput={(e) => setBalance(e.currentTarget.value)} placeholder="0,00" />
          <small>Mettez un signe moins si le compte est déjà à découvert, par exemple -120.</small>
        </label>
        <label class="field"><span>Découvert autorisé (€)</span>
          <input inputMode="decimal" value={limit} onInput={(e) => setLimit(e.currentTarget.value)} placeholder="500" />
          <small>Mettez 0 si votre banque n’autorise pas de découvert. L’alerte se déclenche à 50 € de cette limite.</small>
        </label>
        {error && <p class="field-error" role="alert">{error}</p>}
        <button class="btn-primary" type="submit" disabled={busy}>{firstRun ? 'Commencer' : item ? 'Enregistrer' : 'Créer le compte'}</button>
        {item && accounts.length > 1 && (
          <ConfirmDelete label="Supprimer le compte"
            text={`Supprimer « ${item.name} » avec toutes ses opérations et ses prélèvements ? Cette action est définitive.`}
            onConfirm={async () => { await deleteAccount(item); onClose(); }} />
        )}
      </form>
    </Sheet>
  );
}

function RuleSheet({ item, onClose }) {
  const { account, accounts, categories, transactions, saveRule, deleteRule } = useBudget();
  const [busy, guard] = useBusy();
  const [type, setType] = useState(item?.type || 'out');
  const [label, setLabel] = useState(item?.label || '');
  const [amount, setAmount] = useState(item ? centsToInput(item.amount) : '');
  const [day, setDay] = useState(item?.day || new Date().getDate());
  const [categoryId, setCategoryId] = useState(item?.categoryId || null);
  const [accountId, setAccountId] = useState(item?.accountId || account.id);
  const [paused, setPaused] = useState(Boolean(item?.paused));
  const [applyNow, setApplyNow] = useState(false);
  const [error, setError] = useState('');
  const ym = monthOf(today());
  const thisMonthDone = item && transactions.some((t) => t.recurringId === item.id && t.recurringMonth === ym);

  async function submit(e) {
    e.preventDefault();
    const cents = parseAmount(amount);
    if (!label.trim()) return setError('Donnez un nom au prélèvement, par exemple Loyer.');
    if (!cents) return setError('Saisissez un montant supérieur à zéro.');
    const d = Math.min(31, Math.max(1, parseInt(day, 10) || 1));
    await saveRule({ ...(item || {}), type, label: label.trim(), amount: cents, day: d, categoryId, accountId, paused },
      { applyToCurrentMonth: applyNow });
    onClose();
  }

  const visibleCategories = categories.filter((c) => (type === 'in' ? c.income || c.name === 'Autres' : !c.income));

  return (
    <Sheet title={item ? 'Modifier le prélèvement' : 'Nouveau prélèvement récurrent'} onClose={onClose}>
      <form class="form" onSubmit={guard(submit)} noValidate>
        <div class="segmented" role="radiogroup" aria-label="Type">
          <button type="button" role="radio" aria-checked={type === 'out'} class={type === 'out' ? 'is-on' : ''} onClick={() => setType('out')}>Prélèvement</button>
          <button type="button" role="radio" aria-checked={type === 'in'} class={type === 'in' ? 'is-on' : ''} onClick={() => setType('in')}>Entrée régulière</button>
        </div>
        <label class="field"><span>Nom</span>
          <input value={label} onInput={(e) => setLabel(e.currentTarget.value)} placeholder={type === 'in' ? 'Salaire' : 'Loyer, Netflix, assurance…'} maxLength={40} />
        </label>
        <div class="field-pair">
          <label class="field"><span>Montant (€)</span>
            <input inputMode="decimal" value={amount} onInput={(e) => setAmount(e.currentTarget.value)} placeholder="0,00" />
          </label>
          <label class="field"><span>Jour du mois</span>
            <input type="number" min="1" max="31" inputMode="numeric" value={day} onInput={(e) => setDay(e.currentTarget.value)} />
          </label>
        </div>
        {item && thisMonthDone && (
          <label class="check">
            <input type="checkbox" checked={applyNow} onChange={(e) => setApplyNow(e.currentTarget.checked)} />
            <span>Appliquer aussi au prélèvement déjà passé ce mois-ci</span>
          </label>
        )}
        {item && !thisMonthDone && <p class="muted small">Le nouveau montant s’appliquera dès la prochaine échéance.</p>}
        <fieldset><legend>Catégorie</legend>
          <Chips label="Catégorie" value={categoryId} onChange={setCategoryId}
            options={visibleCategories.map((c) => ({ value: c.id, label: c.name, color: c.color }))} />
        </fieldset>
        {accounts.length > 1 && (
          <fieldset><legend>Compte</legend>
            <Chips label="Compte" value={accountId} onChange={setAccountId} options={accounts.map((a) => ({ value: a.id, label: a.name }))} />
          </fieldset>
        )}
        {item && (
          <label class="check">
            <input type="checkbox" checked={paused} onChange={(e) => setPaused(e.currentTarget.checked)} />
            <span>Mettre en pause (plus aucune échéance créée)</span>
          </label>
        )}
        {error && <p class="field-error" role="alert">{error}</p>}
        <button class="btn-primary" type="submit" disabled={busy}>{item ? 'Enregistrer' : 'Ajouter le prélèvement'}</button>
        {item && (
          <ConfirmDelete label="Supprimer le prélèvement"
            text="Supprimer ce prélèvement récurrent ? Les opérations déjà passées restent dans l’historique."
            onConfirm={async () => { await deleteRule(item); onClose(); }} />
        )}
      </form>
    </Sheet>
  );
}

function CategorySheet({ item, onClose }) {
  const { saveCategory, deleteCategory, transactions } = useBudget();
  const [busy, guard] = useBusy();
  const [name, setName] = useState(item?.name || '');
  const [color, setColor] = useState(item?.color || PALETTE[0]);
  const [income, setIncome] = useState(Boolean(item?.income));
  const [icon, setIcon] = useState(item?.icon || 'dots');
  const used = item ? transactions.filter((t) => t.categoryId === item.id).length : 0;

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    await saveCategory({ ...(item || {}), name: name.trim(), color, income, icon });
    onClose();
  }
  return (
    <Sheet title={item ? 'Modifier la catégorie' : 'Nouvelle catégorie'} onClose={onClose}>
      <form class="form" onSubmit={guard(submit)}>
        <label class="field"><span>Nom</span>
          <input value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="Restaurants" maxLength={24} required />
        </label>
        <fieldset><legend>Couleur</legend>
          <div class="swatches" role="radiogroup" aria-label="Couleur">
            {PALETTE.map((c) => (
              <button type="button" role="radio" aria-checked={color === c} aria-label={c} key={c}
                class={`swatch ${color === c ? 'is-on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} />
            ))}
          </div>
        </fieldset>
        <fieldset><legend>Pictogramme</legend>
          <div class="icon-picker" role="radiogroup" aria-label="Pictogramme">
            {CATEGORY_ICONS.map((k) => (
              <button type="button" role="radio" aria-checked={icon === k} aria-label={ICON_LABELS[k]} key={k}
                class={`icon-choice ${icon === k ? 'is-on' : ''}`} style={{ '--cat': color }} onClick={() => setIcon(k)}>
                <CategoryIcon icon={k} />
              </button>
            ))}
          </div>
        </fieldset>
        <label class="check">
          <input type="checkbox" checked={income} onChange={(e) => setIncome(e.currentTarget.checked)} />
          <span>Catégorie d’entrées d’argent</span>
        </label>
        <button class="btn-primary" type="submit" disabled={busy}>{item ? 'Enregistrer' : 'Ajouter la catégorie'}</button>
        {item && (
          <ConfirmDelete label="Supprimer la catégorie"
            text={used ? `${used} opération(s) utilisent cette catégorie : elles resteront sans catégorie.` : 'Supprimer cette catégorie ?'}
            onConfirm={async () => { await deleteCategory(item); onClose(); }} />
        )}
      </form>
    </Sheet>
  );
}
