import { mount } from 'svelte';
import App from './App.svelte';
import '@chronaxis/browser/styles.css';
import './style.css';

mount(App, { target: document.getElementById('app')! });
