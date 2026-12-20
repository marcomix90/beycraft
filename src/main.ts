import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { ensureArenas, seedCatalog } from './lib/db';

await seedCatalog();
await ensureArenas();

// Ask the browser to keep our data even under storage pressure.
void navigator.storage?.persist?.();

export default mount(App, { target: document.getElementById('app')! });
