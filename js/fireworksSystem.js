import * as THREE from 'three';

// 澎湖西瀛虹橋「夜晚限定造型煙火秀」
// 輪流施放三大造型煙火：沒牙（夜煞）、史瑞克、侏羅紀世界，搭配左右兩側經典七彩菊花煙火！

function createSparkSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.26, 'rgba(255, 255, 255, 0.92)');
  g.addColorStop(0.58, 'rgba(255, 240, 190, 0.36)');
  g.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 1. 沒牙（Toothless 微笑夜煞＋招牌雙耳鰭與展開龍翼輪廓）
function drawToothlessPattern(ctx, S) {
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 背後展開的雙翼輪廓（霓虹紫藍火花線條）
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 6.5;
  // 左翼
  ctx.beginPath();
  ctx.moveTo(S * 0.34, S * 0.56);
  ctx.quadraticCurveTo(S * 0.14, S * 0.42, S * 0.09, S * 0.68);
  ctx.quadraticCurveTo(S * 0.12, S * 0.84, S * 0.28, S * 0.86);
  ctx.quadraticCurveTo(S * 0.31, S * 0.72, S * 0.35, S * 0.76);
  ctx.stroke();
  // 右翼
  ctx.beginPath();
  ctx.moveTo(S * 0.66, S * 0.56);
  ctx.quadraticCurveTo(S * 0.86, S * 0.42, S * 0.91, S * 0.68);
  ctx.quadraticCurveTo(S * 0.88, S * 0.84, S * 0.72, S * 0.86);
  ctx.quadraticCurveTo(S * 0.69, S * 0.72, S * 0.65, S * 0.76);
  ctx.stroke();

  // 身體與脖頸輪廓（冰藍電光描邊）
  ctx.strokeStyle = '#60a5fa';
  ctx.shadowColor = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(S * 0.39, S * 0.52);
  ctx.quadraticCurveTo(S * 0.34, S * 0.70, S * 0.35, S * 0.87);
  ctx.lineTo(S * 0.65, S * 0.87);
  ctx.quadraticCurveTo(S * 0.66, S * 0.70, S * 0.61, S * 0.52);
  ctx.stroke();

  // 歪頭可愛圓臉（略微往右歪頭，神還原參考圖！）
  ctx.save();
  ctx.translate(S * 0.50, S * 0.39);
  ctx.rotate(0.16);

  // 招牌長耳鰭（左高、右斜揚）＋ 兩對側小耳棘
  ctx.strokeStyle = '#a78bfa';
  ctx.fillStyle = 'rgba(139, 92, 246, 0.28)';
  ctx.lineWidth = 7;
  // 左大耳鰭
  ctx.beginPath();
  ctx.moveTo(-S * 0.13, -S * 0.10);
  ctx.quadraticCurveTo(-S * 0.22, -S * 0.32, -S * 0.08, -S * 0.31);
  ctx.quadraticCurveTo(-S * 0.02, -S * 0.24, -S * 0.04, -S * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 右大耳鰭
  ctx.beginPath();
  ctx.moveTo(S * 0.12, -S * 0.11);
  ctx.quadraticCurveTo(S * 0.28, -S * 0.25, S * 0.30, -S * 0.13);
  ctx.quadraticCurveTo(S * 0.26, -S * 0.04, S * 0.15, -S * 0.03);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 小耳鰭突起
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-S * 0.17, -S * 0.02);
  ctx.lineTo(-S * 0.25, -S * 0.08);
  ctx.moveTo(S * 0.18, 0);
  ctx.lineTo(S * 0.25, S * 0.04);
  ctx.stroke();

  // 頭部輪廓（寬扁可愛夜煞臉）
  ctx.strokeStyle = '#93c5fd';
  ctx.fillStyle = 'rgba(99, 102, 241, 0.22)';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, S * 0.19, S * 0.145, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 招牌大翡翠綠雙眼＋白高光
  ctx.shadowColor = '#4ade80';
  ctx.shadowBlur = 14;
  for (const ex of [-S * 0.082, S * 0.082]) {
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(ex, -S * 0.02, S * 0.052, S * 0.048, ex < 0 ? -0.15 : 0.15, 0, Math.PI * 2);
    ctx.fill();
    // 瞳孔
    ctx.fillStyle = '#052e16';
    ctx.beginPath();
    ctx.ellipse(ex, -S * 0.018, S * 0.022, S * 0.034, 0, 0, Math.PI * 2);
    ctx.fill();
    // 眼眸亮晶晶白點
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - S * 0.015, -S * 0.033, S * 0.013, 0, Math.PI * 2);
    ctx.fill();
  }

  // 沒牙招牌大咧嘴粉紅甜笑
  ctx.shadowColor = '#fb7185';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#fda4af';
  ctx.fillStyle = 'rgba(251, 113, 133, 0.82)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-S * 0.125, S * 0.038);
  ctx.quadraticCurveTo(0, S * 0.14, S * 0.125, S * 0.038);
  ctx.quadraticCurveTo(0, S * 0.075, -S * 0.125, S * 0.038);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 小鼻孔亮點
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(-S * 0.022, S * 0.025, 3, 0, Math.PI * 2);
  ctx.arc(S * 0.022, S * 0.025, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

// 2. 史瑞克（Shrek 微笑綠臉＋招牌左右喇叭雙耳！）
function drawShrekPattern(ctx, S) {
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 招牌左右喇叭耳（辨識度最高！）
  ctx.shadowColor = '#a3e635';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#bef264';
  ctx.fillStyle = 'rgba(132, 204, 22, 0.35)';
  ctx.lineWidth = 7;

  // 左耳柄＋喇叭口
  ctx.beginPath();
  ctx.moveTo(S * 0.25, S * 0.38);
  ctx.lineTo(S * 0.13, S * 0.25);
  ctx.quadraticCurveTo(S * 0.08, S * 0.19, S * 0.15, S * 0.15);
  ctx.quadraticCurveTo(S * 0.21, S * 0.17, S * 0.20, S * 0.24);
  ctx.lineTo(S * 0.29, S * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 左耳洞微光
  ctx.strokeStyle = '#65a30d';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(S * 0.15, S * 0.205, S * 0.026, S * 0.032, -0.4, 0, Math.PI * 2);
  ctx.stroke();

  // 右耳柄＋喇叭口
  ctx.strokeStyle = '#bef264';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(S * 0.75, S * 0.38);
  ctx.lineTo(S * 0.87, S * 0.25);
  ctx.quadraticCurveTo(S * 0.92, S * 0.19, S * 0.85, S * 0.15);
  ctx.quadraticCurveTo(S * 0.79, S * 0.17, S * 0.80, S * 0.24);
  ctx.lineTo(S * 0.71, S * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#65a30d';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(S * 0.85, S * 0.205, S * 0.026, S * 0.032, 0.4, 0, Math.PI * 2);
  ctx.stroke();

  // 圓潤光頭＋寬厚下巴輪廓（亮螢光草綠）
  ctx.strokeStyle = '#a3e635';
  ctx.fillStyle = 'rgba(132, 204, 22, 0.26)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(S * 0.24, S * 0.56);
  ctx.bezierCurveTo(S * 0.22, S * 0.24, S * 0.36, S * 0.11, S * 0.50, S * 0.11);
  ctx.bezierCurveTo(S * 0.64, S * 0.11, S * 0.78, S * 0.24, S * 0.76, S * 0.56);
  ctx.bezierCurveTo(S * 0.79, S * 0.76, S * 0.66, S * 0.88, S * 0.50, S * 0.88);
  ctx.bezierCurveTo(S * 0.34, S * 0.88, S * 0.21, S * 0.76, S * 0.24, S * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 招牌微挑粗眉毛（暖琥珀棕金）
  ctx.shadowColor = '#f59e0b';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(S * 0.32, S * 0.37);
  ctx.quadraticCurveTo(S * 0.39, S * 0.31, S * 0.46, S * 0.36);
  ctx.moveTo(S * 0.54, S * 0.36);
  ctx.quadraticCurveTo(S * 0.61, S * 0.31, S * 0.68, S * 0.37);
  ctx.stroke();

  // 炯炯有神雙眼（白眼白＋暖棕虹膜＋亮點）
  ctx.shadowColor = '#fef08a';
  ctx.shadowBlur = 10;
  for (const ex of [S * 0.39, S * 0.61]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, S * 0.445, S * 0.056, S * 0.036, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(ex, S * 0.445, S * 0.025, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3, S * 0.436, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 圓大鼻子輪廓
  ctx.shadowColor = '#bef264';
  ctx.strokeStyle = '#d9f99d';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(S * 0.42, S * 0.57);
  ctx.quadraticCurveTo(S * 0.50, S * 0.63, S * 0.58, S * 0.57);
  ctx.quadraticCurveTo(S * 0.60, S * 0.51, S * 0.50, S * 0.50);
  ctx.quadraticCurveTo(S * 0.40, S * 0.51, S * 0.42, S * 0.57);
  ctx.stroke();

  // 經典自信大微笑
  ctx.shadowColor = '#fef08a';
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(S * 0.32, S * 0.67);
  ctx.quadraticCurveTo(S * 0.50, S * 0.79, S * 0.68, S * 0.67);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#bef264';
  ctx.beginPath();
  ctx.moveTo(S * 0.37, S * 0.73);
  ctx.quadraticCurveTo(S * 0.50, S * 0.79, S * 0.63, S * 0.73);
  ctx.stroke();

  ctx.restore();
}

// 3. 侏羅紀世界（Jurassic World 暴龍骨架圓徽＋金色霓虹字樣！）
function drawJurassicPattern(ctx, S) {
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 外圈經典圓環（耀眼金黃＋冰藍雙光圈）
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.arc(S * 0.50, S * 0.50, S * 0.38, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(S * 0.50, S * 0.50, S * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  // 暴龍咆哮骨架剪影（面向右側咆哮，金白火星高亮！）
  ctx.shadowColor = '#f97316';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4.5;

  // 暴龍頭骨與張開巨口＋背脊
  ctx.beginPath();
  ctx.moveTo(S * 0.24, S * 0.52);
  // 頸椎背棘向上彎曲
  ctx.quadraticCurveTo(S * 0.34, S * 0.35, S * 0.48, S * 0.23);
  // 頭頂至吻部
  ctx.quadraticCurveTo(S * 0.58, S * 0.19, S * 0.67, S * 0.26);
  ctx.lineTo(S * 0.75, S * 0.33); // 上顎尖端
  ctx.lineTo(S * 0.68, S * 0.38); // 上顎牙線回縮
  ctx.lineTo(S * 0.58, S * 0.36); // 口腔深處
  // 下顎張開咆哮
  ctx.lineTo(S * 0.66, S * 0.44);
  ctx.lineTo(S * 0.62, S * 0.48);
  ctx.lineTo(S * 0.49, S * 0.43);
  // 頸部下緣與胸骨
  ctx.quadraticCurveTo(S * 0.44, S * 0.48, S * 0.43, S * 0.53);
  ctx.lineTo(S * 0.24, S * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 頭骨眼窩與鼻孔鏤空（呈現經典化石骨架感！）
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.ellipse(S * 0.57, S * 0.27, S * 0.026, S * 0.036, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(S * 0.64, S * 0.30, S * 0.022, S * 0.016, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // 尖銳牙齒＋背脊棘刺＋前爪細節
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const tx = S * (0.60 + i * 0.028);
    const ty = S * (0.36 + i * 0.004);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - 2, ty + 7);
    ctx.stroke();
  }
  // 頸背棘刺
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 6; i++) {
    const bx = S * (0.28 + i * 0.035);
    const by = S * (0.46 - i * 0.042);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 5, by - 8);
    ctx.stroke();
  }
  // 小前爪
  ctx.beginPath();
  ctx.moveTo(S * 0.46, S * 0.47);
  ctx.lineTo(S * 0.53, S * 0.50);
  ctx.lineTo(S * 0.56, S * 0.47);
  ctx.stroke();

  // 中央橫幅「JURASSIC WORLD」霓虹字帶
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 12;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.fillRect(S * 0.05, S * 0.54, S * 0.90, S * 0.17);
  ctx.strokeRect(S * 0.05, S * 0.54, S * 0.90, S * 0.17);

  ctx.font = '900 24px "Impact", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 10;
  ctx.fillText('JURASSIC WORLD', S * 0.50, S * 0.628);

  // 下方小島樹林剪影點綴
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(S * 0.34, S * 0.78);
  ctx.lineTo(S * 0.42, S * 0.74);
  ctx.lineTo(S * 0.50, S * 0.78);
  ctx.lineTo(S * 0.58, S * 0.74);
  ctx.lineTo(S * 0.66, S * 0.78);
  ctx.stroke();

  ctx.restore();
}

function buildPatternData(drawFn, name, accentHex, targetParticles = 420) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  drawFn(ctx, S);

  // 從繪製好的造型圖取樣高亮度像素點，化為 3D 火花粒子目標位置與顏色！
  const img = ctx.getImageData(0, 0, S, S).data;
  const candidates = [];
  const step = 3;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      const idx = (y * S + x) * 4;
      const a = img[idx + 3];
      if (a < 95) continue;
      const r = img[idx];
      const g = img[idx + 1];
      const b = img[idx + 2];
      const lum = r * 0.3 + g * 0.59 + b * 0.11;
      if (lum < 55) continue;
      candidates.push({
        nx: (x / S - 0.5) * 2,   // -1 .. +1
        ny: (0.5 - y / S) * 2,   // -1 .. +1（上方為正）
        r: Math.min(1, (r / 255) * 1.15),
        g: Math.min(1, (g / 255) * 1.15),
        b: Math.min(1, (b / 255) * 1.15)
      });
    }
  }

  // 洗牌後均勻取出指定數量火花點
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }
  const points = candidates.slice(0, targetParticles);

  const glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return { name, accentHex, points, glowTex };
}

export function createFireworksSystem(scene, onBurstSound = null) {
  // 座標正對西瀛虹橋上方海面，並面向校園中心（莊敬樓 5F／中庭／操場看出去皆正面不鏡像！）
  const fwGroup = new THREE.Group();
  const bridgeX = -185;
  const bridgeZ = 148;
  fwGroup.position.set(bridgeX, 0, bridgeZ);
  // 讓局部 +Z 朝向校園中心 (0, -26)，局部 +X 朝觀賞者右手邊！
  fwGroup.rotation.y = Math.atan2(0 - bridgeX, -26 - bridgeZ);
  fwGroup.visible = false;
  scene.add(fwGroup);

  const sparkTex = createSparkSpriteTexture();

  // 三大主角造型煙火資料（沒牙 → 史瑞克 → 侏羅紀世界 輪流施放！）
  const MAX_SHAPED_PTS = 420;
  const patterns = [
    buildPatternData(drawToothlessPattern, '沒牙', '#a855f7', MAX_SHAPED_PTS),
    buildPatternData(drawShrekPattern, '史瑞克', '#a3e635', MAX_SHAPED_PTS),
    buildPatternData(drawJurassicPattern, '侏羅紀世界', '#facc15', MAX_SHAPED_PTS)
  ];

  // === 主角造型煙火單元（正中央西瀛虹橋正上方施放）===
  const shapedPos = new Float32Array(MAX_SHAPED_PTS * 3);
  const shapedCol = new Float32Array(MAX_SHAPED_PTS * 3);
  const shapedGeo = new THREE.BufferGeometry();
  shapedGeo.setAttribute('position', new THREE.BufferAttribute(shapedPos, 3));
  shapedGeo.setAttribute('color', new THREE.BufferAttribute(shapedCol, 3));
  const shapedMat = new THREE.PointsMaterial({
    size: 5.4,
    map: sparkTex,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  });
  const shapedPoints = new THREE.Points(shapedGeo, shapedMat);
  shapedPoints.frustumCulled = false;
  fwGroup.add(shapedPoints);

  // 造型輝光輔助層（爆開瞬間浮現柔和煙火光影，確保 250m 遠從 5F 看出去也能一眼認出沒牙／史瑞克／侏羅紀世界！）
  const haloMat = new THREE.MeshBasicMaterial({
    map: patterns[0].glowTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false
  });
  const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(78, 78), haloMat);
  haloPlane.position.set(0, 96, -0.5);
  fwGroup.add(haloPlane);

  // 升空火球尾焰
  const shellMat = new THREE.SpriteMaterial({
    map: sparkTex,
    color: '#fef08a',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false
  });
  const shellSprite = new THREE.Sprite(shellMat);
  shellSprite.scale.set(9, 16, 1);
  fwGroup.add(shellSprite);

  // === 左右兩側經典七彩澎湖花火節菊花煙火（烘托主秀氣氛）===
  const SIDE_PTS = 110;
  const sidePalettes = [
    ['#f43f5e', '#fda4af', '#fef08a'],
    ['#38bdf8', '#818cf8', '#e0f2fe'],
    ['#facc15', '#fb923c', '#ffffff'],
    ['#34d399', '#2dd4bf', '#fef08a'],
    ['#e879f9', '#c084fc', '#f5d0fe']
  ];

  function createSideBurst(sideX, initialDelay) {
    const pos = new Float32Array(SIDE_PTS * 3);
    const col = new Float32Array(SIDE_PTS * 3);
    const dirs = [];
    for (let i = 0; i < SIDE_PTS; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 0.65 + Math.random() * 0.45;
      dirs.push({
        dx: Math.sin(phi) * Math.cos(theta) * r,
        dy: Math.cos(phi) * r,
        dz: Math.sin(phi) * Math.sin(theta) * r * 0.45
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 4.5,
      map: sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    fwGroup.add(pts);

    const trail = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sparkTex,
        color: '#fde047',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      })
    );
    trail.scale.set(6, 12, 1);
    fwGroup.add(trail);

    return {
      sideX,
      timer: -initialDelay,
      phase: 'wait', // 'wait' | 'launch' | 'burst'
      cx: sideX,
      cy: 84,
      cz: 0,
      radius: 24,
      paletteIdx: Math.floor(Math.random() * sidePalettes.length),
      pos, col, dirs, geo, mat, pts, trail
    };
  }

  const sideBursts = [
    createSideBurst(-68, 1.4),
    createSideBurst(68, 3.6)
  ];

  // 主角煙火輪播狀態機
  const mainState = {
    patternIdx: 0,
    autoRotate: true,
    phase: 'launch', // 'launch' | 'burst' | 'cooldown'
    timer: 0,
    cx: 0,
    cy: 98,
    scale: 39,
    zJitter: new Float32Array(MAX_SHAPED_PTS),
    driftX: new Float32Array(MAX_SHAPED_PTS),
    driftY: new Float32Array(MAX_SHAPED_PTS)
  };
  for (let i = 0; i < MAX_SHAPED_PTS; i++) {
    mainState.zJitter[i] = (Math.random() - 0.5) * 6;
    mainState.driftX[i] = (Math.random() - 0.5) * 3.5;
    mainState.driftY[i] = 1.0 + Math.random() * 0.7;
  }

  function applyPatternColors(pat) {
    const pts = pat.points;
    for (let i = 0; i < MAX_SHAPED_PTS; i++) {
      const p = pts[i % pts.length];
      shapedCol[i * 3] = p.r;
      shapedCol[i * 3 + 1] = p.g;
      shapedCol[i * 3 + 2] = p.b;
    }
    shapedGeo.attributes.color.needsUpdate = true;
    haloMat.map = pat.glowTex;
    haloMat.needsUpdate = true;
    shellMat.color.set(pat.accentHex);
  }
  applyPatternColors(patterns[0]);

  function resetShow() {
    mainState.phase = 'launch';
    mainState.timer = 0;
    shapedMat.opacity = 0;
    haloMat.opacity = 0;
    shellMat.opacity = 0;
    for (const sb of sideBursts) {
      sb.phase = 'wait';
      sb.timer = -1.2;
      sb.mat.opacity = 0;
      sb.trail.material.opacity = 0;
    }
  }

  let wasActive = false;
  const _tmpCol = new THREE.Color();

  function update(dt, elapsed, nightFactor, isLite = false) {
    const manualShowing = !mainState.autoRotate && mainState.phase !== 'cooldown';
    const active = nightFactor > 0.52 || manualShowing;
    fwGroup.visible = active;
    if (!active) {
      if (wasActive) {
        resetShow();
        wasActive = false;
      }
      return;
    }
    if (!wasActive) {
      wasActive = true;
      mainState.phase = 'launch';
      mainState.timer = 0;
      applyPatternColors(patterns[mainState.patternIdx]);
    }

    const activeCount = isLite ? 250 : MAX_SHAPED_PTS;
    shapedGeo.setDrawRange(0, activeCount);

    // === 1. 主角造型煙火狀態機（沒牙 → 史瑞克 → 侏羅紀世界 輪流施放！）===
    mainState.timer += dt;
    const pat = patterns[mainState.patternIdx];

    if (mainState.phase === 'launch') {
      const dur = 0.85;
      const t = Math.min(1, mainState.timer / dur);
      const ease = 1 - Math.pow(1 - t, 2.2);
      const y = 20 + (mainState.cy - 20) * ease;
      shellSprite.position.set(mainState.cx, y, 0);
      shellMat.opacity = 0.95 * (1 - t * 0.25);
      shapedMat.opacity = 0;
      haloMat.opacity = 0;

      if (t >= 1) {
        mainState.phase = 'burst';
        mainState.timer = 0;
        shellMat.opacity = 0;
        haloPlane.position.set(mainState.cx, mainState.cy, -0.5);
        if (onBurstSound) onBurstSound(true);
      }
    } else if (mainState.phase === 'burst') {
      const dur = 4.9;
      const t = Math.min(1, mainState.timer / dur);

      // 0..0.14 瞬間炸開成形 → 0.14..0.68 耀眼閃爍定格展示造型 → 0.68..1.0 重力飄落消散
      const expandT = Math.min(1, t / 0.14);
      const expandEase = 1 - Math.pow(1 - expandT, 3);
      const fallSec = Math.max(0, t - 0.58) / 0.42;
      const gravityDrop = fallSec * fallSec * 19;

      const pts = pat.points;
      for (let i = 0; i < activeCount; i++) {
        const p = pts[i % pts.length];
        const twinkle = 0.96 + Math.sin(elapsed * 14 + i * 1.7) * 0.04;
        const bx = mainState.cx + p.nx * mainState.scale * expandEase * twinkle + mainState.driftX[i] * fallSec;
        const by = mainState.cy + p.ny * mainState.scale * expandEase * twinkle - gravityDrop * mainState.driftY[i];
        const bz = mainState.zJitter[i] * expandEase;
        shapedPos[i * 3] = bx;
        shapedPos[i * 3 + 1] = by;
        shapedPos[i * 3 + 2] = bz;
      }
      shapedGeo.attributes.position.needsUpdate = true;

      // 粒子亮度與造型光影透明度平滑控制
      if (t < 0.12) {
        shapedMat.opacity = (t / 0.12) * 0.98;
      } else if (t < 0.68) {
        shapedMat.opacity = 0.92 + Math.sin(elapsed * 12) * 0.06;
      } else {
        shapedMat.opacity = Math.max(0, (1 - (t - 0.68) / 0.32) * 0.95);
      }

      // 造型柔和光影（爆開後清晰浮現，隨重力緩降淡出）
      let haloAlpha = 0;
      if (t >= 0.08 && t < 0.20) {
        haloAlpha = ((t - 0.08) / 0.12) * 0.84;
      } else if (t >= 0.20 && t < 0.64) {
        haloAlpha = 0.82 + Math.sin(elapsed * 7) * 0.05;
      } else if (t >= 0.64) {
        haloAlpha = Math.max(0, (1 - (t - 0.64) / 0.28) * 0.82);
      }
      haloMat.opacity = haloAlpha;
      const haloScale = 0.3 + 0.7 * expandEase;
      haloPlane.scale.set(haloScale, haloScale, 1);
      haloPlane.position.y = mainState.cy - gravityDrop * 0.45;

      if (t >= 1) {
        mainState.phase = 'cooldown';
        mainState.timer = 0;
        shapedMat.opacity = 0;
        haloMat.opacity = 0;
      }
    } else {
      // 間隔 0.75 秒後施放下一個造型（自動輪播模式循環；手動指定模式則持續待命或再放一次）
      if (mainState.autoRotate && mainState.timer >= 0.75) {
        mainState.patternIdx = (mainState.patternIdx + 1) % patterns.length;
        mainState.cx = (Math.random() - 0.5) * 18;
        mainState.cy = 94 + Math.random() * 14;
        applyPatternColors(patterns[mainState.patternIdx]);
        mainState.phase = 'launch';
        mainState.timer = 0;
      }
    }

    // === 2. 左右兩側經典七彩菊花煙火（流暢模式僅保留 1 側以減輕負擔）===
    const sideLimit = isLite ? 1 : sideBursts.length;
    for (let sIdx = 0; sIdx < sideBursts.length; sIdx++) {
      const sb = sideBursts[sIdx];
      if (sIdx >= sideLimit) {
        sb.mat.opacity = 0;
        sb.trail.material.opacity = 0;
        continue;
      }
      sb.timer += dt;
      if (sb.phase === 'wait') {
        sb.mat.opacity = 0;
        sb.trail.material.opacity = 0;
        if (sb.timer >= 0) {
          sb.phase = 'launch';
          sb.timer = 0;
          sb.cx = sb.sideX + (Math.random() - 0.5) * 20;
          sb.cy = 72 + Math.random() * 26;
          sb.cz = (Math.random() - 0.5) * 14;
          sb.radius = 20 + Math.random() * 9;
          sb.paletteIdx = (sb.paletteIdx + 1) % sidePalettes.length;
          const pal = sidePalettes[sb.paletteIdx];
          for (let i = 0; i < SIDE_PTS; i++) {
            _tmpCol.set(pal[i % pal.length]);
            sb.col[i * 3] = _tmpCol.r;
            sb.col[i * 3 + 1] = _tmpCol.g;
            sb.col[i * 3 + 2] = _tmpCol.b;
          }
          sb.geo.attributes.color.needsUpdate = true;
          sb.trail.material.color.set(pal[0]);
        }
      } else if (sb.phase === 'launch') {
        const dur = 0.72;
        const t = Math.min(1, sb.timer / dur);
        const ease = 1 - Math.pow(1 - t, 2);
        sb.trail.position.set(sb.cx, 18 + (sb.cy - 18) * ease, sb.cz);
        sb.trail.material.opacity = 0.85;
        if (t >= 1) {
          sb.phase = 'burst';
          sb.timer = 0;
          sb.trail.material.opacity = 0;
          if (onBurstSound) onBurstSound(false);
        }
      } else if (sb.phase === 'burst') {
        const dur = 2.6;
        const t = Math.min(1, sb.timer / dur);
        const expand = 1 - Math.pow(1 - Math.min(1, t / 0.25), 3);
        const drop = t * t * 14;
        for (let i = 0; i < SIDE_PTS; i++) {
          const d = sb.dirs[i];
          sb.pos[i * 3] = sb.cx + d.dx * sb.radius * expand;
          sb.pos[i * 3 + 1] = sb.cy + d.dy * sb.radius * expand - drop;
          sb.pos[i * 3 + 2] = sb.cz + d.dz * sb.radius * expand;
        }
        sb.geo.attributes.position.needsUpdate = true;
        sb.mat.opacity = t < 0.2 ? (t / 0.2) * 0.92 : Math.max(0, (1 - (t - 0.2) / 0.8) * 0.92);
        if (t >= 1) {
          sb.phase = 'wait';
          sb.timer = -(1.2 + Math.random() * 1.6);
          sb.mat.opacity = 0;
        }
      }
    }
  }

  // 祕密觀景台獲得「煙火控制權」後：可立即手動指定施放沒牙／史瑞克／侏羅紀世界，或切回自動輪播！
  function launchPattern(idx) {
    const safeIdx = ((idx % patterns.length) + patterns.length) % patterns.length;
    mainState.autoRotate = false;
    mainState.patternIdx = safeIdx;
    mainState.cx = (Math.random() - 0.5) * 10;
    mainState.cy = 98 + Math.random() * 8;
    mainState.phase = 'launch';
    mainState.timer = 0;
    applyPatternColors(patterns[safeIdx]);
    fwGroup.visible = true;
    wasActive = true;
    // 同步讓左右側陪襯煙火立刻補一發增強儀式感
    if (sideBursts[0]) {
      sideBursts[0].phase = 'wait';
      sideBursts[0].timer = 0.05;
    }
    return patterns[safeIdx].name;
  }

  function enableAutoRotate() {
    mainState.autoRotate = true;
    if (mainState.phase === 'cooldown') {
      mainState.timer = 0.8;
    }
  }

  return {
    update,
    launchPattern,
    enableAutoRotate,
    getPatternNames: () => patterns.map(p => p.name)
  };
}
