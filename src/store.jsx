// État de l'application : chargement, enregistrement et vérification des alertes.
import { createContext } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useState } from 'preact/hooks';
import { getAll, getSetting, put, remove, seedIfEmpty, setSetting, uid } from './db.js';
import { SEVERITY, alertState, balanceOf, dueRecurring, monthOf, today } from './logic.js';
import { sendAlertNotification } from './notify.js';
import { guessIcon } from './components/CategoryIcon.jsx';

const Ctx = createContext(null);
export const useBudget = () => useContext(Ctx);

async function loadAll() {
  const [accounts, transactions, categories, recurring] = await Promise.all(
    ['accounts', 'transactions', 'categories', 'recurring'].map(getAll)
  );
  // Catégories créées avant les icônes : icône déduite du nom.
  for (const c of categories) if (!c.icon) c.icon = guessIcon(c.name);
  // Catégories par ordre alphabétique, « Autres » en dernier.
  categories.sort((a, b) => (a.name === 'Autres') - (b.name === 'Autres') || a.name.localeCompare(b.name, 'fr'));
  return { accounts, transactions, categories, recurring };
}

export function BudgetProvider({ children }) {
  const [data, setData] = useState(null);
  const [activeAccountId, setActiveId] = useState(null);
  const [alert, setAlert] = useState(null); // alerte affichée dans l'app

  /** Compare l'état de chaque compte au dernier connu et alerte s'il s'aggrave. */
  const checkAlerts = useCallback(async (d) => {
    const previous = await getSetting('alertStates', {});
    const next = {};
    let worst = null;
    for (const a of d.accounts) {
      const balance = balanceOf(a, d.transactions);
      const state = alertState(balance, a.overdraftLimit);
      next[a.id] = state;
      const before = previous[a.id] ?? 'ok';
      if (SEVERITY[state] > SEVERITY[before]) {
        sendAlertNotification(state, a.name, balance);
        if (!worst || SEVERITY[state] > SEVERITY[worst.state]) worst = { state, accountId: a.id, balance };
      }
    }
    await setSetting('alertStates', next);
    if (worst) setAlert(worst);
  }, []);

  const refresh = useCallback(async () => {
    const d = await loadAll();
    setData(d);
    await checkAlerts(d);
    return d;
  }, [checkAlerts]);

  useEffect(() => {
    (async () => {
      await seedIfEmpty();
      let d = await loadAll();
      // Prélèvements récurrents arrivés à échéance depuis la dernière ouverture.
      const due = dueRecurring(d.recurring, d.transactions);
      for (const t of due) await put('transactions', { id: uid(), createdAt: Date.now(), ...t });
      if (due.length) d = await loadAll();
      const saved = await getSetting('activeAccountId', null);
      setActiveId(d.accounts.some((a) => a.id === saved) ? saved : d.accounts[0]?.id);
      setData(d);
      await checkAlerts(d);
    })();
    // Recalcule les échéances quand l'app revient au premier plan (ex. le lendemain).
    const onVisible = async () => {
      if (document.visibilityState !== 'visible') return;
      const d = await loadAll();
      const due = dueRecurring(d.recurring, d.transactions);
      if (!due.length) return;
      for (const t of due) await put('transactions', { id: uid(), createdAt: Date.now(), ...t });
      refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const actions = useMemo(
    () => ({
      setActiveAccount: async (id) => {
        setActiveId(id);
        await setSetting('activeAccountId', id);
      },
      saveTransaction: async (t) => {
        await put('transactions', { id: t.id || uid(), createdAt: t.createdAt || Date.now(), ...t });
        return refresh();
      },
      deleteTransaction: async (t) => {
        await remove('transactions', t.id);
        if (t.receiptId) await remove('receipts', t.receiptId);
        // Une échéance récurrente supprimée ne doit pas réapparaître.
        if (t.recurringId) {
          const rule = data.recurring.find((r) => r.id === t.recurringId);
          if (rule) await put('recurring', { ...rule, skipped: [...(rule.skipped || []), t.recurringMonth] });
        }
        return refresh();
      },
      saveReceipt: async (blob) => {
        const id = uid();
        await put('receipts', { id, blob });
        return id;
      },
      deleteReceipt: (id) => remove('receipts', id),
      saveAccount: async (a) => {
        const account = { id: a.id || uid(), createdAt: a.createdAt || Date.now(), ...a };
        await put('accounts', account);
        await refresh();
        return account;
      },
      deleteAccount: async (account) => {
        for (const t of data.transactions.filter((x) => x.accountId === account.id)) {
          await remove('transactions', t.id);
          if (t.receiptId) await remove('receipts', t.receiptId);
        }
        for (const r of data.recurring.filter((x) => x.accountId === account.id)) await remove('recurring', r.id);
        await remove('accounts', account.id);
        const d = await refresh();
        if (account.id === activeAccountId) {
          setActiveId(d.accounts[0]?.id);
          await setSetting('activeAccountId', d.accounts[0]?.id);
        }
      },
      saveCategory: async (c) => {
        await put('categories', { id: c.id || uid(), ...c });
        return refresh();
      },
      deleteCategory: async (c) => {
        await remove('categories', c.id);
        return refresh();
      },
      /** Enregistre une règle et crée tout de suite l'échéance si elle est déjà passée ce mois-ci. */
      saveRule: async (r, { applyToCurrentMonth = false } = {}) => {
        const rule = { id: r.id || uid(), skipped: [], startMonth: monthOf(today()), ...r };
        await put('recurring', rule);
        if (applyToCurrentMonth) {
          const current = data.transactions.find(
            (t) => t.recurringId === rule.id && t.recurringMonth === monthOf(today())
          );
          if (current) await put('transactions', { ...current, amount: rule.amount, label: rule.label, categoryId: rule.categoryId });
        }
        const d = await loadAll();
        for (const t of dueRecurring(d.recurring, d.transactions)) await put('transactions', { id: uid(), createdAt: Date.now(), ...t });
        return refresh();
      },
      deleteRule: async (r) => {
        await remove('recurring', r.id);
        return refresh();
      },
      dismissAlert: () => setAlert(null),
      refresh
    }),
    [data, activeAccountId, refresh]
  );

  if (!data || !activeAccountId) return <div class="boot" aria-busy="true" />;

  const account = data.accounts.find((a) => a.id === activeAccountId) || data.accounts[0];
  const value = { ...data, account, alert, ...actions };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
