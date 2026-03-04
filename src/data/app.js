import { apiRequest } from '../api';

export default () => ({
    route: 'login',
    routeLabel: 'Login',

    async init() {
        this.readRoute();
        window.addEventListener('hashchange', () => this.readRoute());

        if (this.$store.auth.token) {
            try {
                const user = await apiRequest('POST', '/auth/me', { with: ['name', 'email'] });
                this.$store.auth.setUser(user);
            } catch (e) {
                console.error('Auth check failed', e);
                this.$store.auth.logout();
            }
        }
    },

    readRoute() {
        const hash = window.location.hash.replace('#', '') || '/login';
        const token = this.$store.auth.token;

        // customer invoices sub-route
        const customerInvoices = hash.match(/^\/customer\/(\d+)\/invoices/);
        if (customerInvoices) {
            if (!token) {
                this.goLogin();
                return;
            }
            this.route = 'invoices';
            this.routeLabel = 'Invoices';
            window._routeCustomerId = parseInt(customerInvoices[1]);
            return;
        }

        window._routeCustomerId = null;
        if (hash === '/login') {
            this.route = 'login';
            this.routeLabel = 'Login';
            return;
        }

        if (!token) {
            this.goLogin();
            return;
        }

        if (hash === '/customers') {
            this.route = 'customers';
            this.routeLabel = 'Customers';
            return;
        }

        if (hash === '/invoices') {
            this.route = 'invoices';
            this.routeLabel = 'Invoices';
            return;
        }

        // default authenticated landing
        this.route = 'customers';
        this.routeLabel = 'Customers';
        window.location.hash = '#/customers';
    },

    navigate(path) {
        window.location.hash = `#${path}`;
    },

    goLogin() {
        window.location.hash = '#/login';
    },

    logout() {
        this.$store.auth.logout();
    },
});
