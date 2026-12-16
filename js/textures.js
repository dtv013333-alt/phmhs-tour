import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 1. 澎水薰衣草紫上衣（依使用者上傳實拍圖：淺紫圓領T恤 + 左胸倒三角校徽）
export function createUniformFrontTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');

  // 薰衣草紫布料底色與柔和光影摺紋
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#cbb0e3');
  grad.addColorStop(0.5, '#bfa0da');
  grad.addColorStop(1, '#ae8dcd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // 微微的布紋質感
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  // 圓領羅紋領口
  ctx.beginPath();
  ctx.arc(128, 8, 46, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = '#9c78bd';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 6, 39, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.fillStyle = '#e8c4a2'; // 頸部膚色
  ctx.fill();

  // 左胸倒三角形校徽（畫面右側 = 穿衣者的左胸）
  ctx.save();
  ctx.translate(182, 92);

  // 外框（深藍黑圓角倒三角）
  ctx.beginPath();
  ctx.moveTo(-26, -18);
  ctx.lineTo(26, -18);
  ctx.quadraticCurveTo(28, -14, 24, -4);
  ctx.lineTo(3, 24);
  ctx.quadraticCurveTo(0, 28, -3, 24);
  ctx.lineTo(-24, -4);
  ctx.quadraticCurveTo(-28, -14, -26, -18);
  ctx.closePath();
  ctx.fillStyle = '#1f2937';
  ctx.fill();

  // 內層天空藍底
  ctx.beginPath();
  ctx.moveTo(-21, -14);
  ctx.lineTo(21, -14);
  ctx.lineTo(0, 20);
  ctx.closePath();
  ctx.fillStyle = '#7dd3fc';
  ctx.fill();

  // 白色細邊
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 上方紅字「澎水」意象
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('澎水', 0, -2);

  // 下方金黃舵輪／船錨圖騰
  ctx.beginPath();
  ctx.arc(0, 8, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();

  return toTexture(c, 1, 1);
}

// 2. 屋頂太陽能光電板貼圖
export function createSolarPanelTexture(repeatX = 4, repeatY = 2) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#13274a';
  ctx.fillRect(0, 0, 256, 256);

  // 單晶矽深藍漸層反光
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#1e3a6e');
  g.addColorStop(0.5, '#112447');
  g.addColorStop(1, '#1d3c73');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // 銀灰外框與格線
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 64, 0);
    ctx.lineTo(i * 64, 256);
    ctx.stroke();
  }
  for (let j = 1; j < 8; j++) {
    ctx.beginPath();
    ctx.moveTo(0, j * 32);
    ctx.lineTo(256, j * 32);
    ctx.stroke();
  }
  return toTexture(c, repeatX, repeatY);
}

