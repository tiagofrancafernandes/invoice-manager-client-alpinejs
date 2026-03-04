export function formatDate(str) {
    if (!str) return '--';
    return new Date(str).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatCurrency(value, currency = 'USD') {
    if (value == null) return '--';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
}

export function statusBadge(status) {
    const map = {
        active: 'bg-green-100 text-green-800',
        standby: 'bg-yellow-100 text-yellow-800',
        archived: 'bg-gray-100 text-gray-600',
        inactive: 'bg-red-100 text-red-700',
    };
    return map[status] || 'bg-gray-100 text-gray-600';
}

export function invoiceStatusBadge(status) {
    const map = {
        draft: 'bg-gray-100 text-gray-600',
        sent: 'bg-blue-100 text-blue-700',
        paid: 'bg-green-100 text-green-800',
        overdue: 'bg-red-100 text-red-700',
        cancelled: 'bg-gray-100 text-gray-500',
    };
    return map[status] || 'bg-gray-100 text-gray-600';
}

export function buildPages(current, total) {
    if (total <= 1) return [1];
    const pages = [];
    if (total <= 7) {
        for (let i = 1; i <= total; i++) pages.push(i);
        return pages;
    }
    pages.push(1);
    if (current > 3) pages.push('…');
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
    if (current < total - 2) pages.push('…');
    pages.push(total);
    return pages;
}
