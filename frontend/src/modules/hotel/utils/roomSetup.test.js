import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoomNumbers, selectedAmenityCodes } from './roomSetup.js';
test('room lists expand ranges, preserve leading zeros and deduplicate',()=>{assert.deepEqual(parseRoomNumbers('001-003, 002, Suite A'),['001','002','003','002','Suite A'].filter((n,i,a)=>a.indexOf(n)===i));assert.deepEqual(parseRoomNumbers(''),[]);});
test('room lists reject descending, oversized and invalid-length input',()=>{for(const value of ['105-101','1-51','a'.repeat(41),Array.from({length:51},(_,i)=>`A${i}`).join(',')])assert.throws(()=>parseRoomNumbers(value));});
test('saved amenity selections accept nested category links',()=>assert.deepEqual(selectedAmenityCodes({amenities:[{amenity:{code:'WIFI'}},{code:'DESK'},{}]}),['WIFI','DESK']));