// 3. 教學大樓立面貼圖（回傳 dayMap 與 nightEmissiveMap）
export function createBuildingFacadeTextures(options = {}) {
  const {
    wallColor = '#eceee9',
    trimColor = '#2b6cb0',
    windowColor = '#2c586e',
    floors = 4,
    cols = 8,
    style = 'classroom' // 'classroom' | 'modern' | 'activity' | 'library' | 'factory'
  } = options;

  const w = 512;
  const h = 512;
  const dayCanvas = makeCanvas(w, h);
  const dctx = dayCanvas.getContext('2d');

  const nightCanvas = makeCanvas(w, h);
  const nctx = nightCanvas.getContext('2d');
  nctx.fillStyle = '#000000';
  nctx.fillRect(0, 0, w, h);

  // 底牆
  dctx.fillStyle = wallColor;
  dctx.fillRect(0, 0, w, h);

  // 淡瓷磚條紋
  dctx.strokeStyle = 'rgba(0,0,0,0.045)';
  dctx.lineWidth = 1;
  for (let x = 0; x < w; x += 16) {
    dctx.beginPath();
    dctx.moveTo(x, 0);
    dctx.lineTo(x, h);
    dctx.stroke();
  }

  const floorH = h / floors;
  const colW = w / cols;

  if (style === 'activity') {
    // 學生活動中心：淡薄荷綠／水藍與米白垂直凹面立面
    for (let c = 0; c < cols; c++) {
      dctx.fillStyle = c % 2 === 0 ? '#c2e3dc' : '#eef2ee';
      dctx.fillRect(c * colW + 4, 22, colW - 8, h - 40);
      dctx.strokeStyle = '#9ac6bc';
      dctx.lineWidth = 3;
      dctx.strokeRect(c * colW + 4, 22, colW - 8, h - 40);
    }
    // 高處氣窗
    for (let c = 0; c < cols; c++) {
      const wx = c * colW + 10;
      const wy = 44;
      const ww = colW - 20;
      const wh = 42;
      dctx.fillStyle = '#2d4d5e';
      dctx.fillRect(wx, wy, ww, wh);
      nctx.fillStyle = '#ffbf5e';
      nctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
    }
    // 屋簷飾帶
    dctx.fillStyle = '#475569';
    dctx.fillRect(0, 0, w, 18);
  } else {
    // 樓層與窗戶繪製
    for (let f = 0; f < floors; f++) {
      const fy = f * floorH;

      // 樓層走廊陰影或橫帶
      if (style === 'classroom') {
        dctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
        dctx.fillRect(0, fy + floorH * 0.12, w, floorH * 0.45);
        // 白色陽台矮牆
        dctx.fillStyle = wallColor;
        dctx.fillRect(0, fy + floorH * 0.57, w, floorH * 0.43);
        dctx.fillStyle = 'rgba(0,0,0,0.12)';
        dctx.fillRect(0, fy + floorH * 0.57, w, 4);
      } else if (style === 'library') {
        // 海洋圖書館粉米色橫向飾帶
        dctx.fillStyle = '#e5c8be';
        dctx.fillRect(0, fy + floorH - 12, w, 12);
      }

      for (let c = 0; c < cols; c++) {
        const cx = c * colW;
        const padX = style === 'modern' ? colW * 0.18 : colW * 0.1;
        const ww = colW - padX * 2;
        const wy = fy + (style === 'modern' ? floorH * 0.2 : floorH * 0.15);
        const wh = style === 'modern' ? floorH * 0.56 : floorH * 0.4;

        // 窗框
        dctx.fillStyle = style === 'modern' ? '#334155' : '#f8fafc';
        dctx.fillRect(cx + padX - 2, wy - 2, ww + 4, wh + 4);

        // 窗玻璃
        dctx.fillStyle = windowColor;
        dctx.fillRect(cx + padX, wy, ww, wh);

        // 玻璃反光斜線
        dctx.fillStyle = 'rgba(255,255,255,0.16)';
        dctx.beginPath();
        dctx.moveTo(cx + padX, wy);
        dctx.lineTo(cx + padX + ww * 0.45, wy);
        dctx.lineTo(cx + padX, wy + wh * 0.65);
        dctx.closePath();
        dctx.fill();

        // 窗格分隔線
        dctx.strokeStyle = style === 'modern' ? '#475569' : '#e2e8f0';
        dctx.lineWidth = 2;
        dctx.beginPath();
        dctx.moveTo(cx + padX + ww / 2, wy);
        dctx.lineTo(cx + padX + ww / 2, wy + wh);
        dctx.stroke();

        // 冷氣室外機（教室風格）
        if (style === 'classroom' && c % 2 === 0 && f < floors - 1) {
          dctx.fillStyle = '#e2e8f0';
          dctx.fillRect(cx + padX, fy + floorH * 0.65, 16, 12);
          dctx.fillStyle = '#475569';
          dctx.beginPath();
          dctx.arc(cx + padX + 6, fy + floorH * 0.65 + 6, 4, 0, Math.PI * 2);
          dctx.fill();
        }

        // 夜晚暖黃燈光（隨機約 65% 窗戶亮燈，有真實生活感）
        const hash = Math.sin((f + 1) * 78.233 + (c + 1) * 12.9898) * 43758.5453;
        const lit = (hash - Math.floor(hash)) > 0.32;
        if (lit) {
          nctx.fillStyle = (hash - Math.floor(hash)) > 0.72 ? '#ffd98a' : '#ffba52';
          nctx.fillRect(cx + padX + 2, wy + 2, ww - 4, wh - 4);
        }
      }
    }

    // 屋頂飾條（自強樓、莊敬樓經典藍邊）
    if (trimColor) {
      dctx.fillStyle = trimColor;
      dctx.fillRect(0, 0, w, 14);
    }
  }

  const dayTex = toTexture(dayCanvas, 1, 1, true);
  const nightTex = toTexture(nightCanvas, 1, 1, true);
  return { dayTex, nightTex };
}

