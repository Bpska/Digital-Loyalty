// A quiet two-note bell, synthesized locally. Audio is unlocked by a user gesture.
export function createNotificationSound(scope, onBlocked) {
  let context;
  let destroyed = false;
  let pending = [];
  let played;
  try { played = new Set(JSON.parse(localStorage.getItem(`business-alert-sounds:${scope}`) || '[]')); } catch { played = new Set(); }
  const ring = () => {
    if (destroyed || !pending.length) return;
    if (!context || context.state !== 'running') { onBlocked(true); return; }
    const start = context.currentTime;
    [880, 1174.66].forEach((frequency, index) => {
      const tone = context.createOscillator(); const gain = context.createGain();
      tone.type = 'sine'; tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start + index * .16);
      gain.gain.linearRampToValueAtTime(.1, start + index * .16 + .015);
      gain.gain.exponentialRampToValueAtTime(.001, start + index * .16 + .75);
      tone.connect(gain); gain.connect(context.destination); tone.start(start + index * .16); tone.stop(start + index * .16 + .8);
      tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    });
    pending.forEach(id => played.add(id)); pending = [];
    try { localStorage.setItem(`business-alert-sounds:${scope}`, JSON.stringify([...played].slice(-500))); } catch { /* Storage can be disabled. */ }
    onBlocked(false);
  };
  const unlock = async () => {
    if (destroyed) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) { onBlocked(true); return; }
      context ||= new AudioContext();
      if (context.state === 'suspended') await context.resume();
      if (!destroyed) { onBlocked(context.state !== 'running'); ring(); }
    } catch { onBlocked(true); }
  };
  return {
    unlock,
    notify: ids => { pending = [...new Set(ids.filter(id => !played.has(id)))]; ring(); },
    destroy: () => { destroyed = true; pending = []; context?.close().catch(() => {}); },
  };
}
