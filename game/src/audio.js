// Tiny WebAudio blips: a scan that answers, a discovery that lands, a hit
// that stings, a dock that pays. No audio files, nothing loaded; the context
// is created on the first user gesture and stays muted until then.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = undefined;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context || null;
  }

  function blip(frequency, seconds, type, gain) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(gain, audio.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
    oscillator.connect(envelope);
    envelope.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + seconds);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    chart() {
      blip(660, 0.12, 'sine', 0.12);
      setTimeout(() => blip(990, 0.18, 'sine', 0.12), 110);
    },
    dock() {
      blip(523, 0.1, 'triangle', 0.1);
      setTimeout(() => blip(784, 0.16, 'triangle', 0.1), 100);
    },
    fuel() {
      blip(440, 0.1, 'sine', 0.09);
    },
    hit() {
      blip(110, 0.25, 'square', 0.14);
    },
    win() {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        setTimeout(() => blip(frequency, 0.22, 'triangle', 0.11), index * 130);
      });
    },
  };
}
