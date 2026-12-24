// 澎湖海事校園環境音效系統（純 Web Audio API 合成：海浪聲、海風、雨聲與上下課鐘聲）

export function createAudioSystem() {
  let ctx = null;
  let masterGain = null;
  let waveGain = null;
  let windGain = null;
  let rainGain = null;
  let initialized = false;

  const settings = {
    muted: false,
    master: 0.45,
    ocean: 0.55,
    wind: 0.35,
    rain: 0.6
  };

  function createNoiseBuffer(audioCtx, duration = 4) {
    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // 柔和的布朗／粉紅混合噪音，聽起來像自然海浪與微風
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    return buffer;
  }

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = settings.muted ? 0 : settings.master;
    masterGain.connect(ctx.destination);

    const noiseBuf = createNoiseBuffer(ctx, 5);

    // 1. 澎湖海浪聲（低通濾波＋慢速起伏）
    const waveSrc = ctx.createBufferSource();
    waveSrc.buffer = noiseBuf;
    waveSrc.loop = true;
    const waveFilter = ctx.createBiquadFilter();
    waveFilter.type = 'lowpass';
    waveFilter.frequency.value = 340;
    waveGain = ctx.createGain();
    waveGain.gain.value = settings.ocean * 0.32;
    waveSrc.connect(waveFilter);
    waveFilter.connect(waveGain);
    waveGain.connect(masterGain);
    waveSrc.start();

    // 2. 海風輕拂聲
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 620;
    windFilter.Q.value = 1.8;
    windGain = ctx.createGain();
    windGain.gain.value = settings.wind * 0.12;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    windSrc.start();

    // 3. 下雨聲（平時靜音，雨天自動淡入）
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1200;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start();

    initialized = true;
  }

  function update(elapsed, playerPos, weatherState) {
    if (!initialized || !ctx || ctx.state !== 'running') return;

    masterGain.gain.setTargetAtTime(settings.muted ? 0 : settings.master, ctx.currentTime, 0.15);

    // 越靠近北側海堤 (z=-100) 或西側海堤 (x=-95)，海浪聲越清晰
    const distWest = Math.max(0, playerPos.x - (-96));
    const distNorth = Math.max(0, playerPos.z - (-100));
    const distSea = Math.min(distWest, distNorth);
    const proximity = Math.max(0.28, 1 - distSea / 140);
    const waveLfo = 0.65 + 0.35 * Math.sin(elapsed * 0.55);
    waveGain.gain.setTargetAtTime(settings.ocean * 0.34 * proximity * waveLfo, ctx.currentTime, 0.25);

    const windScale = Math.min(1.8, Math.max(0.5, (weatherState.windSpeed || 15) / 16));
    windGain.gain.setTargetAtTime(settings.wind * 0.14 * windScale, ctx.currentTime, 0.3);

    const isRain = weatherState.mode === 'rainy';
    rainGain.gain.setTargetAtTime(isRain ? settings.rain * 0.22 : 0, ctx.currentTime, 0.4);
  }

  // 試聽經典校園上下課鐘聲（西敏寺鐘聲）
  function playSchoolBell() {
    init();
    if (!ctx || settings.muted) return;
    const notes = [
      { f: 659.25, t: 0.0, d: 0.65 },  // E5
      { f: 523.25, t: 0.65, d: 0.65 }, // C5
      { f: 587.33, t: 1.3, d: 0.65 },  // D5
      { f: 392.00, t: 1.95, d: 1.1 },  // G4
      { f: 392.00, t: 3.25, d: 0.65 }, // G4
      { f: 587.33, t: 3.9, d: 0.65 },  // D5
      { f: 659.25, t: 4.55, d: 0.65 }, // E5
      { f: 523.25, t: 5.2, d: 1.2 }    // C5
    ];
    const now = ctx.currentTime + 0.05;
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = n.f;
      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.exponentialRampToValueAtTime(0.24, now + n.t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
    }
  }

  // 電梯按鈕音／抵達「叮咚」音效
  function playElevatorChime(isArrival = true) {
    init();
    if (!ctx || settings.muted) return;
    const now = ctx.currentTime + 0.02;
    const freqs = isArrival ? [880, 659.25] : [784];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t0 = now + idx * 0.22;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.6);
    });
  }

  // 找到隱藏彩蛋禮物盒的慶祝音效（輕快上升琶音＋閃亮和弦）
  function playGiftFanfare() {
    init();
    if (!ctx || settings.muted) return;
    const now = ctx.currentTime + 0.02;
    const notes = [
      { f: 523.25, t: 0.0, d: 0.16, type: 'triangle', vol: 0.22 },   // C5
      { f: 659.25, t: 0.11, d: 0.16, type: 'triangle', vol: 0.22 },  // E5
      { f: 783.99, t: 0.22, d: 0.18, type: 'triangle', vol: 0.24 },  // G5
      { f: 1046.50, t: 0.34, d: 0.62, type: 'sine', vol: 0.26 },     // C6
      { f: 1318.51, t: 0.38, d: 0.56, type: 'sine', vol: 0.16 },     // E6
      { f: 1567.98, t: 0.42, d: 0.52, type: 'sine', vol: 0.14 }      // G6
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = n.type;
      osc.frequency.value = n.f;
      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.exponentialRampToValueAtTime(n.vol, now + n.t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.04);
    }
  }

  // 遠方西瀛虹橋煙火綻放的柔和低頻砰聲（僅於音效已啟動且未靜音時播放）
  function playFireworkPop(isMain = false) {
    if (!initialized || !ctx || settings.muted) return;
    const now = ctx.currentTime + 0.02;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isMain ? 120 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (isMain ? 0.38 : 0.24));
    const peak = isMain ? 0.14 : 0.07;
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isMain ? 0.42 : 0.28));
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  function setSetting(key, val) {
    settings[key] = val;
    if (key === 'muted' && initialized && masterGain) {
      masterGain.gain.setTargetAtTime(val ? 0 : settings.master, ctx.currentTime, 0.1);
    }
  }

  return {
    init,
    update,
    playSchoolBell,
    playElevatorChime,
    playGiftFanfare,
    playFireworkPop,
    settings,
    setSetting
  };
}