// 4. 中庭大梅花紅磚廣場貼圖（依實拍照片精細繪製：暖棕連鎖磚＋階梯白邊＋五瓣粉紅梅花＋中心幾何方塊＋東側停車格）
export function createPlumPlazaTexture() {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');

  // 暖棕連鎖紅磚底色
  ctx.fillStyle = '#8b624e';
  ctx.fillRect(0, 0, 1024, 1024);

  // 連鎖磚細微格紋
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 24) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }

  // 東側白色汽車停車格（依實拍照片 2）
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.lineWidth = 5;
  ctx.strokeRect(720, 140, 260, 480);
  ctx.beginPath();
  ctx.moveTo(850, 140);
  ctx.lineTo(850, 620);
  ctx.stroke();
  for (let y = 200; y <= 560; y += 60) {
    ctx.beginPath();
    ctx.moveTo(720, y);
    ctx.lineTo(980, y);
    ctx.stroke();
  }

  // 圍繞大梅花的階梯狀白色幾何框線（依實拍照片 1）
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.82)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(150, 150);
  ctx.lineTo(660, 150);
  ctx.lineTo(660, 660);
  ctx.lineTo(150, 660);
  ctx.closePath();
  ctx.stroke();

  // 中央大型五瓣梅花（依實拍照片：粉紅磚瓣＋淺灰白描邊＋中央灰綠格紋方心）
  const cx = 405;
  const cy = 410;
  ctx.save();
  ctx.translate(cx, cy);

  // 先畫外層白邊五瓣輪廓
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = Math.cos(angle) * 112;
    const py = Math.sin(angle) * 112;
    ctx.beginPath();
    ctx.arc(px, py, 114, 0, Math.PI * 2);
    ctx.fillStyle = '#e2dcd5';
    ctx.fill();
  }

  // 內層暖粉紅磚五片花瓣
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = Math.cos(angle) * 112;
    const py = Math.sin(angle) * 112;
    ctx.beginPath();
    ctx.arc(px, py, 102, 0, Math.PI * 2);
    ctx.fillStyle = '#a8676d';
    ctx.fill();
  }

  // 中心填充與灰綠幾何菱格方心（實拍照片 1 中央特色圖樣！）
  ctx.beginPath();
  ctx.arc(0, 0, 105, 0, Math.PI * 2);
  ctx.fillStyle = '#a8676d';
  ctx.fill();

  ctx.fillStyle = '#5f6b54';
  ctx.fillRect(-34, -34, 68, 68);
  ctx.fillStyle = '#c4a99d';
  ctx.fillRect(-18, -18, 36, 36);
  ctx.fillStyle = '#5f6b54';
  ctx.fillRect(-9, -9, 18, 18);

  ctx.restore();
  return toTexture(c, 1, 1);
}

