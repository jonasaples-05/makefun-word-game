// Tiny sounds, made with the Web Audio oscillator — no audio files, no network. A flip clicks,
// a check chimes when letters are right and buzzes when none are, a solve plays a little arpeggio.
// Everything is guarded: no audio context exists until the player first interacts, and a muted
// game stays silent.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(frequency, seconds, type, delay) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const start = audio.currentTime + (delay ?? 0);
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type ?? 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds);
  }

  return {
    flip() {
      tone(520, 0.07, 'triangle', 0);
    },
    checkSome() {
      tone(440, 0.1, 'sine', 0);
      tone(660, 0.12, 'sine', 0.09);
    },
    checkNone() {
      tone(180, 0.16, 'sawtooth', 0);
    },
    hint() {
      tone(880, 0.1, 'sine', 0);
    },
    solve() {
      tone(523, 0.12, 'sine', 0);
      tone(659, 0.12, 'sine', 0.1);
      tone(784, 0.2, 'sine', 0.2);
    },
    fail() {
      tone(330, 0.14, 'sine', 0);
      tone(220, 0.22, 'sine', 0.12);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
