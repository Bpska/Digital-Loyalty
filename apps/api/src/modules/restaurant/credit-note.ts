import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';

export interface CreditNote {
  noteNo: string; receiptNo: string; date: string; invoiceDate: string; reason: string; placeOfSupply: string | null;
  taxableTotal: number; cgst: number; sgst: number; igst: number; cess: number; total: number;
}

/** India's financial year runs April to March: January 2027 is 26-27. */
export function financialYear(date: Date) {
  const india = new Date(date.getTime() + 5.5 * 3600_000);
  const start = india.getUTCMonth() >= 3 ? india.getUTCFullYear() : india.getUTCFullYear() - 1;
  return `${String(start % 100).padStart(2, '0')}-${String((start + 1) % 100).padStart(2, '0')}`;
}

type Doc = {
  branchId: string; placeOfSupply: string | null; createdAt: Date; finalizedAt: Date | null;
  taxableTotal: Prisma.Decimal; cgst: Prisma.Decimal; sgst: Prisma.Decimal; igst: Prisma.Decimal; cess: Prisma.Decimal; grandTotal: Prisma.Decimal;
};

const COLUMNS = Prisma.sql`note_no AS "noteNo", receipt_no AS "receiptNo", created_at AS date, invoice_date AS "invoiceDate", reason,
  place_of_supply AS "placeOfSupply", taxable_total::float8 AS "taxableTotal", cgst::float8, sgst::float8, igst::float8, cess::float8, total::float8`;

const serialize = (row: any): CreditNote => ({ ...row, date: new Date(row.date).toISOString(), invoiceDate: new Date(row.invoiceDate).toISOString() });

/** The caller holds the business's refund lock, so the next number cannot be taken twice. */
export async function issueCreditNote(
  tx: Prisma.TransactionClient,
  input: { businessId: string; actorId: string; documentId: string; receiptNo: string; reason: string; docs: Doc[] },
): Promise<CreditNote> {
  const { businessId, docs } = input;
  const now = new Date();
  const year = financialYear(now);
  const [last] = await tx.$queryRaw<{ sequence: number }[]>`SELECT coalesce(max(sequence), 0)::int AS sequence FROM credit_notes WHERE business_id = ${businessId}::uuid AND financial_year = ${year}`;
  const sequence = (last?.sequence ?? 0) + 1;
  // GST numbers may be at most 16 characters: CN/26-27/00001.
  const noteNo = `CN/${year}/${String(sequence).padStart(5, '0')}`;
  const sum = (field: 'taxableTotal' | 'cgst' | 'sgst' | 'igst' | 'cess' | 'grandTotal') => docs.reduce((total, doc) => total.plus(doc[field]), new Prisma.Decimal(0));
  const [row] = await tx.$queryRaw<any[]>(Prisma.sql`
    INSERT INTO credit_notes (id, business_id, branch_id, document_id, receipt_no, note_no, financial_year, sequence, invoice_date, reason,
      place_of_supply, taxable_total, cgst, sgst, igst, cess, total, created_by, created_at)
    VALUES (${uuidv7()}::uuid, ${businessId}::uuid, ${docs[0]!.branchId}::uuid, ${input.documentId}::uuid, ${input.receiptNo}, ${noteNo}, ${year}, ${sequence},
      ${docs[0]!.finalizedAt ?? docs[0]!.createdAt}, ${input.reason}, ${docs[0]!.placeOfSupply}, ${sum('taxableTotal')}, ${sum('cgst')}, ${sum('sgst')},
      ${sum('igst')}, ${sum('cess')}, ${sum('grandTotal')}, ${input.actorId}::uuid, ${now})
    RETURNING ${COLUMNS}`);
  return serialize(row);
}

export async function creditNotesByReceipt(tx: Prisma.TransactionClient, businessId: string, receiptNos: string[]) {
  const notes = new Map<string, CreditNote>();
  if (!receiptNos.length) return notes;
  const rows = await tx.$queryRaw<any[]>(Prisma.sql`SELECT ${COLUMNS} FROM credit_notes WHERE business_id = ${businessId}::uuid AND receipt_no IN (${Prisma.join(receiptNos)})`);
  for (const row of rows ?? []) notes.set(row.receiptNo, serialize(row));
  return notes;
}

/** Credit notes dated in a period, for the GST export. */
export async function creditNotesBetween(tx: Prisma.TransactionClient, businessId: string, from: Date, to: Date) {
  const rows = await tx.$queryRaw<any[]>(Prisma.sql`SELECT ${COLUMNS} FROM credit_notes WHERE business_id = ${businessId}::uuid AND created_at BETWEEN ${from} AND ${to} ORDER BY financial_year, sequence`);
  return (rows ?? []).map(serialize);
}
