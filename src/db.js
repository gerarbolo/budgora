// Stockage local (IndexedDB) : rien ne quitte le téléphone.
import { openDB } from 'idb';

const DB_NAME = 'budgora';
const DB_VERSION = 1;

let dbPromise;

export function db() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(d) {
        d.createObjectStore('accounts', { keyPath: 'id' });
        const tx = d.createObjectStore('transactions', { keyPath: 'id' });
        tx.createIndex('accountId', 'accountId');
        d.createObjectStore('categories', { keyPath: 'id' });
        d.createObjectStore('recurring', { keyPath: 'id' });
        d.createObjectStore('receipts', { keyPath: 'id' });
        d.createObjectStore('settings', { keyPath: 'key' });
      }
    });
  }
  return dbPromise;
}

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export async function getAll(store) {
  return (await db()).getAll(store);
}
export async function put(store, value) {
  await (await db()).put(store, value);
  return value;
}
export async function remove(store, id) {
  await (await db()).delete(store, id);
}
export async function getSetting(key, fallback) {
  const row = await (await db()).get('settings', key);
  return row ? row.value : fallback;
}
export async function setSetting(key, value) {
  await (await db()).put('settings', { key, value });
}
export async function getReceipt(id) {
  return (await db()).get('receipts', id);
}

const DEFAULT_CATEGORIES = [
  { name: 'Courses', icon: 'cart', color: '#4B2BE0' },
  { name: 'Logement', icon: 'home', color: '#6FDCEB' },
  { name: 'Transport', icon: 'car', color: '#FF8A3D' },
  { name: 'Abonnements', icon: 'repeat', color: '#B37CF5' },
  { name: 'Loisirs', icon: 'ticket', color: '#F25C8A' },
  { name: 'Santé', icon: 'heart', color: '#2DBE8C' },
  { name: 'Retraits', icon: 'cash', color: '#8A94A0' },
  { name: 'Salaire', icon: 'wallet', color: '#9BCB2E', income: true },
  { name: 'Autres', icon: 'dots', color: '#C7CDD3' }
];

/** Premier lancement : un compte et des catégories de base. */
export async function seedIfEmpty() {
  const accounts = await getAll('accounts');
  if (accounts.length) return;
  const account = { id: uid(), name: 'Compte courant', openingBalance: 0, overdraftLimit: 50000, createdAt: Date.now() };
  await put('accounts', account);
  for (const c of DEFAULT_CATEGORIES) await put('categories', { id: uid(), ...c });
  await setSetting('activeAccountId', account.id);
  await setSetting('onboarded', false);
}

/** Sauvegarde complète (photos incluses, encodées en base64). */
export async function exportAll() {
  const d = await db();
  const out = { app: 'budgora', version: 1, exportedAt: new Date().toISOString() };
  for (const s of ['accounts', 'transactions', 'categories', 'recurring', 'settings']) out[s] = await d.getAll(s);
  out.receipts = [];
  for (const r of await d.getAll('receipts')) out.receipts.push({ id: r.id, data: await blobToDataUrl(r.blob) });
  return out;
}

export async function importAll(data) {
  if (data?.app !== 'budgora') throw new Error('Ce fichier n’est pas une sauvegarde Budgora.');
  const d = await db();
  const stores = ['accounts', 'transactions', 'categories', 'recurring', 'settings', 'receipts'];
  const tx = d.transaction(stores, 'readwrite');
  for (const s of stores) await tx.objectStore(s).clear();
  for (const s of ['accounts', 'transactions', 'categories', 'recurring', 'settings'])
    for (const row of data[s] || []) await tx.objectStore(s).put(row);
  for (const r of data.receipts || []) await tx.objectStore('receipts').put({ id: r.id, blob: dataUrlToBlob(r.data) });
  await tx.done;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
}
function dataUrlToBlob(url) {
  const [head, b64] = url.split(',');
  const mime = head.match(/data:(.*?);/)[1];
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
