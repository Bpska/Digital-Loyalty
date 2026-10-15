import React, { useState } from 'react';
import { AlertCircle, CheckCircle, FileText, Info, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { billingApi } from '@/lib/billingApi';

export default function CsvImportModal({ isOpen, onClose, onSuccess, setupData }) {
  const [csvText, setCsvText] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);
  const [importedCount, setImportedCount] = useState(0);

  if (!isOpen) return null;

  const handleParse = () => {
    setErrors([]);
    setImportedCount(0);
    if (!csvText.trim()) return setErrors(['Please paste CSV content']);

    const lines = csvText.trim().split('\n');
    if (lines.length < 2) return setErrors(['CSV must have a header row and at least one item row']);

    const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const nameIdx = header.indexOf('name');
    const skuIdx = header.indexOf('sku');
    const priceIdx = header.indexOf('price');
    const unitIdx = header.indexOf('unit');
    const stockIdx = header.indexOf('stock');

    if (nameIdx === -1) {
      return setErrors(['Missing mandatory column "name" in header row']);
    }

    const defaultUnitId = setupData?.units?.[0]?.id;
    const rows = [];
    const parseErrors = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const cols = line.split(',').map((c) => c.trim());
      const itemName = cols[nameIdx];
      if (!itemName) {
        parseErrors.push(`Row ${i}: Name is required`);
        continue;
      }

      let unitId = defaultUnitId;
      if (unitIdx !== -1 && cols[unitIdx]) {
        const foundUnit = setupData?.units?.find(
          (u) => u.code.toLowerCase() === cols[unitIdx].toLowerCase() || u.name.toLowerCase() === cols[unitIdx].toLowerCase()
        );
        if (foundUnit) unitId = foundUnit.id;
      }

      rows.push({
        name: itemName,
        kind: 'GOODS',
        baseUnitId: unitId,
        sku: skuIdx !== -1 ? cols[skuIdx] : undefined,
        sellingPrice: priceIdx !== -1 && cols[priceIdx] ? cols[priceIdx] : undefined,
        openingStock: stockIdx !== -1 && cols[stockIdx] ? cols[stockIdx] : undefined,
        locationId: setupData?.locations?.[0]?.id,
      });
    }

    setErrors(parseErrors);
    setParsedRows(rows);
  };

  const handleImport = async () => {
    if (parsedRows.length === 0) return;
    setBusy(true);
    setErrors([]);

    let count = 0;
    const importErrors = [];

    for (let i = 0; i < parsedRows.length; i++) {
      const row = parsedRows[i];
      try {
        await billingApi.createItem(row);
        count++;
      } catch (err) {
        importErrors.push(`Row "${row.name}": ${err?.message || 'Failed to save'}`);
      }
    }

    setImportedCount(count);
    setErrors(importErrors);
    setBusy(false);

    if (count > 0) {
      onSuccess?.();
    }
  };

  const sampleCsv = `name,sku,price,unit,stock\nOrganic Whole Wheat Bread,BREAD-01,45.00,PCS,50\nFresh Farm Milk 1L,MILK-01,65.00,PCS,100\nGreen Tea Box 25s,TEA-01,150.00,PCS,30`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2">
            <Upload className="h-6 w-6 text-orange-500" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Bulk Import Inventory (CSV)</h2>
              <p className="text-xs text-slate-500">Preview and validate items before committing to catalogue</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">Supported CSV format headers:</p>
            <code className="mt-1 block text-xs font-mono text-orange-600 bg-white p-2 rounded border border-slate-200">
              name, sku, price, unit, stock
            </code>
            <button
              type="button"
              onClick={() => {
                setCsvText(sampleCsv);
              }}
              className="mt-2 text-xs font-bold text-orange-600 hover:underline"
            >
              Load sample CSV data
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Paste CSV data:</label>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Paste comma-separated rows here..."
              className="w-full rounded-lg border border-slate-200 p-3 font-mono text-xs focus:border-orange-500 focus:outline-none"
            />
          </div>

          <Button type="button" onClick={handleParse} variant="outline" className="w-full text-xs font-bold">
            <FileText className="mr-2 h-4 w-4" /> Parse & Validate Preview
          </Button>

          {errors.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 space-y-1">
              <div className="flex items-center gap-1 font-bold">
                <AlertCircle className="h-4 w-4 text-red-500" /> Validation Messages:
              </div>
              {errors.map((err, idx) => (
                <div key={idx}>• {err}</div>
              ))}
            </div>
          )}

          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-700">
                Ready to Import ({parsedRows.length} valid item{parsedRows.length > 1 ? 's' : ''}):
              </h3>
              <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 divide-y text-xs">
                {parsedRows.map((r, i) => (
                  <div key={i} className="flex justify-between p-2 hover:bg-slate-50">
                    <span className="font-semibold text-slate-800">{r.name}</span>
                    <span className="text-slate-500">
                      SKU: {r.sku || 'Auto'} | ₹{r.sellingPrice || '0.00'} | Qty: {r.openingStock || '0'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {importedCount > 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-700">
              <CheckCircle className="h-5 w-5 text-emerald-600" /> Successfully imported {importedCount} item(s)!
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t p-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            onClick={handleImport}
            disabled={busy || parsedRows.length === 0}
            className="bg-orange-500 font-bold hover:bg-orange-600"
          >
            {busy ? 'Importing…' : `Commit ${parsedRows.length} Items to Inventory`}
          </Button>
        </div>
      </div>
    </div>
  );
}
