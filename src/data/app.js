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
            const customerId = parseInt(customerInvoices[1]);
            this.$store.router.setRoute('invoices', { customerId });
            return;
        }

        if (hash === '/login') {
            this.route = 'login';
            this.routeLabel = 'Login';
            this.$store.router.setRoute('login');
            return;
        }

        if (!token) {
            this.goLogin();
            return;
        }

        if (hash === '/customers') {
            this.route = 'customers';
            this.routeLabel = 'Customers';
            this.$store.router.setRoute('customers');
            return;
        }

        if (hash === '/invoices') {
            this.route = 'invoices';
            this.routeLabel = 'Invoices';
            this.$store.router.setRoute('invoices');
            return;
        }

        // default authenticated landing
        this.route = 'customers';
        this.routeLabel = 'Customers';
        this.$store.router.setRoute('customers');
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
