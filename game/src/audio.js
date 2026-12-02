// Velocity Vale GP — WebAudio bleeps only, no files. One job: countdown beeps, lap chime, engine hum.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  const ensure = () => {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      return true;
    } catch { return false; }
  };
  const beep = (freq, seconds, type = 'square', volume = 0.05) => {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  };
  return {
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    countBeep() { beep(440, 0.14); },
    goBeep() { beep(880, 0.32); },
    lapChime() { beep(660, 0.1, 'triangle', 0.06); setTimeout(() => beep(990, 0.16, 'triangle', 0.06), 90); },
    finishFanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.06), i * 120)); },
    setEngine(speedRatio, racing) {
      if (!ctx) return;
      if (racing && !engineOsc) {
        engineOsc = ctx.createOscillator();
        engineGain = ctx.createGain();
        engineOsc.type = 'sawtooth';
        engineGain.gain.value = 0.012;
        engineOsc.connect(engineGain).connect(ctx.destination);
        engineOsc.start();
      }
      if (engineOsc) {
        engineOsc.frequency.value = 55 + speedRatio * 130;
        engineGain.gain.value = racing ? 0.012 : 0.0;
      }
    },
  };
}
