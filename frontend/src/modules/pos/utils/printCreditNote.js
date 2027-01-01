// A credit note on the receipt printer's paper, opened in its own window for printing.

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (value) => `₹${Number(value || 0).toFixed(2)}`;
const day = (value) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export function creditNoteHtml(note, bill = {}) {
  const row = (label, value) => `<tr><td>${escape(label)}</td><td class="r">${escape(value)}</td></tr>`;
  const taxes = [['CGST', note.cgst], ['SGST', note.sgst], ['IGST', note.igst], ['Cess', note.cess]]
    .filter(([, value]) => Number(value) > 0).map(([label, value]) => row(label, money(value))).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(note.noteNo)}</title>
<style>body{font:13px/1.5 system-ui,sans-serif;max-width:300px;margin:12px auto;color:#000}h1{font-size:15px;margin:0}
p{margin:2px 0}table{width:100%;border-collapse:collapse;margin-top:8px}td{padding:2px 0}.r{text-align:right}.total td{border-top:1px dashed #000;font-weight:700}
.c{text-align:center}hr{border:0;border-top:1px dashed #000}</style></head><body>
<div class="c"><h1>${escape(bill.branchName || 'Credit Note')}</h1><p>${escape(bill.address)}</p>${bill.gstin ? `<p>GSTIN: ${escape(bill.gstin)}</p>` : ''}</div><hr>
<h1 class="c">CREDIT NOTE</h1>
<table>${row('Credit note no', note.noteNo)}${row('Date', day(note.date))}${row('Against bill', note.receiptNo)}${row('Bill date', day(note.invoiceDate))}
${note.placeOfSupply ? row('Place of supply', note.placeOfSupply) : ''}${bill.customerName ? row('Customer', bill.customerName) : ''}${row('Reason', note.reason)}</table>
<table>${row('Taxable value', money(note.taxableTotal))}${taxes}<tr class="total"><td>Amount returned</td><td class="r">${money(note.total)}</td></tr></table>
<hr><p class="c">This note cancels the bill named above.</p></body></html>`;
}

export function printCreditNote(note, bill) {
  const popup = window.open('', '_blank', 'width=380,height=640');
  if (!popup) {
    window.alert('Allow pop-ups for this site to print the credit note.');
    return;
  }
  popup.document.write(creditNoteHtml(note, bill));
  popup.document.close();
  popup.focus();
  popup.print();
}
