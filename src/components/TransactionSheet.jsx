// Ajout / modification d'une opération, avec photo du ticket et lecture automatique du montant.
import { useEffect, useRef, useState } from 'preact/hooks';
import { getReceipt } from '../db.js';
import { centsToInput, formatMoney, parseAmount, today } from '../logic.js';
import { compressImage, readReceipt } from '../ocr.js';
import { useBudget } from '../store.jsx';
import { IconCamera, IconRepeat } from './Icons.jsx';
import { Chips, Sheet, useBusy } from './Sheet.jsx';

const OUT_METHODS = [
  { value: 'card', label: 'Carte' },
  { value: 'cash', label: 'Retrait' },
  { value: 'debit', label: 'Prélèvement' },
  { value: 'transfer', label: 'Virement' },
  { value: 'other', label: 'Autre' }
];
const IN_METHODS = [
  { value: 'transfer', label: 'Virement' },
  { value: 'deposit', label: 'Dépôt' },
  { value: 'other', label: 'Autre' }
];

export function TransactionSheet({ initial, initialFile, defaultType = 'out', onClose }) {
  const { account, categories, saveTransaction, deleteTransaction, saveReceipt, deleteReceipt } = useBudget();
  const editing = Boolean(initial?.id);
  const [type, setType] = useState(initial?.type || defaultType);
  const [amount, setAmount] = useState(initial ? centsToInput(initial.amount) : '');
  const [method, setMethod] = useState(initial?.method || (defaultType === 'in' ? 'transfer' : 'card'));
  const [label, setLabel] = useState(initial?.label || '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId || null);
  const [date, setDate] = useState(initial?.date || today());
  const [photo, setPhoto] = useState(null); // { blob, url, isNew }
  const [ocr, setOcr] = useState({ status: 'idle', progress: 0 }); // idle | reading | done | failed
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, guard] = useBusy();
  const fileRef = useRef(null);
  const amountRef = useRef(null);

  // Photo déjà enregistrée avec l'opération.
  useEffect(() => {
    if (!initial?.receiptId) return;
    let url;
    getReceipt(initial.receiptId).then((r) => {
      if (!r) return;
      url = URL.createObjectURL(r.blob);
      setPhoto({ blob: r.blob, url, isNew: false });
    });
    return () => url && URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    if (initialFile) handleFile(initialFile);
    else if (!editing) amountRef.current?.focus();
  }, []);

  const methods = type === 'in' ? IN_METHODS : OUT_METHODS;
  const visibleCategories = categories.filter((c) => (type === 'in' ? c.income || c.name === 'Autres' : !c.income));

  function switchType(t) {
    setType(t);
    setMethod(t === 'in' ? 'transfer' : 'card');
    setCategoryId(null);
  }

  async function handleFile(file) {
    if (!file) return;
    setError('');
    const blob = await compressImage(file);
    setPhoto((old) => {
      if (old?.url) URL.revokeObjectURL(old.url);
      return { blob, url: URL.createObjectURL(blob), isNew: true };
    });
    setType('out');
    setOcr({ status: 'reading', progress: 0 });
    try {
      const result = await readReceipt(blob, (p) => setOcr({ status: 'reading', progress: p }));
      if (result.amount) setAmount(centsToInput(result.amount));
      if (result.date && result.date <= today()) setDate(result.date);
      if (result.merchant && !label) setLabel(result.merchant);
      setOcr({ status: result.amount ? 'done' : 'failed', progress: 1 });
    } catch {
      setOcr({ status: 'failed', progress: 0 });
    }
  }

  async function submit(e) {
    e.preventDefault();
    const cents = parseAmount(amount);
    if (!cents) {
      setError('Saisissez un montant supérieur à zéro, par exemple 12,50.');
      amountRef.current?.focus();
      return;
    }
    let receiptId = initial?.receiptId || null;
    if (photo?.isNew) {
      if (receiptId) await deleteReceipt(receiptId);
      receiptId = await saveReceipt(photo.blob);
    } else if (!photo && receiptId) {
      await deleteReceipt(receiptId);
      receiptId = null;
    }
    const fallbackLabel = type === 'in' ? 'Entrée d’argent' : methods.find((m) => m.value === method)?.label;
    await saveTransaction({
      ...(initial || {}),
      accountId: initial?.accountId || account.id,
      type,
      method,
      amount: cents,
      label: label.trim() || fallbackLabel,
      categoryId: categoryId || defaultCategory(),
      date,
      receiptId
    });
    onClose();
  }

  function defaultCategory() {
    if (type === 'out' && method === 'cash') return categories.find((c) => c.name === 'Retraits')?.id || null;
    return categories.find((c) => c.name === 'Autres')?.id || null;
  }

  const title = editing ? 'Modifier l’opération' : type === 'in' ? 'Nouvelle entrée' : 'Nouvelle sortie';

  return (
    <Sheet title={title} onClose={onClose}>
      <form class="form" onSubmit={guard(submit)} noValidate>
        <div class="segmented" role="radiogroup" aria-label="Type d’opération">
          <button type="button" role="radio" aria-checked={type === 'out'} class={type === 'out' ? 'is-on' : ''}
            onClick={() => switchType('out')}>Sortie</button>
          <button type="button" role="radio" aria-checked={type === 'in'} class={type === 'in' ? 'is-on' : ''}
            onClick={() => switchType('in')}>Entrée</button>
        </div>

        {initial?.recurringId && (
          <p class="note"><IconRepeat size={18} /> Prélèvement récurrent : ce changement ne concerne que ce mois-ci.
            Pour changer tous les mois suivants, modifiez-le dans Réglages.</p>
        )}

        <label class="amount-field">
          <span class="visually-hidden">Montant en euros</span>
          <input ref={amountRef} inputMode="decimal" autoComplete="off" placeholder="0,00" value={amount}
            onInput={(e) => { setAmount(e.currentTarget.value); setError(''); }} aria-invalid={Boolean(error)}
            aria-describedby="amount-help" />
          <span class="amount-unit">€</span>
        </label>
        <p id="amount-help" class={error ? 'field-error' : 'field-help'}>
          {error ||
            (ocr.status === 'reading' && `Lecture du ticket… ${Math.round(ocr.progress * 100)} %`) ||
            (ocr.status === 'done' && 'Montant lu sur le ticket : vérifiez-le avant d’enregistrer.') ||
            (ocr.status === 'failed' && 'Montant illisible sur la photo : saisissez-le à la main.') ||
            ''}
        </p>

        {type === 'out' && (
          <div class="receipt-row">
            {photo ? (
              <div class="receipt-thumb">
                <img src={photo.url} alt="Photo du ticket" />
                <div>
                  <button type="button" class="link-btn" onClick={() => fileRef.current.click()}>Reprendre la photo</button>
                  <button type="button" class="link-btn danger" onClick={() => { setPhoto(null); setOcr({ status: 'idle', progress: 0 }); }}>
                    Retirer la photo
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" class="scan-btn" onClick={() => fileRef.current.click()}>
                <IconCamera /> Photographier le ticket
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden
              onChange={(e) => { handleFile(e.currentTarget.files[0]); e.currentTarget.value = ''; }} />
          </div>
        )}

        <fieldset>
          <legend>Moyen</legend>
          <Chips label="Moyen" options={methods} value={method} onChange={setMethod} />
        </fieldset>

        <label class="field">
          <span>Libellé</span>
          <input value={label} onInput={(e) => setLabel(e.currentTarget.value)}
            placeholder={type === 'in' ? 'Salaire, remboursement…' : 'Magasin, facture…'} maxLength={60} />
        </label>

        <fieldset>
          <legend>Catégorie</legend>
          <Chips label="Catégorie" value={categoryId} onChange={setCategoryId}
            options={visibleCategories.map((c) => ({ value: c.id, label: c.name, color: c.color }))} />
        </fieldset>

        <label class="field">
          <span>Date</span>
          <input type="date" value={date} onInput={(e) => setDate(e.currentTarget.value)} required />
        </label>

        <button class="btn-primary" type="submit" disabled={ocr.status === 'reading' || saving}>
          {editing ? 'Enregistrer les modifications' : type === 'in' ? 'Ajouter l’entrée' : 'Ajouter la sortie'}
        </button>

        {editing &&
          (confirmDelete ? (
            <div class="confirm">
              <p>Supprimer cette opération de {formatMoney(initial.amount)} ? Cette action est définitive.</p>
              <div class="confirm-actions">
                <button type="button" class="btn-ghost" onClick={() => setConfirmDelete(false)}>Annuler</button>
                <button type="button" class="btn-danger" disabled={saving} onClick={guard(async () => { await deleteTransaction(initial); onClose(); })}>
                  Supprimer
                </button>
              </div>
            </div>
          ) : (
            <button type="button" class="btn-ghost danger" onClick={() => setConfirmDelete(true)}>Supprimer l’opération</button>
          ))}
      </form>
    </Sheet>
  );
}
