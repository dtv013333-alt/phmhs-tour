import { LANDMARKS } from './campusData.js';

// 地圖快捷傳送點（可跨樓層一鍵直達指定教室門口！）
const MAP_FLOOR_PINS = [
  {
    id: 'learning-center-5f',
    name: '學習中心（資源班）門口',
    tag: '5F 學習中心(資源班)',
    mapX: -2.0,
    mapZ: -33.0,
    tagX: -5.5,
    tagZ: -40.8,
    teleportX: 7.34,
    teleportZ: -26.4,
    floor: 5,
    yaw: 0
  }
];

// 將 3D 世界座標映射到地圖畫布座標（四邊保留留白，確保相對論公園與海堤皆完整顯示）
const MAP_BOUNDS = {
  minX: -108,
  maxX: 104,
  minZ: -108,
  maxZ: 102
};

function createStaticBaseCanvas(w, h, detailed) {
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  const sx = x => ((x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * w;
  const sy = z => ((z - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ)) * h;
  const sw = dx => (dx / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * w;
  const sh = dz => (dz / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ)) * h;

  // 1. 海洋底色（北側與西側）
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(0, 0, w, h);

  // 2. 校園陸地底色（操場西北側依實景呈三角形斜邊海岸線，非矩形！）
  ctx.fillStyle = '#ece9df';
  ctx.beginPath();
  ctx.moveTo(sx(-96), sy(-55));
  ctx.lineTo(sx(-52), sy(-55));
  ctx.lineTo(sx(26), sy(-101));
  ctx.lineTo(sx(100), sy(-101));
  ctx.lineTo(sx(100), sy(95));
  ctx.lineTo(sx(-96), sy(95));
  ctx.closePath();
  ctx.fill();

  // 3. 北側三角形斜邊操場草坪與相對論公園綠地
  ctx.fillStyle = '#cde2b8';
  ctx.beginPath();
  ctx.moveTo(sx(-48), sy(-44));
  ctx.lineTo(sx(-48), sy(-54));
  ctx.lineTo(sx(25), sy(-100));
  ctx.lineTo(sx(76), sy(-100));
  ctx.lineTo(sx(76), sy(-44));
  ctx.closePath();
  ctx.fill();
  // 相對論公園與西南角沙灘排球場（緊鄰特教大樓東側斜坡底）
  ctx.fillStyle = '#b9dfa4';
  ctx.fillRect(sx(43), sy(62), sw(34), sh(26));
  ctx.fillStyle = '#e5cfa3';
  ctx.fillRect(sx(43.5), sy(74.5), sw(14), sh(12));
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx(43.5), sy(74.5), sw(14), sh(12));

  // 4. 柏油馬路（民族路 + 治平路單車道）
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(sx(79), sy(-101), sw(14), sh(196));  // 民族路
  ctx.fillRect(sx(-96), sy(51.7), sw(176), sh(5.6)); // 治平路（單車道）

  // 5. 斜向 42° 紅色 PU 操場（西南端靠近莊敬樓／自強樓電梯轉角）＋ 操場司令台 ＋ 水泥觀景台階梯
  ctx.save();
  ctx.translate(sx(6), sy(-66));
  ctx.rotate(-0.72);
  ctx.fillStyle = '#d96b66';
  ctx.beginPath();
  ctx.roundRect(-sw(30), -sh(14), sw(60), sh(28), 14);
  ctx.fill();
  ctx.fillStyle = '#9ac979';
  ctx.beginPath();
  ctx.roundRect(-sw(21), -sh(8), sw(42), sh(16), 8);
  ctx.fill();
  ctx.restore();

  // 莊敬樓西側戶外往下斜坡＋弧形往下樓梯
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(sx(-31.8), sy(-38), sw(3.8), sh(13.5));

  // 莊敬樓北側「L 型水泥階梯看台」一路延伸至操場司令台 ＋ 東側水泥觀景台階梯
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(sx(-24.5), sy(-41.4), sw(32.7), sh(3.4));
  ctx.save();
  ctx.translate(sx(12.5), sy(-46.5));
  ctx.rotate(-0.72);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-sw(6.2), -sh(2.2), sw(12.4), sh(4.4));
  ctx.restore();

  ctx.save();
  ctx.translate(sx(22.8), sy(-54.4));
  ctx.rotate(-0.72);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-sw(6.0), -sh(2.2), sw(12.0), sh(4.4));
  ctx.restore();

  // 6. 中庭梅花廣場與球場
  ctx.fillStyle = '#d4b5a6';
  ctx.fillRect(sx(-24), sy(-24), sw(62), sh(48));
  ctx.fillStyle = '#b97b84';
  ctx.beginPath();
  ctx.arc(sx(5), sy(0), sw(9), 0, Math.PI * 2);
  ctx.fill();
  // 貼著敬業樓北側的整排相連三座籃球場（紅邊綠場，全長 60m）
  ctx.fillStyle = '#b43d35';
  ctx.fillRect(sx(-26), sy(12.6), sw(60), sh(11.2));
  ctx.fillStyle = '#258a6b';
  ctx.fillRect(sx(-25.2), sy(13.3), sw(18.6), sh(9.8));
  ctx.fillRect(sx(-5.3), sy(13.3), sw(18.6), sh(9.8));
  ctx.fillRect(sx(14.6), sy(13.3), sw(18.6), sh(9.8));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = detailed ? 1.2 : 0.8;
  ctx.strokeRect(sx(-25.2), sy(13.3), sw(18.6), sh(9.8));
  ctx.strokeRect(sx(-5.3), sy(13.3), sw(18.6), sh(9.8));
  ctx.strokeRect(sx(14.6), sy(13.3), sw(18.6), sh(9.8));

  // 7. 澎水游泳池
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(sx(-46), sy(64), sw(54), sh(22));

  // 8. 主要校舍方塊
  const blocks = [
    { x: -28, z: -38, w: 70, d: 10, c: '#94a3b8', label: '莊敬樓', labelX: 28 },
    { x: -39, z: -24.5, w: 11, d: 46.5, c: '#94a3b8', label: '自強樓' },
    { x: -35.2, z: 22.0, w: 9.0, d: 5.2, c: '#0284c7', label: '' }, // 自強 2F↔敬業 2F 連通管道
    { x: -35.2, z: 24.8, w: 3.4, d: 7.4, c: '#0369a1', label: '' }, // 自強 2F↗圖書館 3F 斜向樓梯管道
    { x: -28.5, z: -24.5, w: 4.0, d: 3.6, c: '#0284c7', label: '' }, // 莊敬自強電梯井
    { x: -26, z: 24, w: 60, d: 10, c: '#94a3b8', label: '敬業樓' },
    { x: 48, z: -28, w: 14, d: 54, c: '#8195ad', label: '新行政\n大樓' },
    { x: 46, z: 26, w: 22, d: 20, c: '#7fb5ab', label: '活動中心' },
    { x: 42, z: -28.6, w: 6.2, d: 1.2, c: '#64748b', label: '' }, // 莊敬–新行政隔斷牆
    { x: 42, z: -38.6, w: 34.4, d: 1.2, c: '#64748b', label: '' }, // 莊敬東側操場隔斷圍牆
    { x: 75.5, z: -38, w: 1.0, d: 27.6, c: '#64748b', label: '' }, // 校門北側水泥圍牆
    { x: 75.5, z: 2.4, w: 1.0, d: 23.6, c: '#64748b', label: '' }, // 校門南側水泥圍牆
    { x: -45, z: 32, w: 17, d: 13, c: '#b89f9b', label: '圖書館' },
    { x: -74, z: 20, w: 18, d: 26, c: '#9fb0bf', label: '水食廠' },
    { x: -76, z: -4, w: 22, d: 18, c: '#9fb0bf', label: '輪機廠' },
    { x: -76, z: -26, w: 22, d: 16, c: '#9fb0bf', label: '航海廠' },
    { x: -76, z: -51, w: 21, d: 19, c: '#8d9fb0', label: '體育館' },
    { x: -46, z: -54.5, w: 13, d: 10, c: '#8ea8a3', label: '實習樓' },
    { x: -91, z: -16, w: 11, d: 14, c: '#c4ab93', label: '宿舍' },
    { x: -91, z: -36, w: 11, d: 16, c: '#8bb4bf', label: '養殖廠' },
    { x: 30, z: -100, w: 24, d: 13, c: '#8c96a1', label: '汽車教學\n實習大樓' },
    { x: 24, z: 64, w: 16, d: 20, c: '#92b09c', label: '特教\n大樓' },
    { x: 11, z: 74, w: 10, d: 10, c: '#c2a78e', label: '校長\n宿舍' },
    { x: -3, z: 42, w: 29, d: 5, c: '#6da87b', label: '' }, // 機車停車棚
    { x: -9.5, z: 43, w: 5.5, d: 4.5, c: '#ea580c', label: '' } // 警衛室
  ];

  for (const b of blocks) {
    ctx.fillStyle = b.c;
    ctx.fillRect(sx(b.x), sy(b.z), sw(b.w), sh(b.d));
    if (detailed && b.label) {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = b.label.split('\n');
      const cx = sx(b.labelX ?? (b.x + b.w / 2));
      const cy = sy(b.z + b.d / 2);
      lines.forEach((line, i) => {
        ctx.fillText(line, cx, cy + (i - (lines.length - 1) / 2) * 12);
      });
    }
  }

  return off;
}

