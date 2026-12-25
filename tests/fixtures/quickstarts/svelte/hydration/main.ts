import { hydrate } from 'svelte';
import App from './App.svelte';
import '@chronaxis/browser/styles.css';

hydrate(App, { target: document.getElementById('app')!, recover: false });
