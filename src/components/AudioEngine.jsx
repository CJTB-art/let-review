import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/appStore';

const AudioContextClass = () => window.AudioContext || window.webkitAudioContext;

function ramp(gain, start, end, startTime, duration) {
  gain.cancelScheduledValues(startTime);
  gain.setValueAtTime(start, startTime);
  gain.exponentialRampToValueAtTime(Math.max(end, 0.0001), startTime + duration);
}

export function AudioEngine() {
  const audioEnabled = useAppStore(s => s.audioEnabled);
  const engineRef = useRef(null);

  useEffect(() => {
    if (!engineRef.current) {
      engineRef.current = createEngine();
    }
    const engine = engineRef.current;

    if (audioEnabled) engine.start();
    else engine.stop();

    return () => engine.stop();
  }, [audioEnabled]);

  return null;
}

function createEngine() {
  let ctx;
  let master;
  let musicGain;
  let sfxGain;
  let filter;
  let tickTimer;
  let musicTimer;
  let previousParts;
  let started = false;
  let pendingUnlock = false;
  const drones = [];
  const musicNotes = [146.83, 174.61, 220, 207.65, 174.61, 130.81];
  let musicStep = 0;

  function ensureContext() {
    if (ctx) return ctx;
    const Ctor = AudioContextClass();
    if (!Ctor) return null;

    ctx = new Ctor();
    master = ctx.createGain();
    musicGain = ctx.createGain();
    sfxGain = ctx.createGain();
    filter = ctx.createBiquadFilter();

    master.gain.value = 0.52;
    musicGain.gain.value = 0.18;
    sfxGain.gain.value = 0.42;
    filter.type = 'lowpass';
    filter.frequency.value = 1500;
    filter.Q.value = 0.35;

    musicGain.connect(filter);
    filter.connect(master);
    sfxGain.connect(master);
    master.connect(ctx.destination);
    return ctx;
  }

  function resume() {
    const audio = ensureContext();
    if (!audio) return false;
    if (audio.state !== 'suspended') return true;
    audio.resume().catch(() => {});
    return audio.state !== 'suspended';
  }

  function bindUnlock() {
    if (pendingUnlock) return;
    pendingUnlock = true;
    const unlock = () => {
      pendingUnlock = false;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      const audio = ensureContext();
      if (!audio) return;
      audio.resume().finally(() => {
        if (!started) return;
        startMusic();
        scheduleTick();
      });
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  function tone({ frequency, type = 'sine', gain = 0.12, duration = 0.12, destination = sfxGain, when = 0 }) {
    const audio = ensureContext();
    if (!audio || audio.state === 'suspended') return;
    const start = audio.currentTime + when;
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    ramp(env.gain, gain, 0.0001, start + 0.02, duration);
    osc.connect(env);
    env.connect(destination);
    osc.start(start);
    osc.stop(start + duration + 0.08);
  }

  function tick(kind = 'second') {
    if (kind === 'day') {
      tone({ frequency: 110, type: 'sine', gain: 0.18, duration: 0.95 });
      tone({ frequency: 220, type: 'triangle', gain: 0.07, duration: 0.7, when: 0.04 });
      return;
    }
    if (kind === 'hour') {
      tone({ frequency: 196, type: 'sine', gain: 0.14, duration: 0.42 });
      tone({ frequency: 392, type: 'triangle', gain: 0.08, duration: 0.34, when: 0.05 });
      return;
    }
    if (kind === 'minute') {
      tone({ frequency: 720, type: 'triangle', gain: 0.12, duration: 0.1 });
      tone({ frequency: 1080, type: 'square', gain: 0.045, duration: 0.08, when: 0.08 });
      return;
    }
    tone({ frequency: 940, type: 'square', gain: 0.055, duration: 0.045 });
    tone({ frequency: 470, type: 'triangle', gain: 0.04, duration: 0.06, when: 0.012 });
  }

  function currentParts() {
    const now = new Date();
    return {
      day: now.getDate(),
      hour: now.getHours(),
      minute: now.getMinutes(),
      second: now.getSeconds(),
    };
  }

  function runTick() {
    if (!started) return;
    const parts = currentParts();
    if (previousParts) {
      if (parts.day !== previousParts.day) tick('day');
      else if (parts.hour !== previousParts.hour) tick('hour');
      else if (parts.minute !== previousParts.minute) tick('minute');
      else if (parts.second !== previousParts.second) tick('second');
    } else {
      tick('second');
    }
    previousParts = parts;
    scheduleTick();
  }

  function scheduleTick() {
    clearTimeout(tickTimer);
    if (!started || !ctx || ctx.state === 'suspended') return;
    const delay = 1000 - (Date.now() % 1000);
    tickTimer = window.setTimeout(runTick, delay);
  }

  function startMusic() {
    const audio = ensureContext();
    if (!audio || audio.state === 'suspended' || drones.length) return;

    [73.42, 110, 146.83, 174.61].forEach((frequency, index) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = index === 0 ? 'sine' : 'triangle';
      osc.frequency.value = frequency;
      osc.detune.value = index % 2 ? 4 : -5;
      gain.gain.value = index === 0 ? 0.035 : 0.018;
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start();
      drones.push({ osc, gain });
    });

    musicTimer = window.setInterval(() => {
      const note = musicNotes[musicStep % musicNotes.length];
      const accent = musicStep % 4 === 0;
      tone({
        frequency: note,
        type: 'sine',
        gain: accent ? 0.032 : 0.022,
        duration: accent ? 0.55 : 0.34,
        destination: musicGain,
      });
      if (accent) {
        tone({ frequency: note / 2, type: 'triangle', gain: 0.018, duration: 0.7, destination: musicGain, when: 0.02 });
      }
      musicStep += 1;
    }, 1850);
  }

  function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
    while (drones.length) {
      const { osc, gain } = drones.pop();
      const now = ctx?.currentTime || 0;
      if (gain) ramp(gain.gain, gain.gain.value || 0.0001, 0.0001, now, 0.18);
      try {
        osc.stop(now + 0.24);
      } catch {
        // Oscillators can already be stopped during rapid audio toggles.
      }
    }
  }

  function playSfx(name) {
    if (!started || !resume()) return;
    if (name === 'success') {
      tone({ frequency: 523.25, type: 'sine', gain: 0.08, duration: 0.12 });
      tone({ frequency: 659.25, type: 'sine', gain: 0.07, duration: 0.14, when: 0.08 });
      tone({ frequency: 783.99, type: 'sine', gain: 0.06, duration: 0.18, when: 0.16 });
      return;
    }
    if (name === 'error') {
      tone({ frequency: 220, type: 'sawtooth', gain: 0.065, duration: 0.18 });
      tone({ frequency: 164.81, type: 'sawtooth', gain: 0.05, duration: 0.2, when: 0.12 });
      return;
    }
    if (name === 'correct') {
      tone({ frequency: 659.25, type: 'triangle', gain: 0.07, duration: 0.12 });
      tone({ frequency: 880, type: 'triangle', gain: 0.06, duration: 0.16, when: 0.09 });
      return;
    }
    if (name === 'wrong') {
      tone({ frequency: 196, type: 'square', gain: 0.055, duration: 0.1 });
      tone({ frequency: 146.83, type: 'square', gain: 0.048, duration: 0.12, when: 0.09 });
      return;
    }
    if (name === 'toggle') {
      tone({ frequency: 540, type: 'triangle', gain: 0.05, duration: 0.06 });
      tone({ frequency: 760, type: 'triangle', gain: 0.04, duration: 0.08, when: 0.04 });
      return;
    }
    tone({ frequency: 620, type: 'triangle', gain: 0.035, duration: 0.045 });
  }

  function handlePointer(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest('button, label[for], input[type="checkbox"], .choice-btn');
    if (!control || control.disabled) return;
    playSfx(control.matches('input[type="checkbox"]') ? 'toggle' : 'click');
  }

  function handleSfx(event) {
    playSfx(event.detail?.name || 'click');
  }

  function start() {
    started = true;
    if (!resume()) bindUnlock();
    startMusic();
    scheduleTick();
    window.addEventListener('pointerdown', handlePointer, true);
    window.addEventListener('let-sfx', handleSfx);
  }

  function stop() {
    started = false;
    clearTimeout(tickTimer);
    tickTimer = null;
    previousParts = null;
    stopMusic();
    window.removeEventListener('pointerdown', handlePointer, true);
    window.removeEventListener('let-sfx', handleSfx);
  }

  return { start, stop };
}
