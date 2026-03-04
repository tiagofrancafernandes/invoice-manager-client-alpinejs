import { apiRequest } from '../api';
import { formatDate, statusBadge, buildPages } from '../utils';

export default () => ({
    customers: [],
    totalCustomers: 0,
    loading: false,
    filters: { search: '', status: '' },
    sort: { field: 'createdAt', dir: 'desc' },
    pagination: { page: 1, perPage: 10 },
    modalOpen: false,
    modalMode: 'create', // 'create' | 'edit' | 'view'
    selectedCustomer: null,
    saving: false,
    form: {},

    get totalPages() {
        return Math.max(1, Math.ceil(this.totalCustomers / this.pagination.perPage));
    },
    get paginationInfo() {
        const start = (this.pagination.page - 1) * this.pagination.perPage + 1;
        const end = Math.min(this.pagination.page * this.pagination.perPage, this.totalCustomers);
        return this.totalCustomers ? `${start}–${end} of ${this.totalCustomers}` : '0 results';
    },
    get visiblePages() {
        return buildPages(this.pagination.page, this.totalPages);
    },

    async init() {
        this.filters.status = 'active';

        this.$watch('$store.router.path', (p) => {
            if (p === 'customers') this.loadCustomers();
        });

        if (this.$store.router.path === 'customers') {
            await this.loadCustomers();
        }
    },

    async loadCustomers() {
        this.loading = true;
        try {
            const params = new URLSearchParams({
                page: this.pagination.page,
                per_page: this.pagination.perPage,
                search: this.filters.search,
                status: this.filters.status,
                sort: this.sort.field,
                dir: this.sort.dir,
            }).toString();
            const data = await apiRequest('GET', `/customers?${params}`);
            this.customers = data.data;
            this.totalCustomers = data.total;
        } catch (e) {
            this.$store.toasts.add(e.message, 'error');
        } finally {
            this.loading = false;
        }
    },

    setSort(field) {
        if (this.sort.field === field) this.sort.dir = this.sort.dir === 'asc' ? 'desc' : 'asc';
        else {
            this.sort.field = field;
            this.sort.dir = 'asc';
        }
        this.loadCustomers();
    },

    sortIcon(field) {
        if (this.sort.field !== field) return '↕';
        return this.sort.dir === 'asc' ? '↑' : '↓';
    },

    changePage(p) {
        if (p < 1 || p > this.totalPages) return;
        this.pagination.page = p;
        this.loadCustomers();
    },

    openModal(mode, customer = null) {
        this.modalMode = mode;
        this.selectedCustomer = customer;
        if (mode === 'edit' && customer) {
            this.form = { ...customer };
        } else if (mode === 'create') {
            this.form = {
                businessName: '',
                nameOnInvoice: '',
                email: '',
                phone: '',
                code: '',
                address: '',
                status: 'active',
            };
        }
        this.modalOpen = true;
    },

    closeModal() {
        this.modalOpen = false;
        this.selectedCustomer = null;
    },

    async saveCustomer() {
        this.saving = true;
        try {
            if (this.modalMode === 'create') {
                await apiRequest('POST', '/customers', this.form);
            } else {
                await apiRequest('PUT', `/customers/${this.form.id}`, this.form);
            }

            this.$store.toasts.add(this.modalMode === 'create' ? 'Customer created!' : 'Customer updated!', 'success');

            this.closeModal();
            await this.loadCustomers();
        } catch (e) {
            this.$store.toasts.add(e.message, 'error');
        } finally {
            this.saving = false;
        }
    },

    goToInvoices(customer) {
        window.location.hash = `#/customer/${customer.id}/invoices`;
    },

    formatDate,
    statusBadge,
});
