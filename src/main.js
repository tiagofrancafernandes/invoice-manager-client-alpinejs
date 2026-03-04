import Alpine from 'alpinejs';
import mask from '@alpinejs/mask';
import sort from '@alpinejs/sort';
import focus from '@alpinejs/focus';
import persist from '@alpinejs/persist';

import registerStores from './store';
import appData from './data/app';
import loginData from './data/login';
import customersData from './data/customers';
import invoicesData from './data/invoices';

// Plugins
Alpine.plugin(mask);
Alpine.plugin(sort);
Alpine.plugin(focus);
Alpine.plugin(persist);

// Stores
const existingToken = localStorage.getItem('auth_token');
if (existingToken) {
    try {
        JSON.parse(existingToken);
    } catch (e) {
        // If not valid JSON, it's likely a raw string from the previous version.
        // Alpine $persist expects JSON, so we wrap it.
        localStorage.setItem('auth_token', JSON.stringify(existingToken));
    }
}

registerStores(Alpine);

// Data Components
Alpine.data('app', appData);
Alpine.data('loginForm', loginData);
Alpine.data('customersPage', customersData);
Alpine.data('invoicesPage', invoicesData);

// Global Alpine
window.Alpine = Alpine;

Alpine.start();
