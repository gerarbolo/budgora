import { useEffect, useState } from 'preact/hooks';
import { getSetting, setSetting } from './db.js';
import { IconChart, IconHome, IconList, IconPlus, IconSettings, IconWarning } from './components/Icons.jsx';
import { TransactionSheet } from './components/TransactionSheet.jsx';
import { ALERT_COPY, alertState, balanceOf, formatMoney } from './logic.js';
import { Home } from './screens/Home.jsx';
import { Operations } from './screens/Operations.jsx';
import { AccountSheet, Settings } from './screens/Settings.jsx';
import { Summary } from './screens/Summary.jsx';
import { BudgetProvider, useBudget } from './store.jsx';

const TABS = [
  { id: 'home', label: 'Accueil', Icon: IconHome },
  { id: 'operations', label: 'Opérations', Icon: IconList },
  { id: 'summary', label: 'Résumé', Icon: IconChart },
  { id: 'settings', label: 'Réglages', Icon: IconSettings }
];

function AlertBanner() {
  const { alert, accounts, transactions, dismissAlert } = useBudget();
  if (!alert) return null;
  const account = accounts.find((a) => a.id === alert.accountId);
  if (!account) return null;
  // Solde et état à jour, même si d'autres opérations ont suivi l'alerte.
  const balance = balanceOf(account, transactions);
  const state = alertState(balance, account.overdraftLimit);
  if (state === 'ok') return null;
  const copy = ALERT_COPY[state];
  return (
    <div class={`alert-banner state-${state}`} role="alert">
      <IconWarning />
      <div>
        <strong>{copy.title}</strong>
        <p>{accounts.length > 1 ? `${account.name} : ` : 'Solde : '}{formatMoney(balance)}. {copy.body}</p>
      </div>
      <button class="link-btn" onClick={dismissAlert}>OK</button>
    </div>
  );
}

function Shell() {
  const { account } = useBudget();
  const [tab, setTab] = useState('home');
  const [txSheet, setTxSheet] = useState(null); // { initial?, file? }
  const [firstRun, setFirstRun] = useState(false);

  useEffect(() => {
    getSetting('onboarded', true).then((done) => setFirstRun(!done));
  }, []);
  useEffect(() => window.scrollTo(0, 0), [tab]);

  const finishOnboarding = () => {
    setFirstRun(false);
    setSetting('onboarded', true);
  };

  return (
    <>
      <AlertBanner />
      <main>
        {tab === 'home' && <Home onOpenTx={(t) => setTxSheet({ initial: t })} onScan={(file) => setTxSheet({ file })} onGoTo={setTab} />}
        {tab === 'operations' && <Operations onOpenTx={(t) => setTxSheet({ initial: t })} />}
        {tab === 'summary' && <Summary />}
        {tab === 'settings' && <Settings />}
      </main>

      <nav class="tabbar" aria-label="Navigation principale">
        {TABS.slice(0, 2).map(({ id, label, Icon }) => (
          <button key={id} class={tab === id ? 'is-on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon /><span>{label}</span>
          </button>
        ))}
        <button class="tab-add" onClick={() => setTxSheet({})} aria-label="Ajouter une opération"><IconPlus size={26} /></button>
        {TABS.slice(2).map(({ id, label, Icon }) => (
          <button key={id} class={tab === id ? 'is-on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon /><span>{label}</span>
          </button>
        ))}
      </nav>

      {txSheet && (
        <TransactionSheet key={txSheet.initial?.id || 'new'} initial={txSheet.initial} initialFile={txSheet.file}
          onClose={() => setTxSheet(null)} />
      )}
      {firstRun && <AccountSheet item={account} firstRun onClose={finishOnboarding} />}
    </>
  );
}

export function App() {
  return (
    <BudgetProvider>
      <Shell />
    </BudgetProvider>
  );
}
