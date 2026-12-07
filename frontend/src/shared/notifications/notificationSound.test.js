import test from 'node:test';
import assert from 'node:assert/strict';
import { createNotificationSound } from './notificationSound.js';

function environment() {
  const storage = new Map(); const result = { notes: 0, closes: 0 };
  globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
  globalThis.window = { AudioContext: class {
    state = 'suspended'; currentTime = 0; destination = {};
    resume = async () => { this.state = 'running'; };
    close = async () => { result.closes++; };
    createOscillator = () => ({ frequency: {}, connect() {}, disconnect() {}, start() { result.notes++; }, stop() {} });
    createGain = () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} });
  } };
  return result;
}

test('sound waits for activation, rings once, and does not repeat during polling', async () => {
  const result = environment(); const blocked = [];
  const sound = createNotificationSound('business:user', value => blocked.push(value));
  sound.notify(['booking-1']); assert.equal(result.notes, 0); assert.equal(blocked.at(-1), true);
  await sound.unlock(); assert.equal(result.notes, 2); assert.equal(blocked.at(-1), false);
  sound.notify(['booking-1']); assert.equal(result.notes, 2);
  sound.notify(['booking-1', 'booking-2']); assert.equal(result.notes, 4);
  sound.destroy();
});
test('reloads retain played IDs, and other businesses have separate sound history', async () => {
  const result = environment();
  const first = createNotificationSound('first:user', () => {}); await first.unlock(); first.notify(['booking']); first.destroy();
  const reload = createNotificationSound('first:user', () => {}); await reload.unlock(); reload.notify(['booking']);
  assert.equal(result.notes, 2);
  const other = createNotificationSound('other:user', () => {}); await other.unlock(); other.notify(['booking']);
  assert.equal(result.notes, 4); reload.destroy(); other.destroy();
});
test('an alert dismissed before activation never rings later', async () => {
  const result = environment(); const sound = createNotificationSound('business:user', () => {});
  sound.notify(['dismissed']); sound.notify([]); await sound.unlock(); assert.equal(result.notes, 0); sound.destroy();
});
test('destroyed business sessions cannot play queued alerts', async () => {
  const result = environment(); const sound = createNotificationSound('business:user', () => {});
  sound.notify(['old-business-booking']); sound.destroy(); await sound.unlock(); sound.notify(['another']); assert.equal(result.notes, 0);
});