// 5. 紅色 PU 操場跑道貼圖
export function createTrackTexture() {
  const c = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');

  // 外圈草地
  ctx.fillStyle = '#5c8a47';
  ctx.fillRect(0, 0, 1024, 512);

  // 畫橢圓跑道輔助
  function drawStadium(inset, fill, stroke, lw) {
    const r = (512 - inset * 2) / 2;
    const leftX = inset + r;
    const rightX = 1024 - inset - r;
    ctx.beginPath();
    ctx.arc(leftX, 256, r, Math.PI / 2, -Math.PI / 2, false);
    ctx.lineTo(rightX, inset);
    ctx.arc(rightX, 256, r, -Math.PI / 2, Math.PI / 2, false);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  // 紅色 PU 跑道主體
  drawStadium(22, '#b93b37', '#f8fafc', 5);
  // 六條白色跑道線
  for (let lane = 1; lane <= 5; lane++) {
    drawStadium(22 + lane * 16, null, 'rgba(255,255,255,0.82)', 2.5);
  }
  // 內場草坪（帶自然色澤與實拍照片中的紅色跳遠助跑道／十字跑道條！）
  drawStadium(118, '#6a8745', '#f8fafc', 5);
  ctx.fillStyle = '#b93b37';
  // 西南側十字紅磚助跑道（實拍照片左下角特徵）
  ctx.fillRect(190, 232, 230, 48);
  ctx.fillRect(265, 130, 46, 252);
  // 北側直道旁跳遠助跑道與沙坑
  ctx.fillRect(240, 134, 240, 22);
  ctx.fillStyle = '#d4b483';
  ctx.fillRect(480, 132, 62, 28);
  // 鉛球投擲圓圈
  ctx.beginPath();
  ctx.arc(385, 345, 16, 0, Math.PI * 2);
  ctx.fillStyle = '#94a3b8';
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3;
  ctx.stroke();

  return toTexture(c, 1, 1);
}

// 6. 室外游泳池泳道貼圖
export function createPoolWaterTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#0ea5e9');
  g.addColorStop(0.5, '#38bdf8');
  g.addColorStop(1, '#0284c7');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // 池底磁磚紋
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 16) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  for (let y = 0; y < 256; y += 16) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  // 8 條標準泳道線與浮球線
  for (let i = 1; i < 8; i++) {
    const y = (i * 256) / 8;
    // 池底深藍 T 字線
    ctx.strokeStyle = 'rgba(12, 74, 110, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, y - 16);
    ctx.lineTo(480, y - 16);
    ctx.stroke();

    // 水面紅白藍浮標水道繩
    for (let x = 0; x < 512; x += 12) {
      ctx.fillStyle = x < 64 || x > 448 ? '#ef4444' : (x % 24 === 0 ? '#f8fafc' : '#2563eb');
      ctx.fillRect(x, y - 2, 10, 4);
    }
  }
  return toTexture(c, 1, 1);
}

