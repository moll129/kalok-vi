
let audioContext;

let enabled = true;

try {
  enabled = localStorage.getItem("mollok-sound") !== "off";
} catch {}

export function soundEnabled() {
  return enabled;
}

export function setSoundEnabled(value) {
  enabled = Boolean(value);

  try {
    localStorage.setItem(
      "mollok-sound",
      enabled ? "on" : "off"
    );
  } catch {}
}

const sounds = {
  click: [
    [650, 0, 0.06, "sine"],
    [900, 0.04, 0.05, "sine"]
  ],

  open: [
    [350, 0, 0.08, "triangle"],
    [550, 0.06, 0.08, "triangle"],
    [800, 0.12, 0.1, "sine"]
  ],

  close: [
    [700, 0, 0.07, "sine"],
    [350, 0.06, 0.09, "triangle"]
  ],

  startup: [
    [130, 0, 0.25, "triangle"],
    [196, 0.15, 0.25, "triangle"],
    [262, 0.3, 0.3, "sine"],
    [392, 0.5, 0.4, "sine"]
  ],

  rankup: [
    [392, 0, 0.2, "triangle"],
    [494, 0.15, 0.2, "triangle"],
    [587, 0.3, 0.2, "triangle"],
    [784, 0.45, 0.6, "triangle"],
    [392, 0.45, 0.6, "sine"],
    [988, 0.65, 0.4, "sine"]
  ],

  success: [
    [523, 0, 0.12, "sine"],
    [659, 0.1, 0.12, "sine"],
    [784, 0.2, 0.25, "triangle"]
  ],

  error: [
    [250, 0, 0.12, "triangle"],
    [150, 0.12, 0.2, "triangle"]
  ]
};

export async function playSound(name = "click") {
  if (!enabled) return;

  try {
    const AudioClass =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioClass) return;

    if (!audioContext) {
      audioContext = new AudioClass();
    }

    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }

    if (!enabled) return;

    const notes = sounds[name] || sounds.click;
    const start = audioContext.currentTime;

    notes.forEach(([frequency, delay, duration, type]) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.type = type;
      oscillator.frequency.value = frequency;

      const time = start + delay;

      gain.gain.setValueAtTime(0.001, time);

      gain.gain.exponentialRampToValueAtTime(
        0.065,
        time + 0.01
      );

      gain.gain.exponentialRampToValueAtTime(
        0.001,
        time + duration
      );

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      oscillator.start(time);
      oscillator.stop(time + duration + 0.02);

      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    });

  } catch (error) {
    console.warn("Game sound unavailable", error);
  }
}