function drawDynamicOverlay(ctx, w, h, detailed, visitedSet, navPath) {
  const sx = x => ((x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * w;
  const sy = z => ((z - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ)) * h;

  // 9. 導航路線（如有啟用）
  if (navPath && navPath.length >= 2) {
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = detailed ? 4 : 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    navPath.forEach((p, i) => {
      if (i === 0) ctx.moveTo(sx(p.x), sy(p.z));
      else ctx.lineTo(sx(p.x), sy(p.z));
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 10. 景點圓點（先繪製圓點，再繪製標籤，避免圓點遮住文字）
  for (const lm of LANDMARKS) {
    const px = sx(lm.x);
    const py = sy(lm.z);
    ctx.beginPath();
    ctx.arc(px, py, detailed ? 4.5 : 2.2, 0, Math.PI * 2);
    ctx.fillStyle = visitedSet.has(lm.id) ? '#16a34a' : '#f97316';
    ctx.fill();
    if (detailed) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // 10b. 跨樓層快捷傳送點（5F 學習中心／資源班：紫色亮點，點擊直達 5F 資源班門口！）
  for (const pin of MAP_FLOOR_PINS) {
    const px = sx(pin.mapX);
    const py = sy(pin.mapZ);
    ctx.beginPath();
    ctx.arc(px, py, detailed ? 5.6 : 2.8, 0, Math.PI * 2);
    ctx.fillStyle = '#9333ea';
    ctx.fill();
    if (detailed) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // 11. 關鍵標註（警衛室、校門、治平路、相對論公園）
  function drawTag(text, x, z, bg = '#9a3412') {
    const px = sx(x);
    const py = sy(z);
    ctx.font = detailed ? 'bold 11px "Noto Sans TC", sans-serif' : 'bold 9px "Noto Sans TC", sans-serif';
    const tw = ctx.measureText(text).width + 8;
    const th = detailed ? 16 : 13;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(px - tw / 2, py - th / 2, tw, th, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px, py + 0.5);
  }

  drawTag('警衛室', -7, 45, '#c2410c');
  drawTag('校門', 76, -4, '#9a3412');
  if (detailed) {
    drawTag('電梯', -26.5, -22.7, '#0284c7');
    for (const pin of MAP_FLOOR_PINS) {
      drawTag(pin.tag, pin.tagX, pin.tagZ, '#7e22ce');
    }
    drawTag('治平路', 15, 55, '#475569');
    drawTag('民族路', 86, 26, '#475569');
    drawTag('相對論公園', 66, 68, '#15803d');
    drawTag('沙排場', 50.5, 80.5, '#b45309');
    drawTag('游泳池', -19, 75, '#0369a1');
    drawTag('操場', 6, -66, '#b91c1c');
    drawTag('司令台', 12.5, -46.5, '#334155');
    drawTag('觀景階梯', 28, -56, '#475569');
    drawTag('澎湖海灣', -50, -88, '#0284c7');
  }

  return { sx, sy };
}

export function createMinimapSystem(miniCanvas, fullCanvas, onTeleport) {
  const miniCtx = miniCanvas.getContext('2d');
  const fullCtx = fullCanvas ? fullCanvas.getContext('2d') : null;
  // 靜態校園建築底圖離屏快取（只畫一次，每幀僅疊繪玩家箭頭與導航線，大幅節省舊平板 CPU！）
  const miniBaseCache = createStaticBaseCanvas(miniCanvas.width, miniCanvas.height, false);
  const fullBaseCache = fullCanvas ? createStaticBaseCanvas(fullCanvas.width, fullCanvas.height, true) : null;

  function drawPlayerArrow(ctx, px, py, yaw, scale = 1) {
    ctx.save();
    ctx.translate(px, py);
    // yaw = 0 表示朝向 -Z（地圖上方），Three.js 逆時針為正，因此 2D 旋轉需取負
    ctx.rotate(-yaw);

    // 視野扇形光錐
    ctx.fillStyle = 'rgba(14, 165, 233, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 22 * scale, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.closePath();
    ctx.fill();

    // 玩家方向箭頭
    ctx.fillStyle = '#0f766e';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -9 * scale);
    ctx.lineTo(6.5 * scale, 7 * scale);
    ctx.lineTo(0, 3.5 * scale);
    ctx.lineTo(-6.5 * scale, 7 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function renderMinimap(playerPos, playerYaw, visitedSet, navPath) {
    const w = miniCanvas.width;
    const h = miniCanvas.height;
    miniCtx.drawImage(miniBaseCache, 0, 0);
    const { sx, sy } = drawDynamicOverlay(miniCtx, w, h, false, visitedSet, navPath);
    drawPlayerArrow(miniCtx, sx(playerPos.x), sy(playerPos.z), playerYaw, 1);
  }

  function renderFullMap(playerPos, playerYaw, visitedSet, navPath) {
    if (!fullCtx) return;
    const w = fullCanvas.width;
    const h = fullCanvas.height;
    fullCtx.drawImage(fullBaseCache, 0, 0);
    const { sx, sy } = drawDynamicOverlay(fullCtx, w, h, true, visitedSet, navPath);
    drawPlayerArrow(fullCtx, sx(playerPos.x), sy(playerPos.z), playerYaw, 1.3);
  }

  // 全校地圖點擊即可直接傳送至該景點附近！
  if (fullCanvas && onTeleport) {
    fullCanvas.addEventListener('click', (e) => {
      const rect = fullCanvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const nz = (e.clientY - rect.top) / rect.height;
      const wx = MAP_BOUNDS.minX + nx * (MAP_BOUNDS.maxX - MAP_BOUNDS.minX);
      const wz = MAP_BOUNDS.minZ + nz * (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ);

      // 先優先比對跨樓層快捷傳送點（例如 5F 學習中心／資源班圓點與標籤）
      for (const pin of MAP_FLOOR_PINS) {
        const dPin = Math.hypot(pin.mapX - wx, pin.mapZ - wz);
        const onTag = Math.abs(wx - pin.tagX) <= 18 && Math.abs(wz - pin.tagZ) <= 5.5;
        if (dPin <= 11 || onTag) {
          onTeleport(pin.teleportX, pin.teleportZ, pin.name, pin.floor, pin.yaw);
          return;
        }
      }

      // 找到最近的景點
      let best = null;
      let bestDist = 18;
      for (const lm of LANDMARKS) {
        const d = Math.hypot(lm.x - wx, lm.z - wz);
        if (d < bestDist) {
          bestDist = d;
          best = lm;
        }
      }
      if (best) {
        onTeleport(best.x, best.z, best.name, 1, 0);
      }
    });
  }

  return { renderMinimap, renderFullMap };
}
