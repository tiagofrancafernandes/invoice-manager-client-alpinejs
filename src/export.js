import { formatDate, formatCurrency } from './utils';

export function exportAsMarkdown(inv) {
    const itemsRows = (inv.items || [])
        .map(
            (i) =>
                `| ${i.name} | ${i.quantity} | ${formatCurrency(i.unitPrice || i.unit_price, inv.currency)} | ${formatCurrency((i.quantity || 0) * (i.unitPrice || i.unit_price || 0), inv.currency)} |`
        )
        .join('\n');
    const feesRows = (inv.fees || [])
        .filter((f) => f.name)
        .map((f) => `| ${f.name} | | | ${formatCurrency(f.value, inv.currency)} |`)
        .join('\n');
    const md = `# Invoice #${inv.number}

**Customer:** ${inv.customerName || inv.customerId}
**Currency:** ${inv.currency}
**Status:** ${inv.status}
**Date:** ${formatDate(inv.createdAt)}

## Items

| Item | Qty | Unit Price | Total |
|------|-----|-----------|-------|
${itemsRows}
${feesRows ? '\n## Fees\n\n' + feesRows : ''}

---

**Subtotal:** ${formatCurrency(inv.subtotal, inv.currency)}
${inv.discountAmount > 0 ? `**Discount:** - ${formatCurrency(inv.discountAmount, inv.currency)}\n` : ''}**Total: ${formatCurrency(inv.total, inv.currency)}**
`;
    const blob = new Blob([md], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `invoice-${inv.number}.md`;
    a.click();
}

export function exportAsPDF(inv) {
    const items = (inv.items || [])
        .map(
            (i) => `
    <tr>
      <td>${i.name}</td>
      <td style="text-align:right">${i.quantity}</td>
      <td style="text-align:right">${formatCurrency(i.unitPrice || i.unit_price, inv.currency)}</td>
      <td style="text-align:right">${formatCurrency((i.quantity || 0) * (i.unitPrice || i.unit_price || 0), inv.currency)}</td>
    </tr>`
        )
        .join('');
    const fees = (inv.fees || [])
        .filter((f) => f.name)
        .map(
            (f) => `
    <tr><td colspan="3" style="text-align:right"><em>${f.name}</em></td><td style="text-align:right">${formatCurrency(f.value, inv.currency)}</td></tr>`
        )
        .join('');
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Invoice #${inv.number}</title>
  <style>
    body { font-family: 'Inter', Arial, sans-serif; padding: 40px; color: #111; }
    h1 { font-size: 24px; margin-bottom: 4px; }
    .meta { color: #6b7280; font-size: 14px; margin-bottom: 32px; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th { background: #f3f4f6; text-align: left; padding: 10px 12px; font-size: 12px; text-transform: uppercase; color: #6b7280; }
    td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
    .total-row td { font-weight: 700; font-size: 16px; border-top: 2px solid #111; border-bottom: none; }
    @media print { body { padding: 20px; } }
  </style></head><body>
  <h1>Invoice #${inv.number}</h1>
  <div class="meta">
    <strong>Customer:</strong> ${inv.customerName || inv.customerId} &nbsp;|&nbsp;
    <strong>Currency:</strong> ${inv.currency} &nbsp;|&nbsp;
    <strong>Status:</strong> ${inv.status} &nbsp;|&nbsp;
    <strong>Date:</strong> ${formatDate(inv.createdAt)}
  </div>
  <table>
    <thead><tr><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Total</th></tr></thead>
    <tbody>${items}
    ${inv.discountAmount > 0 ? `<tr><td colspan="3" style="text-align:right"><em>Discount</em></td><td style="text-align:right">- ${formatCurrency(inv.discountAmount, inv.currency)}</td></tr>` : ''}
    ${fees}
    <tr class="total-row"><td colspan="3" style="text-align:right">TOTAL</td><td style="text-align:right">${formatCurrency(inv.total, inv.currency)}</td></tr>
    </tbody>
  </table>
  <script>window.onload=()=>window.print()<\/script>
  </body></html>`);
    win.document.close();
}