// 7. 標牌文字貼圖產生器
export function createSignTexture(text, {
  width = 512,
  height = 128,
  bgColor = '#1e3a8a',
  textColor = '#ffffff',
  borderColor = '#93c5fd',
  fontSize = 44,
  subText = '',
  wave = false
} = {}) {
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d');

  if (wave) {
    ctx.clearRect(0, 0, width, height);
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.bezierCurveTo(width * 0.3, -4, width * 0.7, 52, width, 18);
    ctx.lineTo(width, height - 18);
    ctx.bezierCurveTo(width * 0.7, height + 6, width * 0.3, height - 36, 0, height - 12);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(0.5, '#0ea5e9');
    g.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 6;
    ctx.stroke();
  } else {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, width - 8, height - 8);
    }
  }

  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, subText ? height * 0.42 : height * 0.52);

  if (subText) {
    ctx.font = `600 ${Math.round(fontSize * 0.45)}px "Noto Sans TC", sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(subText, width / 2, height * 0.78);
  }

  return toTexture(c, 1, 1);
}

// 8. 澎湖海事大門圓徽貼圖（「澎」「湖」「海」「事」與船錨校徽）
export function createMedallionTexture(charOrAnchor) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fillStyle = charOrAnchor === 'ANCHOR' ? '#1d4ed8' : '#7f1d1d';
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 7;
  ctx.stroke();

  if (charOrAnchor === 'ANCHOR') {
    // 船錨＋舵輪意象
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(64, 28); ctx.lineTo(64, 96);
    ctx.moveTo(42, 48); ctx.lineTo(86, 48);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(64, 70, 26, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(64, 26, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 64px "Noto Sans TC", "Microsoft JhengHei", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(charOrAnchor, 64, 68);
  }
  return toTexture(c, 1, 1);
}

// 9. 相對論公園洗石子＋紅馬賽克磚貼圖
export function createPebbleMosaicTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b9b4a8';
  ctx.fillRect(0, 0, 256, 256);

  // 洗石子細點
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 3 === 0 ? '#9c9689' : (i % 3 === 1 ? '#d4cfc4' : '#7d776b');
    ctx.fillRect(x, y, 3, 3);
  }
  // 頂部紅馬賽克磚飾條
  ctx.fillStyle = '#c83e37';
  ctx.fillRect(0, 0, 256, 28);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 16) {
    ctx.strokeRect(x, 0, 16, 14);
    ctx.strokeRect(x, 14, 16, 14);
  }
  return toTexture(c, 2, 1);
}

// 10. 柏油馬路貼圖（附雙黃線與紅邊線）
export function createRoadTexture(hasDoubleYellow = true) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b424c';
  ctx.fillRect(0, 0, 256, 256);

  // 顆粒質感
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect((i * 59) % 256, (i * 97) % 256, 3, 3);
  }

  // 兩側禁停紅線
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(10, 0, 6, 256);
  ctx.fillRect(240, 0, 6, 256);

  // 中央標線
  if (hasDoubleYellow) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(121, 0, 5, 256);
    ctx.fillRect(130, 0, 5, 256);
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(126, 20, 4, 80);
    ctx.fillRect(126, 148, 4, 80);
  }
  return toTexture(c, 1, 10);
}

// 10b. 單車道純柏油路貼圖（治平路用：無中央白線、無黃線）
export function createSingleLaneRoadTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#404751';
  ctx.fillRect(0, 0, 256, 256);

  // 自然柏油顆粒質感
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.065)';
    ctx.fillRect((i * 59) % 256, (i * 97) % 256, 3, 3);
  }
  // 兩側微微路緣邊線陰影
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(0, 0, 8, 256);
  ctx.fillRect(248, 0, 8, 256);

  return toTexture(c, 1, 16);
}

// 11. 彩繪籃球／排球場貼圖
export function createCourtTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d7a5b';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#a44747';
  ctx.fillRect(24, 24, 110, 208);
  ctx.fillRect(378, 24, 110, 208);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 216);
  ctx.beginPath();
  ctx.moveTo(256, 20); ctx.lineTo(256, 236); ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 128, 36, 0, Math.PI * 2); ctx.stroke();
  return toTexture(c, 1, 1);
}

// 11b. 敬業樓旁「整排相連的三個標準籃球場」貼圖（依實拍照片：鮮紅外框跑道邊＋翠綠場地＋紅棕禁區與中圈）
export function createDoubleBasketballCourtTexture() {
  const w = 1536;
  const h = 360;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 整個相連三座球場鮮紅棕色外框緩衝區
  ctx.fillStyle = '#b43d35';
  ctx.fillRect(0, 0, w, h);

  function drawSingleCourt(offsetX, cw) {
    const padX = 28;
    const padY = 26;
    const x0 = offsetX + padX;
    const y0 = padY;
    const iw = cw - padX * 2;
    const ih = h - padY * 2;
    const midX = x0 + iw / 2;
    const midY = y0 + ih / 2;

    // 翠綠壓克力場地底色
    ctx.fillStyle = '#258a6b';
    ctx.fillRect(x0, y0, iw, ih);

    // 兩側紅棕色禁區與紅棕實心中圈（實拍照片特徵！）
    const keyW = iw * 0.2;
    const keyH = ih * 0.34;
    ctx.fillStyle = '#a84239';
    ctx.fillRect(x0, midY - keyH / 2, keyW, keyH);
    ctx.fillRect(x0 + iw - keyW, midY - keyH / 2, keyW, keyH);
    ctx.beginPath();
    ctx.arc(midX, midY, 28, 0, Math.PI * 2);
    ctx.fill();

    // 白色場地標線
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0, y0, iw, ih);
    // 禁區框與罰球弧
    ctx.strokeRect(x0, midY - keyH / 2, keyW, keyH);
    ctx.strokeRect(x0 + iw - keyW, midY - keyH / 2, keyW, keyH);
    ctx.beginPath();
    ctx.arc(x0 + keyW, midY, keyH * 0.42, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0 + iw - keyW, midY, keyH * 0.42, Math.PI / 2, -Math.PI / 2);
    ctx.stroke();

    // 三分線
    const threeR = ih * 0.42;
    ctx.beginPath();
    ctx.arc(x0 + 18, midY, threeR, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0 + iw - 18, midY, threeR, Math.PI * 0.56, Math.PI * 1.44);
    ctx.stroke();

    // 中線與中圈白線
    ctx.beginPath();
    ctx.moveTo(midX, y0);
    ctx.lineTo(midX, y0 + ih);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(midX, midY, 28, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 整排相連三個標準籃球場
  drawSingleCourt(0, 512);
  drawSingleCourt(512, 512);
  drawSingleCourt(1024, 512);

  return toTexture(c, 1, 1);
}

// 13. 敬業樓實拍立面貼圖（米白圓角拱框肋柱＋灰綠洗石子橫牆＋多格鋁窗！支援指定樓層數以利 1F 穿堂與 2F 走廊鏤空）
export function createJingyeFacadeTextures(cols = 10, floors = 4) {
  const w = Math.max(256, Math.min(1024, Math.round(cols * 104)));
  const h = Math.max(128, floors * 128);
  const dayCanvas = makeCanvas(w, h);
  const dctx = dayCanvas.getContext('2d');
  const nightCanvas = makeCanvas(w, h);
  const nctx = nightCanvas.getContext('2d');
  nctx.fillStyle = '#000000';
  nctx.fillRect(0, 0, w, h);

  // 灰綠洗石子底牆
  dctx.fillStyle = '#5f685a';
  dctx.fillRect(0, 0, w, h);

  const floorH = h / floors;
  const colW = w / cols;

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    for (let c = 0; c < cols; c++) {
      const cx = c * colW;
      // 每個開間的圓角窗格區域
      const pad = 7;
      const rx = cx + pad;
      const ry = fy + 10;
      const rw = colW - pad * 2;
      const rh = floorH * 0.56;

      // 窗玻璃底色
      dctx.fillStyle = '#33464f';
      dctx.beginPath();
      dctx.roundRect(rx, ry, rw, rh, 10);
      dctx.fill();

      // 細格多片窗框
      dctx.strokeStyle = '#d1d5db';
      dctx.lineWidth = 2;
      for (let m = 1; m < 6; m++) {
        dctx.beginPath();
        dctx.moveTo(rx + (rw * m) / 6, ry);
        dctx.lineTo(rx + (rw * m) / 6, ry + rh);
        dctx.stroke();
      }
      dctx.beginPath();
      dctx.moveTo(rx, ry + rh * 0.45);
      dctx.lineTo(rx + rw, ry + rh * 0.45);
      dctx.stroke();

      // 標誌性的米白色圓角拱框混凝土肋柱
      dctx.strokeStyle = '#e6e3d8';
      dctx.lineWidth = 9;
      dctx.beginPath();
      dctx.roundRect(cx + 3, fy + 4, colW - 6, floorH - 8, 16);
      dctx.stroke();

      // 夜晚部分窗戶亮暖黃燈
      const hash = Math.sin((f + 2) * 91.7 + (c + 1) * 17.3) * 43758.5453;
      if ((hash - Math.floor(hash)) > 0.35) {
        nctx.fillStyle = '#ffbe55';
        nctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
      }
    }
  }

  return {
    dayTex: toTexture(dayCanvas, 1, 1, true),
    nightTex: toTexture(nightCanvas, 1, 1, true)
  };
}

// 14. 東側中庭傳統黃底藍字精神照壁（從右到左草寫「還我河山」）
export function createSpiritWallTexture() {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');

  // 亮黃底牆
  ctx.fillStyle = '#f3d04e';
  ctx.fillRect(0, 0, 512, 160);
  // 兩側紅柱邊
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 26, 160);
  ctx.fillRect(486, 0, 26, 160);
  // 底部藍線條
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 144, 512, 16);

  // 從右到左書法草寫「還我河山」（畫面由左至右依序繪製：山、河、我、還），最左側留白給直書「岳飛」簽名
  ctx.fillStyle = '#1e40af';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = [
    { ch: '山', x: 132, y: 82, rot: -0.08, sx: 1.0, sy: 1.05 },
    { ch: '河', x: 224, y: 74, rot: 0.06, sx: 0.95, sy: 1.1 },
    { ch: '我', x: 316, y: 80, rot: -0.07, sx: 0.96, sy: 1.08 },
    { ch: '還', x: 410, y: 76, rot: 0.05, sx: 0.94, sy: 1.08 }
  ];
  for (const item of chars) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rot);
    ctx.transform(item.sx, 0, -0.22, item.sy, 0, 0); // 行草斜勢筆韻
    ctx.font = 'italic 700 78px "DFKai-SB", "BiauKai", "Kaiti TC", "Noto Serif TC", serif';
    ctx.fillText(item.ch, 0, 0);
    ctx.restore();
  }

  // 最左側由上到下直書「岳飛」落款簽名（移除右下角澎水）
  ctx.fillStyle = '#1e3a8a';
  const sigChars = [
    { ch: '岳', x: 56, y: 60 },
    { ch: '飛', x: 56, y: 102 }
  ];
  for (const s of sigChars) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.transform(0.95, 0, -0.18, 1.05, 0, 0);
    ctx.font = 'italic 700 30px "DFKai-SB", "BiauKai", "Kaiti TC", "Noto Serif TC", serif';
    ctx.fillText(s.ch, 0, 0);
    ctx.restore();
  }

  return toTexture(c, 1, 1);
}

// 15. 西瀛虹橋海面七彩彩虹倒影貼圖（依澎湖彩虹橋實拍照片！）
export function createRainbowReflectionTexture() {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  // 水平七彩霓虹色帶（紫→天藍→寶藍→翠綠→亮黃→橘紅，對應實拍照片！）
  const hGrad = ctx.createLinearGradient(0, 0, 512, 0);
  hGrad.addColorStop(0.0, 'rgba(168, 85, 247, 0.0)');
  hGrad.addColorStop(0.08, 'rgba(192, 38, 211, 0.85)');
  hGrad.addColorStop(0.24, 'rgba(56, 189, 248, 0.88)');
  hGrad.addColorStop(0.42, 'rgba(37, 99, 235, 0.88)');
  hGrad.addColorStop(0.58, 'rgba(34, 197, 94, 0.88)');
  hGrad.addColorStop(0.74, 'rgba(250, 204, 21, 0.85)');
  hGrad.addColorStop(0.88, 'rgba(249, 115, 22, 0.82)');
  hGrad.addColorStop(0.95, 'rgba(239, 68, 68, 0.65)');
  hGrad.addColorStop(1.0, 'rgba(239, 68, 68, 0.0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 512, 256);

  // 水面波紋橫向切紋效果
  ctx.globalCompositeOperation = 'destination-in';
  const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
  vGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  vGrad.addColorStop(0.2, 'rgba(255,255,255,0.9)');
  vGrad.addColorStop(0.5, 'rgba(255,255,255,1.0)');
  vGrad.addColorStop(0.8, 'rgba(255,255,255,0.85)');
  vGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 12. 中華民國國旗貼圖（青天白日滿地紅，標準 3:2 比例）
export function createROCFlagTexture() {
  const w = 360;
  const h = 240;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // 滿地紅
  ctx.fillStyle = '#fe0000';
  ctx.fillRect(0, 0, w, h);

  // 左上角青天（寬高各佔 1/2）
  const cw = w / 2;
  const ch = h / 2;
  ctx.fillStyle = '#000095';
  ctx.fillRect(0, 0, cw, ch);

  // 十二道光芒白日（標準比例：光尖外徑 3/8 旗高 = 45，青圈外徑 = 26.25，白日半徑 = 22.5）
  const cx = cw / 2;
  const cy = ch / 2;
  const outerR = h * (3 / 16); // 45
  const innerR = h * (3 / 32); // 22.5
  const blueRingR = innerR * (17 / 15); // 25.5

  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI) / 12 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR * 0.92;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // 白日與光芒間的青圈
  ctx.beginPath();
  ctx.arc(cx, cy, blueRingR, 0, Math.PI * 2);
  ctx.fillStyle = '#000095';
  ctx.fill();

  // 中央白日圓盤
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 13. 莊敬樓走廊實景白色方格磁磚貼圖（白瓷磚＋深灰勾縫）
export function createWhiteTileGridTexture(repX = 4, repY = 4) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eceee9';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#6b7280';
  ctx.lineWidth = 3;
  const step = 32;
  for (let i = 0; i <= 128; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  return toTexture(c, repX, repY);
}

// 14. 莊敬樓走廊灰褐大方格磨石地磚貼圖
export function createCorridorFloorTileTexture(repX = 24, repY = 2) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b8b86';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect((i * 47) % 128, (i * 83) % 128, 3, 3);
  }
  ctx.strokeStyle = '#52524e';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 125, 125);
  ctx.beginPath();
  ctx.moveTo(64, 0); ctx.lineTo(64, 128);
  ctx.moveTo(0, 64); ctx.lineTo(128, 64);
  ctx.stroke();
  return toTexture(c, repX, repY);
}

// 15. 廁所復古雙色棋盤格地磚貼圖（男廁灰綠米白、女廁粉紅米白）
export function createCheckerTileTexture(colorA = '#98a69a', colorB = '#ece7dc', repX = 4, repY = 3) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const s = 32;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 128; i += s) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  return toTexture(c, repX, repY);
}

// 16. 女廁入口半透明方格玻璃磚牆貼圖
export function createGlassBlockTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8d7d6';
  ctx.fillRect(0, 0, 128, 128);
  const s = 32;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const grad = ctx.createRadialGradient(x * s + 16, y * s + 16, 2, x * s + 16, y * s + 16, 18);
      grad.addColorStop(0, 'rgba(255,255,255,0.85)');
      grad.addColorStop(0.65, 'rgba(186,214,214,0.65)');
      grad.addColorStop(1, 'rgba(120,148,150,0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * s + 1, y * s + 1, s - 2, s - 2);
    }
  }
  return toTexture(c, 2, 3);
}

// 17. 多功能討論室溫潤深棕木紋地板貼圖（依實拍影片）
export function createWoodFloorTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6c5848';
  ctx.fillRect(0, 0, 256, 256);
  const planks = 6;
  const ph = 256 / planks;
  const tones = ['#6e5949', '#655142', '#75604f', '#604d3f', '#725d4c', '#695445'];
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(0, i * ph, 256, ph - 1.5);
    // 細緻木紋條紋
    ctx.fillStyle = 'rgba(35, 22, 12, 0.08)';
    for (let g = 0; g < 6; g++) {
      ctx.fillRect(0, i * ph + 4 + g * 6, 256, 1.5);
    }
    // 錯位板縫
    const joint = ((i * 97) % 180) + 35;
    ctx.fillStyle = 'rgba(28, 18, 10, 0.35)';
    ctx.fillRect(joint, i * ph, 2, ph);
    ctx.fillRect(0, (i + 1) * ph - 1.5, 256, 1.5);
  }
  return toTexture(c, 4, 4);
}

// 18. 多功能討論室灰白幾何馬賽克壁紙貼圖
export function createMosaicWallpaperTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const s = 16;
  const palette = ['#d8dde0', '#c4cbd0', '#e5e8ea', '#b6bfc5', '#cfd5d9'];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const idx = (x * 7 + y * 13 + x * y) % palette.length;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
  return toTexture(c, 6, 2);
}

// 19. 多功能討論室白色輕鋼架天花板＋格柵日光燈貼圖
export function createAcousticCeilingTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  // 嵌燈日光燈格柵面板
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(68, 68, 120, 56);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 68, 120, 56);
  for (let x = 88; x < 188; x += 20) {
    ctx.beginPath(); ctx.moveTo(x, 68); ctx.lineTo(x, 124); ctx.stroke();
  }
  return toTexture(c, 3, 3);
}

// 20. 資源班教室（學習中心）黑色格柵天花板＋暖白嵌燈與日光燈貼圖
export function createBlackGridCeilingTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181c20';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#333a42';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  // 亮白格柵日光燈面板
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(72, 68, 112, 52);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 68, 112, 52);
  // 暖白圓形 LED 嵌燈
  for (const [lx, ly] of [[36, 40], [216, 40], [36, 200], [216, 200]]) {
    ctx.beginPath();
    ctx.arc(lx, ly, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#fef9c3';
    ctx.fill();
  }
  return toTexture(c, 3, 3);
}

// 21. 資源班教室工業風紅灰復古文化石磚牆貼圖
export function createBrickAccentTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a8a29e';
  ctx.fillRect(0, 0, 128, 128);
  const palette = ['#8f5547', '#786c66', '#9e6b58', '#6b6562', '#a87d6b'];
  const rows = 8;
  const rh = 128 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 16;
    for (let x = -16; x < 128; x += 32) {
      ctx.fillStyle = palette[(r * 5 + Math.abs(x)) % palette.length];
      ctx.fillRect(x + offset + 1.5, r * rh + 1.5, 29, rh - 3);
    }
  }
  return toTexture(c, 2, 3);
}
