import { render } from 'preact';
import '@fontsource-variable/manrope';
import './styles.css';
import { App } from './app.jsx';

render(<App />, document.getElementById('app'));

// Mode hors ligne et installation sur l'écran d'accueil (uniquement dans la version construite).
if (import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
