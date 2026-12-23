import * as THREE from 'three';
import { SCHOOL_COORDS } from './campusData.js';

const WEATHER_LABELS = {
  sunny: { name: '艷陽高照', icon: '☀️' },
  partly_cloudy: { name: '藍天白雲', icon: '🌤️' },
  overcast: { name: '多雲陰天', icon: '☁️' },
  rainy: { name: '下雨天', icon: '🌧️' }
};

const TIME_LABELS = {
  auto: { name: '即時時間', icon: '🕒' },
  day: { name: '白天', icon: '☀️' },
  sunset: { name: '傍晚夕陽', icon: '🌅' },
  night: { name: '夜晚', icon: '🌙' }
};

export function createWeatherSystem(scene) {
  // === 狀態 ===
  const state = {
    source: 'live',          // 'live' | 'manual'
    liveMode: 'partly_cloudy',
    manualMode: 'auto',      // 'auto' | 'sunny' | 'partly_cloudy' | 'overcast' | 'rainy'
    mode: 'partly_cloudy',   // 實際生效天氣
    temperature: 24,
    windSpeed: 16,
    cloudCover: 35,
    wmoCode: 1,
    liveReady: false,
    timeSetting: 'auto',     // 'auto' | 'day' | 'sunset' | 'night'
    effectiveTime: 'day',    // 'day' | 'sunset' | 'night'
    nightFactor: 0           // 0=全亮白天, 1=夜晚
  };

  // === 光源配置 ===
  const hemiLight = new THREE.HemisphereLight('#bfe4ff', '#6b8568', 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff8e7', 1.45);
  sunLight.position.set(70, 110, 45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 340;
  const d = 135;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // 遠方霧氣
  const fog = new THREE.FogExp2('#9ad1f5', 0.0022);
  scene.fog = fog;
  scene.background = new THREE.Color('#7ec8f8');

  // === 漸層天空球（支援日夜與澎湖夕陽晚霞）===
  const skyGeo = new THREE.SphereGeometry(520, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#2580d8') },
      horizonColor: { value: new THREE.Color('#b6e3ff') },
      bottomColor: { value: new THREE.Color('#649bb8') }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(horizonColor, topColor, pow(h, 0.55))
          : mix(horizonColor, bottomColor, pow(-h, 0.6));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // === 太陽與月亮光球 ===
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(14, 18, 18),
    new THREE.MeshBasicMaterial({ color: '#fff4c2' })
  );
  scene.add(sunOrb);

  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(24, 16, 16),
    new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.25 })
  );
  sunOrb.add(sunHalo);

  const moonOrb = new THREE.Mesh(
    new THREE.SphereGeometry(10, 16, 16),
    new THREE.MeshBasicMaterial({ color: '#e2e8f0' })
  );
  moonOrb.position.set(-140, 150, -210);
  moonOrb.visible = false;
  scene.add(moonOrb);

  // === 夜間星空 ===
  const starCount = 420;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82);
    const r = 460;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, transparent: true, opacity: 0 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // === 3D 立體漂浮雲朵（隨天氣改變數量、顏色與澎湖風速移動）===
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.92,
    flatShading: true,
    transparent: true,
    opacity: 0.94
  });
  const clouds = [];
  for (let i = 0; i < 34; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(6.5 + (p % 2) * 3.2, 1),
        cloudMat
      );
      m.position.set((p - (puffs - 1) / 2) * 7.2, (p % 2) * 2.2, ((p * 3) % 3 - 1) * 3.0);
      m.scale.set(1.25, 0.58, 1.0);
      cg.add(m);
    }
    cg.position.set(
      (Math.random() - 0.5) * 440,
      58 + Math.random() * 34,
      (Math.random() - 0.5) * 440
    );
    const baseScale = 0.85 + Math.random() * 0.8;
    cg.scale.setScalar(baseScale);
    cloudsGroup.add(cg);
    clouds.push({ group: cg, baseScale, speedMult: 0.7 + Math.random() * 0.6, index: i });
  }
  scene.add(cloudsGroup);

  // === 全校有屋頂／室內／走廊遮棚區（下雨天僅在戶外落雨，室內教室、樓梯間、電梯與走廊內絕不出現雨絲與水窪！）===
  const ROOFED_ZONES = [
    // 莊敬樓 1F~5F 全棟（含 5F 學習中心、多功能討論室、東西樓梯間與 1F~5F 陽台遮雨棚）
    { minX: -28.6, maxX: 42.5, minZ: -38.6, maxZ: -24.0, roofY: 19.5 },
    // 莊敬樓電梯井與自強樓北端室內連通樓梯
    { minX: -32.2, maxX: -24.2, minZ: -24.6, maxZ: -17.0, roofY: 20.0 },
    // 自強樓 1F~3F 全棟（含架高走廊與下方穿堂）
    { minX: -39.5, maxX: -25.6, minZ: -24.6, maxZ: 22.6, roofY: 14.0 },
    // 自強 2F ↔ 敬業 2F 連通空橋與圖書館 3F 斜向樓梯管道
    { minX: -35.6, maxX: -25.8, minZ: 21.8, maxZ: 32.5, roofY: 10.5 },
    // 敬業樓 1F~4F 全棟（含連通走廊、中央穿堂、折返樓梯與 2F~4F 北側走廊）
    { minX: -26.8, maxX: 34.4, minZ: 23.6, maxZ: 35.2, roofY: 16.0 },
    // 警衛室與綠色機車停車棚
    { minX: -10.0, maxX: 26.5, minZ: 41.6, maxZ: 48.0, roofY: 3.6 },
    // 新行政大樓（含中央穿堂）與學生活動中心
    { minX: 47.5, maxX: 62.5, minZ: -28.5, maxZ: 25.3, roofY: 13.5 },
    { minX: 45.5, maxX: 68.5, minZ: 26.2, maxZ: 46.5, roofY: 14.0 },
    // 海洋圖書館（含玻璃圓塔）
    { minX: -45.5, maxX: -25.2, minZ: 31.6, maxZ: 46.4, roofY: 16.5 },
    // 西側實習工廠群、體育館、綜合實習大樓、宿舍、汽車大樓
    { minX: -74.5, maxX: -55.5, minZ: 19.5, maxZ: 46.5, roofY: 12.0 },
    { minX: -76.5, maxX: -53.5, minZ: -4.5, maxZ: 14.5, roofY: 11.0 },
    { minX: -76.5, maxX: -53.5, minZ: -26.5, maxZ: -9.5, roofY: 11.5 },
    { minX: -76.5, maxX: -54.5, minZ: -51.5, maxZ: -31.5, roofY: 15.0 },
    { minX: -46.5, maxX: -32.5, minZ: -55.0, maxZ: -44.0, roofY: 19.5 },
    { minX: -91.5, maxX: -79.5, minZ: -16.5, maxZ: -1.5, roofY: 12.5 },
    { minX: -91.5, maxX: -79.5, minZ: -36.5, maxZ: -19.5, roofY: 12.0 },
    { minX: 29.5, maxX: 54.5, minZ: -101.5, maxZ: -85.5, roofY: 15.0 },
    // 中庭與操場司令台雨遮、南側泳池／特教大樓／校長宿舍
    { minX: -2.8, maxX: 14.8, minZ: -25.0, maxZ: -19.4, roofY: 4.8 },
    { minX: 7.5, maxX: 17.5, minZ: -50.0, maxZ: -43.0, roofY: 5.0 },
    { minX: -46.5, maxX: 8.5, minZ: 63.5, maxZ: 86.5, roofY: 9.0 },
    { minX: 10.5, maxX: 21.5, minZ: 73.5, maxZ: 84.5, roofY: 8.5 },
    { minX: 22.5, maxX: 39.0, minZ: 63.5, maxZ: 83.5, roofY: 13.5 }
  ];

  function isUnderRoof(x, y, z) {
    for (let i = 0; i < ROOFED_ZONES.length; i++) {
      const b = ROOFED_ZONES[i];
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && y <= b.roofY) {
        return true;
      }
    }
    return false;
  }

  // === 雨絲粒子系統（跟隨玩家周圍，隨風微微斜落）===
  const rainCount = 1300;
  const rainPositions = new Float32Array(rainCount * 6); // 每條雨絲兩個頂點
  const rainOffsets = [];
  for (let i = 0; i < rainCount; i++) {
    rainOffsets.push({
      x: (Math.random() - 0.5) * 72,
      y: Math.random() * 34,
      z: (Math.random() - 0.5) * 72,
      speed: 22 + Math.random() * 10
    });
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#cbd5e1',
    transparent: true,
    opacity: 0.58
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  // === 地面雨滴水窪漣漪 ===
  const rippleCount = 28;
  const ripples = [];
  const rippleGeo = new THREE.RingGeometry(0.18, 0.25, 16);
  const rippleBaseMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < rippleCount; i++) {
    const m = new THREE.Mesh(rippleGeo, rippleBaseMat.clone());
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.09;
    m.visible = false;
    scene.add(m);
    ripples.push({
      mesh: m,
      age: Math.random(),
      ox: (Math.random() - 0.5) * 32,
      oz: (Math.random() - 0.5) * 32
    });
  }

  // === WMO 代碼轉換為四種澎湖視覺天氣 ===
  function classifyWeather(wmo, cloudCover, precip) {
    if (precip > 0.05 || (wmo >= 51 && wmo <= 99)) return 'rainy';
    if (wmo === 0 && cloudCover < 25) return 'sunny';
    if (wmo === 1 || wmo === 2 || cloudCover <= 70) return 'partly_cloudy';
    return 'overcast';
  }

  // === 取得台灣當前時間段 ===
  function getTaiwanTimeOfDay() {
    try {
      const twStr = new Date().toLocaleString('en-US', {
        timeZone: 'Asia/Taipei',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
      const [hStr, mStr] = twStr.split(':');
      const hour = Number(hStr) + Number(mStr) / 60;
      if (hour >= 17.0 && hour < 18.8) return 'sunset';
      if (hour >= 18.8 || hour < 5.6) return 'night';
      return 'day';
    } catch {
      return 'day';
    }
  }

  // === 串接 Open-Meteo 澎湖馬公即時氣象 ===
  async function fetchLiveWeather(onUpdate) {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${SCHOOL_COORDS.lat}&longitude=${SCHOOL_COORDS.lon}` +
      `&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,precipitation&timezone=Asia%2FTaipei`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const cur = data.current;
      if (cur) {
        state.temperature = Math.round(cur.temperature_2m);
        state.windSpeed = Math.round(cur.wind_speed_10m);
        state.cloudCover = Math.round(cur.cloud_cover);
        state.wmoCode = cur.weather_code;
        state.liveMode = classifyWeather(cur.weather_code, cur.cloud_cover, cur.precipitation || 0);
        state.liveReady = true;
        recomputeEffective();
        if (onUpdate) onUpdate(getSummary());
      }
    } catch (err) {
      console.warn('無法取得澎湖即時天氣，使用預設藍天白雲：', err);
      state.liveReady = false;
      recomputeEffective();
      if (onUpdate) onUpdate(getSummary());
    }
  }

  function recomputeEffective() {
    state.mode = state.manualMode === 'auto' ? state.liveMode : state.manualMode;
    state.source = state.manualMode === 'auto' ? 'live' : 'manual';
    state.effectiveTime = state.timeSetting === 'auto' ? getTaiwanTimeOfDay() : state.timeSetting;
  }

  function setManualWeather(mode) {
    state.manualMode = mode; // 'auto' | 'sunny' | 'partly_cloudy' | 'overcast' | 'rainy'
    recomputeEffective();
  }

  function cycleWeather() {
    const order = ['auto', 'sunny', 'partly_cloudy', 'overcast', 'rainy'];
    const idx = (order.indexOf(state.manualMode) + 1) % order.length;
    setManualWeather(order[idx]);
    return getSummary();
  }

  function setTimeSetting(t) {
    state.timeSetting = t; // 'auto' | 'day' | 'sunset' | 'night'
    recomputeEffective();
  }

  function cycleTime() {
    const order = ['auto', 'day', 'sunset', 'night'];
    const idx = (order.indexOf(state.timeSetting) + 1) % order.length;
    setTimeSetting(order[idx]);
    return getSummary();
  }

  function getSummary() {
    const wInfo = WEATHER_LABELS[state.mode] || WEATHER_LABELS.partly_cloudy;
    const tInfo = TIME_LABELS[state.effectiveTime] || TIME_LABELS.day;
    const settingLabel = state.manualMode === 'auto'
      ? (state.liveReady ? `馬公即時 ${state.temperature}°C` : `澎湖預估 ${state.temperature}°C`)
      : '手動預覽';
    return {
      ...state,
      weatherName: wInfo.name,
      weatherIcon: wInfo.icon,
      timeName: tInfo.name,
      timeIcon: tInfo.icon,
      timeSettingName: TIME_LABELS[state.timeSetting].name,
      badgeText: `${wInfo.icon} ${settingLabel}・${wInfo.name}・風速 ${state.windSpeed} km/h`
    };
  }

  // === 每幀平滑更新天空、光線、雲朵與降雨 ===
  const targetTop = new THREE.Color();
  const targetHorizon = new THREE.Color();
  const targetFog = new THREE.Color();
  const targetSunColor = new THREE.Color();
  const targetCloudColor = new THREE.Color();

  let liteMode = false;
  function setLiteMode(enabled) {
    liteMode = Boolean(enabled);
    sunLight.castShadow = !liteMode;
    rainGeo.setDrawRange(0, (liteMode ? 550 : rainCount) * 2);
  }

  function update(dt, elapsed, playerPos) {
    if (state.timeSetting === 'auto' && Math.floor(elapsed) % 30 === 0) {
      state.effectiveTime = getTaiwanTimeOfDay();
    }

    const isRain = state.mode === 'rainy';
    const isOvercast = state.mode === 'overcast';
    const isSunny = state.mode === 'sunny';
    const tod = state.effectiveTime;

    // 1. 目標色彩與光照參數
    let targetNight = 0;
    let sunIntensity = 1.45;
    let hemiIntensity = 0.85;
    let fogDensity = 0.0018;

    if (tod === 'night') {
      targetNight = 1;
      targetTop.set('#071327');
      targetHorizon.set('#142947');
      targetFog.set('#11223b');
      targetSunColor.set('#93c5fd');
      targetCloudColor.set('#263854');
      sunIntensity = 0.34;
      hemiIntensity = 0.38;
      fogDensity = isRain ? 0.0045 : 0.0028;
      sunLight.position.set(-80, 95, -90);
      sunOrb.visible = false;
      moonOrb.visible = !isRain && !isOvercast;
    } else if (tod === 'sunset') {
      targetNight = 0.38;
      targetTop.set(isRain ? '#334155' : '#2e3c78');
      targetHorizon.set(isRain ? '#64748b' : '#f97316');
      targetFog.set(isRain ? '#64748b' : '#fb923c');
      targetSunColor.set('#fdba74');
      targetCloudColor.set(isRain ? '#64748b' : '#fed7aa');
      sunIntensity = isRain ? 0.6 : 1.3;
      hemiIntensity = 0.65;
      fogDensity = isRain ? 0.0045 : 0.0024;
      // 太陽西沉在澎湖西側海面上（-X 觀音亭方向！）
      sunLight.position.set(-140, 26, 15);
      sunOrb.position.set(-340, 52, 20);
      sunOrb.material.color.set('#fb923c');
      sunOrb.visible = !isRain && !isOvercast;
      moonOrb.visible = false;
    } else {
      // 白天：依四種天氣明顯區隔！
      targetNight = 0;
      sunLight.position.set(70, 125, 45);
      sunOrb.position.set(170, 260, 100);
      sunOrb.material.color.set('#fff7d6');
      moonOrb.visible = false;

      if (isSunny) {
        targetTop.set('#0b6cd4');
        targetHorizon.set('#8fd3ff');
        targetFog.set('#a8dcff');
        targetSunColor.set('#fff9e6');
        targetCloudColor.set('#ffffff');
        sunIntensity = 1.85;
        hemiIntensity = 0.95;
        fogDensity = 0.0012;
        sunOrb.visible = true;
      } else if (state.mode === 'partly_cloudy') {
        targetTop.set('#2284de');
        targetHorizon.set('#bfe6ff');
        targetFog.set('#b8e1fb');
        targetSunColor.set('#fff6dc');
        targetCloudColor.set('#ffffff');
        sunIntensity = 1.45;
        hemiIntensity = 0.9;
        fogDensity = 0.0018;
        sunOrb.visible = true;
      } else if (isOvercast) {
        targetTop.set('#738699');
        targetHorizon.set('#b8c4cf');
        targetFog.set('#aebbc7');
        targetSunColor.set('#dde5ed');
        targetCloudColor.set('#c4cdd6');
        sunIntensity = 0.72;
        hemiIntensity = 0.85;
        fogDensity = 0.0032;
        sunOrb.visible = false;
      } else {
        // 下雨天
        targetTop.set('#475569');
        targetHorizon.set('#8594a6');
        targetFog.set('#7b8b9e');
        targetSunColor.set('#cbd5e1');
        targetCloudColor.set('#7c8b9c');
        sunIntensity = 0.52;
        hemiIntensity = 0.72;
        fogDensity = 0.0046;
        sunOrb.visible = false;
      }
    }

    const lerpRate = Math.min(1, dt * 2.2);
    state.nightFactor += (targetNight - state.nightFactor) * lerpRate;
    skyMat.uniforms.topColor.value.lerp(targetTop, lerpRate);
    skyMat.uniforms.horizonColor.value.lerp(targetHorizon, lerpRate);
    skyMat.uniforms.bottomColor.value.lerp(targetFog, lerpRate);
    fog.color.lerp(targetFog, lerpRate);
    fog.density += (fogDensity - fog.density) * lerpRate;
    scene.background.lerp(targetFog, lerpRate);
    sunLight.color.lerp(targetSunColor, lerpRate);
    sunLight.intensity += (sunIntensity - sunLight.intensity) * lerpRate;
    const effHemi = hemiIntensity + (liteMode ? 0.2 : 0);
    hemiLight.intensity += (effHemi - hemiLight.intensity) * lerpRate;
    cloudMat.color.lerp(targetCloudColor, lerpRate);
    starMat.opacity = Math.max(0, (state.nightFactor - 0.55) * 2.1) * (isRain || isOvercast ? 0.2 : 1);

    // 2. 雲朵飄動與覆蓋量（艷陽高照稀疏、藍天白雲適中、陰天／雨天厚重；流暢模式減少雲量節省算力）
    let activeClouds = isSunny ? 9 : (state.mode === 'partly_cloudy' ? 24 : 34);
    if (liteMode) activeClouds = Math.min(activeClouds, isSunny ? 6 : 12);
    const windDrift = Math.max(1.8, (state.windSpeed || 14) * 0.28);
    for (const c of clouds) {
      c.group.visible = c.index < activeClouds;
      if (!c.group.visible) continue;
      c.group.position.x -= dt * windDrift * c.speedMult;
      if (c.group.position.x < -230) c.group.position.x = 230;
      const targetScale = c.baseScale * (isOvercast || isRain ? 1.45 : (isSunny ? 0.75 : 1.05));
      c.group.scale.x += (targetScale - c.group.scale.x) * lerpRate;
      c.group.scale.y = c.group.scale.x;
      c.group.scale.z = c.group.scale.x;
    }

    // 3. 下雨天雨絲＋地面水窪漣漪（流暢模式減半粒子數以維持順暢幀率）
    rainLines.visible = isRain;
    if (isRain && playerPos) {
      const activeRain = liteMode ? 550 : rainCount;
      const activeRipples = liteMode ? 10 : rippleCount;
      const slantX = -Math.min(0.6, (state.windSpeed || 16) * 0.015);
      const posArr = rainGeo.attributes.position.array;
      for (let i = 0; i < activeRain; i++) {
        const ro = rainOffsets[i];
        ro.y -= ro.speed * dt;
        ro.x += slantX * ro.speed * dt * 0.4;
        if (ro.y < 0) {
          ro.y = 28 + Math.random() * 8;
          ro.x = (Math.random() - 0.5) * 72;
          ro.z = (Math.random() - 0.5) * 72;
        }
        const rx = playerPos.x + ro.x;
        const ry = ro.y;
        const rz = playerPos.z + ro.z;
        const rx2 = rx + slantX;
        const ry2 = ry - 0.95;
        const base = i * 6;
        // 凡位於室內教室、有頂走廊、樓梯間或屋頂下方之雨絲一律隱藏，窗外與戶外則維持正常落雨！
        if (isUnderRoof(rx, ry, rz) || isUnderRoof(rx2, ry2, rz)) {
          posArr[base] = 0;
          posArr[base + 1] = -999;
          posArr[base + 2] = 0;
          posArr[base + 3] = 0;
          posArr[base + 4] = -999;
          posArr[base + 5] = 0;
        } else {
          posArr[base] = rx;
          posArr[base + 1] = ry;
          posArr[base + 2] = rz;
          posArr[base + 3] = rx2;
          posArr[base + 4] = ry2;
          posArr[base + 5] = rz;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;

      // 地面水窪漣漪動畫（僅於戶外無遮蔽地面顯示，室內絕不出現水窪！）
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        if (i >= activeRipples) {
          rp.mesh.visible = false;
          continue;
        }
        rp.age += dt * 1.35;
        if (rp.age >= 1) {
          rp.age = 0;
          rp.ox = (Math.random() - 0.5) * 30;
          rp.oz = (Math.random() - 0.5) * 30;
          rp.mesh.position.set(playerPos.x + rp.ox, 0.09, playerPos.z + rp.oz);
        }
        const under = isUnderRoof(rp.mesh.position.x, 0.2, rp.mesh.position.z);
        rp.mesh.visible = !under;
        if (!under) {
          const s = 0.4 + rp.age * 2.8;
          rp.mesh.scale.set(s, s, 1);
          rp.mesh.material.opacity = (1 - rp.age) * 0.5;
        }
      }
    } else {
      for (const rp of ripples) rp.mesh.visible = false;
    }

    // 天空球跟隨玩家避免穿幫
    if (playerPos) {
      skyDome.position.set(playerPos.x, 0, playerPos.z);
    }
  }

  return {
    state,
    fetchLiveWeather,
    setManualWeather,
    cycleWeather,
    setTimeSetting,
    cycleTime,
    getSummary,
    isUnderRoof,
    setLiteMode,
    update
  };
}
