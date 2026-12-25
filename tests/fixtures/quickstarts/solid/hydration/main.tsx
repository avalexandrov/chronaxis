import { hydrate } from 'solid-js/web';
import { App } from './App';
import '@chronaxis/browser/styles.css';

hydrate(() => <App />, document.getElementById('app')!);
