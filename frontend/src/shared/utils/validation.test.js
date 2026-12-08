import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizePersonNameInput,
  validatePersonName,
  sanitizeBasicPhoneInput,
  validateBasicPhone,
  validateEmail,
  validateGstin,
  validateNumberField,
  validateTextLength,
} from './validation.js';

test('person name rejects digits and invalid characters while preserving real names', () => {
  assert.equal(sanitizePersonNameInput('Aarav 123 Sharma!'), 'Aarav Sharma');
  assert.equal(validatePersonName('12345'), 'Full name cannot contain numbers.');
  assert.equal(validatePersonName('Aarav99'), 'Full name cannot contain numbers.');
  assert.equal(validatePersonName('A'), 'Full name must have at least 2 letters.');
  assert.equal(validatePersonName('Aarav Sharma'), '');
  assert.equal(validatePersonName("Dr. S. K. O'Connor"), '');
});

test('basic phone sanitizer and validator enforce 10 to 11 digits only', () => {
  assert.equal(sanitizeBasicPhoneInput('5646564545647654'), '56465645456');
  assert.equal(sanitizeBasicPhoneInput('+91 98765 43210'), '9876543210');
  assert.equal(validateBasicPhone('5646564545647654'), 'Phone number must be 10 to 11 digits.');
  assert.equal(validateBasicPhone('98765'), 'Phone number must be 10 to 11 digits.');
  assert.equal(validateBasicPhone('0000000000'), 'Enter a valid phone number.');
  assert.equal(validateBasicPhone('98765abcde'), 'Phone number can only contain digits.');
  assert.equal(validateBasicPhone('9876543210'), '');
  assert.equal(validateBasicPhone('09876543210'), '');
  assert.equal(validateBasicPhone('+919876543210', 'Mobile number', { allowCountryPrefix: true }), '');
});

test('email, GSTIN, numeric, and text helpers enforce bounds cleanly', () => {
  assert.equal(validateEmail('bad-email'), 'Enter a valid email address.');
  assert.equal(validateEmail('owner@example.com', 'Email', { required: true }), '');
  assert.equal(validateGstin('BADGST'), 'Enter a valid 15-character GSTIN (e.g. 21ABCDE1234F1Z5).');
  assert.equal(validateGstin('21ABCDE1234F1Z5'), '');
  assert.equal(validateNumberField('0', 'Seats', { min: 1, max: 100, integer: true }), 'Seats must be at least 1.');
  assert.equal(validateNumberField('5', 'Seats', { min: 1, max: 100, integer: true }), '');
  assert.equal(validateTextLength('x'.repeat(301), 'Notes', { max: 300 }), 'Notes must be at most 300 characters.');
});
