import { apiRequest } from '../api';
import { formatDate, formatCurrency, invoiceStatusBadge, buildPages } from '../utils';
import { exportAsMarkdown, exportAsPDF } from '../export';

export default () => ({
    invoices: [],
    totalInvoices: 0,
    loading: false,
    filters: { search: '', currency: '', status: '' },
    sort: { field: 'createdAt', dir: 'desc' },
    pagination: { page: 1, perPage: 10 },
    activeCustomerFilter: null,
    allCustomers: [],
    // invoice modal
    invoiceModalOpen: false,
    invoiceModalMode: 'create',
    selectedInvoice: null,
    saving: false,
    invoiceForm: {
        items: [],
        fees: [],
    },

    get totalPages() {
        return Math.max(1, Math.ceil(this.totalInvoices / this.pagination.perPage));
    },
    get paginationInfo() {
        const start = (this.pagination.page - 1) * this.pagination.perPage + 1;
        const end = Math.min(this.pagination.page * this.pagination.perPage, this.totalInvoices);
        return this.totalInvoices ? `${start}–${end} of ${this.totalInvoices}` : '0 results';
    },
    get visiblePages() {
        return buildPages(this.pagination.page, this.totalPages);
    },
    get itemsSubtotal() {
        return (this.invoiceForm.items || []).reduce(
            (s, i) => s + (i.quantity || 0) * (i.unitPrice || i.unit_price || 0),
            0
        );
    },
    get discountAmount() {
        if (!this.invoiceForm.discountValue && !this.invoiceForm.discount_value) return 0;
        const val = parseFloat(this.invoiceForm.discountValue || this.invoiceForm.discount_value) || 0;
        const type = this.invoiceForm.discountType || this.invoiceForm.discount_type;
        if (type === 'percent') return this.itemsSubtotal * (val / 100);
        return val;
    },
    get invoiceTotal() {
        const fees = (this.invoiceForm.fees || []).reduce((s, f) => s + (parseFloat(f.value) || 0), 0);
        return Math.max(0, this.itemsSubtotal - this.discountAmount + fees);
    },

    async init() {
        // Load customers for filter dropdowns
        try {
            this.allCustomers = await apiRequest('GET', '/customers/all');
        } catch (e) {
            console.error('Failed to load customers list', e);
        }

        // Action when route changes
        this.$watch('$store.router', async (router) => {
            if (router.path === 'invoices') {
                const cId = router.params.customerId;
                if (cId) {
                    this.activeCustomerFilter = this.allCustomers.find(c => c.id === cId) || { id: cId, businessName: 'Customer #' + cId };
                } else {
                    this.activeCustomerFilter = null;
                }
                await this.loadInvoices();
            }
        });

        // Initialize once
        if (this.$store.router.path === 'invoices') {
            const cId = this.$store.router.params.customerId;
            if (cId) {
                this.activeCustomerFilter = this.allCustomers.find(c => c.id === cId) || null;
            }
            await this.loadInvoices();
        }
    },

    async loadInvoices() {
        this.loading = true;
        try {
            const params = new URLSearchParams({
                page: this.pagination.page,
                per_page: this.pagination.perPage,
                search: this.filters.search,
                status: this.filters.status,
                currency: this.filters.currency,
                sort: this.sort.field,
                dir: this.sort.dir,
                ...(this.activeCustomerFilter ? { customer_id: this.activeCustomerFilter.id } : {}),
            }).toString();

            const data = await apiRequest('GET', `/invoices?${params}`);
            this.invoices = data.data;
            this.totalInvoices = data.total;
        } catch (e) {
            this.$store.toasts.add(e.message, 'error');
        } finally {
            this.loading = false;
        }
    },

    clearCustomerFilter() {
        this.activeCustomerFilter = null;
        window._routeCustomerId = null;
        window.location.hash = '#/invoices';
        this.loadInvoices();
    },

    setSort(field) {
        if (this.sort.field === field) this.sort.dir = this.sort.dir === 'asc' ? 'desc' : 'asc';
        else {
            this.sort.field = field;
            this.sort.dir = 'asc';
        }
        this.loadInvoices();
    },
    sortIcon(field) {
        if (this.sort.field !== field) return '↕';
        return this.sort.dir === 'asc' ? '↑' : '↓';
    },
    changePage(p) {
        if (p < 1 || p > this.totalPages) return;
        this.pagination.page = p;
        this.loadInvoices();
    },

    async openInvoiceModal(mode, invoice = null) {
        this.invoiceModalMode = mode;
        this.selectedInvoice = invoice;
        if (mode === 'edit' && invoice) {
            let fullInvoice = invoice;
            if (!invoice.items) {
                try {
                    fullInvoice = await apiRequest('GET', `/invoices/${invoice.id}`);
                } catch (e) {
                    console.error('Failed to fetch invoice details', e);
                }
            }
            if (fullInvoice.customer && !fullInvoice.customerName) {
                fullInvoice.customerName = fullInvoice.customer.businessName;
            }
            if (fullInvoice.customer && !fullInvoice.customerId) {
                fullInvoice.customerId = fullInvoice.customer.id;
            }
            this.invoiceForm = {
                ...fullInvoice,
                discountType: fullInvoice.discountType || fullInvoice.discount_type || 'percent',
                discountValue: fullInvoice.discountValue || fullInvoice.discount_value || 0,
                items: (fullInvoice.items || []).map((i) => ({
                    ...i,
                    unitPrice: i.unitPrice || i.unit_price || 0,
                })),
                fees: (fullInvoice.fees || []).map((f) => ({ ...f })),
            };
        } else if (mode === 'create') {
            this.invoiceForm = {
                customerId: this.activeCustomerFilter?.id || '',
                currency: 'USD',
                number: '',
                discountType: 'percent',
                discountValue: 0,
                items: [{ name: '', quantity: 1, unitPrice: 0 }],
                fees: [],
            };
        } else if (mode === 'view' && invoice) {
            if (!invoice.items) {
                try {
                    const full = await apiRequest('GET', `/invoices/${invoice.id}`);
                    if (full.customer && !full.customerName) {
                        full.customerName = full.customer.businessName;
                    }
                    if (full.customer && !full.customerId) {
                        full.customerId = full.customer.id;
                    }
                    this.selectedInvoice = full;
                } catch (e) {
                    console.error('Failed to fetch invoice details', e);
                }
            }
        }
        this.invoiceModalOpen = true;
    },

    closeInvoiceModal() {
        this.invoiceModalOpen = false;
        this.selectedInvoice = null;
    },

    addItem() {
        this.invoiceForm.items.push({ name: '', quantity: 1, unitPrice: 0 });
    },
    removeItem(idx) {
        if (this.invoiceForm.items.length > 1) this.invoiceForm.items.splice(idx, 1);
    },
    addFee() {
        this.invoiceForm.fees.push({ name: '', value: 0 });
    },
    removeFee(idx) {
        this.invoiceForm.fees.splice(idx, 1);
    },

    async fetchNextNumber() {
        if (!this.invoiceForm.customerId) return;
        try {
            const data = await apiRequest('GET', `/customers/${this.invoiceForm.customerId}/invoices/next-number`);
            this.invoiceForm.number = data.next_number;
            this.$store.toasts.add(`Next invoice number: ${this.invoiceForm.number}`, 'info');
        } catch (e) {
            this.$store.toasts.add('Could not fetch next number.', 'error');
        }
    },

    async saveInvoice() {
        this.saving = true;
        try {
            const payload = {
                customerId: parseInt(this.invoiceForm.customerId),
                number: parseInt(this.invoiceForm.number),
                currency: this.invoiceForm.currency,
                status: this.invoiceForm.status || 'draft',
                items: this.invoiceForm.items.map((i) => ({
                    name: i.name,
                    quantity: parseFloat(i.quantity),
                    unit_price: parseFloat(i.unitPrice),
                })),
                discountType: this.invoiceForm.discountType,
                discountValue: parseFloat(this.invoiceForm.discountValue) || 0,
                fees: this.invoiceForm.fees.map((f) => ({
                    name: f.name,
                    value: parseFloat(f.value),
                })),
            };

            if (this.invoiceModalMode === 'create') {
                await apiRequest('POST', '/invoices', payload);
            } else {
                await apiRequest('PUT', `/invoices/${this.invoiceForm.id}`, payload);
            }

            this.$store.toasts.add(
                this.invoiceModalMode === 'create' ? 'Invoice created!' : 'Invoice updated!',
                'success'
            );

            this.closeInvoiceModal();
            await this.loadInvoices();
        } catch (e) {
            this.$store.toasts.add(e.message, 'error');
        } finally {
            this.saving = false;
        }
    },

    exportInvoice(inv, format) {
        if (format === 'markdown') exportAsMarkdown(inv);
        else exportAsPDF(inv);
    },

    formatDate,
    formatCurrency,
    invoiceStatusBadge,
});
