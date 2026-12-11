(() => {
  "use strict";

  function createAudio(onError) {
    let enabled = false;
    let context = null;

    function play(effect) {
      if (!enabled) {
        return;
      }

      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        reportError(new Error("Web Audio is not supported."));
        return;
      }

      try {
        context = context || new AudioContextConstructor();
        if (context.state === "suspended") {
          context.resume().catch(reportError);
        }

        const notes = {
          jump: [440, 0.07, "sine"],
          land: [220, 0.08, "triangle"],
          collect: [740, 0.12, "sine"],
          discover: [560, 0.2, "triangle"],
          dash: [310, 0.07, "sawtooth"],
          secret: [880, 0.22, "sine"],
        };
        const note = notes[effect];
        if (!note) {
          return;
        }

        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const now = context.currentTime;
        oscillator.type = note[2];
        oscillator.frequency.setValueAtTime(note[0], now);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(80, note[0] * 0.72), now + note[1]);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + note[1]);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + note[1] + 0.01);
      } catch (error) {
        reportError(error);
      }
    }

    function reportError(error) {
      enabled = false;
      if (typeof onError === "function") {
        onError(error);
      }
    }

    return {
      play,
      setEnabled(value) {
        enabled = Boolean(value);
      },
      isEnabled() {
        return enabled;
      },
    };
  }

  window.SkyAudio = { createAudio };
})();