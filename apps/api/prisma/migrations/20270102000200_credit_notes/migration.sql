-- A paid bill is never edited. A refund issues a numbered GST credit note against it.
CREATE TABLE credit_notes (
  id               uuid PRIMARY KEY,
  business_id      uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  branch_id        uuid NOT NULL,
  document_id      uuid NOT NULL,
  receipt_no       text NOT NULL,
  note_no          text NOT NULL,
  financial_year   text NOT NULL,
  sequence         int  NOT NULL,
  invoice_date     timestamptz NOT NULL,
  reason           text NOT NULL,
  place_of_supply  text,
  taxable_total    numeric(14,2) NOT NULL,
  cgst             numeric(14,2) NOT NULL,
  sgst             numeric(14,2) NOT NULL,
  igst             numeric(14,2) NOT NULL,
  cess             numeric(14,2) NOT NULL,
  total            numeric(14,2) NOT NULL,
  created_by       uuid,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, financial_year, sequence),
  UNIQUE (business_id, document_id)
);
CREATE INDEX credit_notes_period_idx ON credit_notes(business_id, created_at);

-- Bills refunded before this change get their credit note too, numbered in the order refunded.
INSERT INTO credit_notes (id, business_id, branch_id, document_id, receipt_no, note_no, financial_year, sequence, invoice_date, reason,
  place_of_supply, taxable_total, cgst, sgst, igst, cess, total, created_by, created_at)
SELECT gen_random_uuid(), x.business_id, x.branch_id, x.id, x.doc_no,
       'CN/' || x.fy || '/' || lpad(x.seq::text, 5, '0'), x.fy, x.seq, x.invoice_date, x.reason,
       x.place_of_supply, x.taxable_total, x.cgst, x.sgst, x.igst, x.cess, x.grand_total, x.actor, x.refunded_at
  FROM (
    SELECT y.*, row_number() OVER (PARTITION BY y.business_id, y.fy ORDER BY y.refunded_at, y.id)::int AS seq
      FROM (
        SELECT DISTINCT ON (d.id) d.id, d.business_id, d.branch_id, coalesce(d.doc_no, d.id::text) AS doc_no,
               coalesce(d.finalized_at, d.created_at) AS invoice_date, coalesce(e.payload->>'reason', 'Refund') AS reason,
               d.place_of_supply, d.taxable_total, d.cgst, d.sgst, d.igst, d.cess, d.grand_total,
               CASE WHEN e.payload->>'refundedBy' ~* '^[0-9a-f-]{36}$' THEN (e.payload->>'refundedBy')::uuid END AS actor,
               e.created_at AS refunded_at,
               to_char((e.created_at AT TIME ZONE 'Asia/Kolkata') - interval '3 months', 'YY') || '-' ||
               to_char((e.created_at AT TIME ZONE 'Asia/Kolkata') + interval '9 months', 'YY') AS fy
          FROM outbox_events e JOIN sales_documents d ON d.id = e.aggregate_id AND d.business_id = e.business_id
         WHERE e.event_type = 'restaurant.bill.refunded'
         ORDER BY d.id, e.created_at
      ) y
  ) x;
