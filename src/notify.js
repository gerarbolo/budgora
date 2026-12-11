// Notifications système (Android/Chrome) pour les alertes de découvert.
import { ALERT_COPY, formatMoney } from './logic.js';

export const notificationsSupported = () => 'Notification' in window;
export const notificationsGranted = () => notificationsSupported() && Notification.permission === 'granted';

export async function askNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.requestPermission();
}

export async function sendAlertNotification(state, accountName, balance) {
  if (!notificationsGranted()) return;
  const copy = ALERT_COPY[state];
  const options = {
    body: `${accountName} : ${formatMoney(balance)}. ${copy.body}`,
    icon: `${import.meta.env.BASE_URL}icon-192.png`,
    badge: `${import.meta.env.BASE_URL}icon-192.png`,
    tag: `budgora-${state}`
  };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(copy.title, options);
    else new Notification(copy.title, options);
  } catch {
    /* Notification refusée par le navigateur : l'alerte reste visible dans l'app. */
  }
}
