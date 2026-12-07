import test from 'node:test';
import assert from 'node:assert/strict';
import {hotelRevenueCsv} from './revenueCsv.js';
test('report exports retain range, quoted names and actual amounts',()=>{const csv=hotelRevenueCsv({propertyName:'Hotel, Main',period:'custom',startDate:'2026-12-01',endDate:'2026-12-02',kind:'ledger',ledger:[{guestName:'Guest "One"',amount:123.45,date:'2026-12-01'}]});assert.ok(csv.includes('"Hotel, Main"'));assert.ok(csv.includes('"Guest ""One"""'));assert.ok(csv.includes('123.45'));assert.ok(csv.includes('"2026-12-02"'));});
test('spreadsheet formulas in customer text are exported as text',()=>{const csv=hotelRevenueCsv({kind:'ledger',ledger:[{guestName:'=1+1',amount:-10}]});assert.ok(csv.includes("'=1+1"));assert.ok(csv.includes(',-10,'));});
