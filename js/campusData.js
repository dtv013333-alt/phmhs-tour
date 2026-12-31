// 國立澎湖高級海事水產職業學校（澎水）115 學年度校園資料、景點、導航節點與 NPC 定義
// 座標系統：+X 東（民族路/校門）、-X 西（海堤/實習工廠）、-Z 北（操場/北海岸）、+Z 南（治平路/泳池/相對論公園）

export const SCHOOL_COORDS = {
  lat: 23.5708,
  lon: 119.5642,
  name: '澎湖馬公',
  address: '澎湖縣馬公市民族路 63 號'
};

// 玩家出生點：治平路側門「警衛室」入口（機車停車棚左側），面向北方進入校園
export const SPAWN_POINT = {
  x: -12,
  y: 0,
  z: 49.5,
  yaw: 0 // 0 = 朝向 -Z（正北，直走進校園）
};

// 校園地形高度查詢（與全校所有 3D 樓板／斜坡／階梯／砂地頂面 100% 精準對齊，杜絕任何角色陷入水泥問題！）
export function getGroundHeight(x, z) {
  // 1. 特教大樓左側（東側）斜坡道（x ∈ [38.5, 42.5], z ∈ [61.5, 78.5]），通往側門與左後方沙灘排球場
  if (x >= 38.5 && x <= 42.5 && z >= 61.5 && z <= 78.5) {
    if (z <= 73.5) return 1.4 * ((z - 61.5) / 12.0);
    if (z <= 75.5) return 1.4;
    return 1.4 * ((78.5 - z) / 3.0);
  }
  // 1b. 相對論公園西南角「沙灘排球場」略微架高沙地（y=+0.23m）
  if (x >= 43.3 && x <= 57.7 && z >= 74.4 && z <= 86.6) {
    return 0.23;
  }
  // 2. 電梯出來左轉出建築物外（x ∈ [-31.8, -28.0], z ∈ [-28.0, -24.5]）轉角平台維持 y=0
  if (x >= -31.8 && x <= -28.0 && z >= -28.0 && z <= -24.5) {
    return 0;
  }
  // 3. 戶外緊貼莊敬樓西側「由上往下斜坡（z: -28.0→-38.0, y: 0→-0.60）」
  if (x >= -31.8 && x <= -28.0 && z >= -38.0 && z < -28.0) {
    return -0.60 * ((-28.0 - z) / 10.0);
  }
  // 4. 接續斜坡北端「向右（東北）微彎 60° 往下樓梯（圓心 (-24.2, -38.0), r ∈ [3.6, 7.8], y: -0.60→-1.20）」直達臨海操場！
  if (z < -38.0 && x < -24.2) {
    const adx = -24.2 - x;
    const adz = -38.0 - z;
    const r = Math.hypot(adx, adz);
    if (r >= 3.5 && r <= 7.9) {
      const ang = Math.atan2(adz, adx);
      if (ang >= 0 && ang <= Math.PI / 3 + 0.06) {
        const t = Math.min(1, ang / (Math.PI / 3));
        return -0.60 - 0.60 * t;
      }
    }
  }
  // 5. 北側臨海操場下層平台（x < 76.0, z < -38.0）以及自強樓北側以北戶外區（x < -31.8, z < -24.5），均為 y=-1.2m！
  if ((x < 76.0 && z < -38.0) || (x < -31.8 && z < -24.5)) {
    return -1.2;
  }
  // 6. 治平路與南側上層陸地（z >= 50）、海洋圖書館南側廣場（x >= -45, z >= 45）及主校區（x >= -36.5）均為 y=0
  if (z >= 50 || x >= -36.5 || (x >= -45.0 && z >= 45.0)) return 0;

  // 7. 西側實習工廠南端斜坡（x < -45.0, z ∈ [46.0, 50.0]）：由下層工廠 -1.2m 平滑爬升至治平路 y=0！
  if (z > 46.0 && x < -45.0) {
    return -1.2 * ((50.0 - z) / 4.0);
  }

  // 8. 自強樓穿堂 8 階往下樓梯（z ∈ [-5.0, +1.0]）與自強樓南側／圖書館北側連通斜坡（z ∈ [22.0, 32.0]）：x ∈ [-41.5, -36.5] 由 0 降至 -1.2m！
  if ((z >= -5.0 && z <= 1.0) || (z >= 22.0 && z <= 32.0)) {
    if (x <= -41.5) return -1.2;
    return -1.2 * ((-36.5 - x) / 5.0);
  }

  // 9. 其餘自強樓西牆外側（x < -39.0）與西側實習工廠下層平台一律為 y=-1.2m（不陷入任何凸出水泥台！）
  if (x < -39.0) return -1.2;
  return 0;
}

// 莊敬樓與自強樓相連處「室內建築電梯井」與高樓層陽台走廊設定
// 電梯井藏於自強樓與莊敬樓交界建築體內（x=-26.5, z=-22.7），門朝北(-Z)直面莊敬樓（1F 正對男女廁所，5F 正對網路控制室！）
export const ELEVATOR_CONFIG = {
  shaftX: -26.5,
  shaftZ: -22.7,
  // 電梯門前方地上發光圓圈位置與觸發半徑（玩家踏入此圓圈才詢問是否搭乘電梯）
  padX: -26.5,
  padZ: -25.75,
  padRadius: 1.0,
  floorHeights: { 1: 0, 2: 3.7, 3: 7.4, 4: 11.1, 5: 14.8 },
  floorMeta: [
    { floor: 5, label: '5F', desc: '網路控制室・學習中心・電腦教室 ★推薦樓層' },
    { floor: 4, label: '4F', desc: '養三・餐飲管理科・電三・資三' },
    { floor: 3, label: '3F', desc: '特學教室・水產食品科・電二・資二' },
    { floor: 2, label: '2F', desc: '數字中心・輪機科・電一・資一' },
    { floor: 1, label: '1F', desc: '社團教室・員生社' }
  ],
  // 1F 與 2F~5F 步出電梯點（跨過圓圈一步面向北，1F 正對男女廁所、5F 正對網路控制室！）
  entry1F: { x: -26.5, z: -26.85, yaw: 0 },
  entryUpper: { x: -26.5, z: -26.85, yaw: 0 },
  // 2F~5F 莊敬樓陽台走廊可步行範圍（西起電梯／網路控制室前，東至盡頭男廁、無障礙廁所與女廁，避開北側鞋櫃與玻璃磚牆）
  balconyBounds: { minX: -27.7, maxX: 40.8, minZ: -27.15, maxZ: -25.55 }
};

// 自強樓 2F ↔ 敬業樓 2F 與 自強樓 2F ↗ 海洋圖書館 3F 連通樓梯管道（可由 2F 電梯走自強樓 2F 走廊抵達，亦可由 1F 樓梯口直接上樓！）
export const SKYBRIDGE_STAIR_ACCESS = {
  pad1F: { x: -30.4, z: 23.2, radius: 1.8 },
  pad2F: { x: -31.5, z: 23.4, radius: 1.8 },
  entry2F: { x: -31.5, z: 23.8, yaw: Math.PI },
  exit1F: { x: -30.4, z: 24.4, yaw: Math.PI }
};

// 莊敬樓各樓層（1F~5F）兩座可真實上下步行之垂直連通樓梯間（西樓梯間 x=-9.7、東樓梯間 x=18.4，每層 20 階折返樓梯直通 1F~5F！）
export const ZHUANGJING_STAIRWELLS = [
  { id: 'west', label: '西樓梯間', shortTag: '西', x: -9.7, minX: -11.4, maxX: -8.0, z: -27.0, exitZ: -26.35, radius: 1.9 },
  { id: 'east', label: '東樓梯間', shortTag: '東', x: 18.4, minX: 16.7, maxX: 20.1, z: -27.0, exitZ: -26.35, radius: 1.9 }
];

// 莊敬樓西／東樓梯間：連續步行上下樓物理引擎（支援從 1F~5F 任一樓層走入左側敞開鐵門，真實一步步爬上或走下 20 階折返樓梯抵達其他樓層檯面！）
export function findActiveZhuangjingStairwell(x, z) {
  if (z >= -27.78) return null;
  for (const sw of ZHUANGJING_STAIRWELLS) {
    if (x >= sw.minX && x <= sw.maxX && z >= -37.85) {
      return sw;
    }
  }
  return null;
}

export function resolveZhuangjingStairwell(pos, prevY) {
  const sw = findActiveZhuangjingStairwell(pos.x, pos.z);
  if (!sw) return null;
  const cx = sw.x;

  // 1. 限制在樓梯間實牆內（左右白磁磚牆 cx ± 1.58 留足 >=0.42m 角色肩寬距離，北側觀景窗牆留足安全距離，絕不陷入牆壁！）
  pos.x = Math.max(cx - 1.16, Math.min(cx + 1.16, pos.x));
  pos.z = Math.max(-37.12, pos.z);

  // 2. 入口鐵門右側固定鐵柵封閉（z > -28.45 且 x > cx - 0.35 不可穿出，須由左側敞開鐵門進出！）
  if (pos.z > -28.45 && pos.x > cx - 0.35) {
    pos.z = -28.45;
  }

  // 3. 中央樓梯扶手隔欄（z ∈ [-35.2, -30.0] 留足 0.42m 距離分隔西半上行梯與東半續上梯，須在南北平台轉向，絕不穿過欄杆！）
  if (pos.z < -30.0 && pos.z > -35.2) {
    if (Math.abs(pos.x - cx) < 0.42) {
      pos.x = pos.x < cx ? cx - 0.42 : cx + 0.42;
    }
  }

  // 4. 1F 底部封閉（不能往下穿出 1F 東側梯底）與 5F 頂部護欄（不能往上穿出 5F 西側無梯處）
  if (prevY < 0.75 && pos.x > cx - 0.12 && pos.z < -30.0) {
    pos.z = -30.0;
  }
  if (prevY > 14.05 && pos.x < cx + 0.12 && pos.z < -30.0) {
    pos.z = -30.0;
  }

  // 5. 依目前高度 prevY 連續求解所在踏階／平台高度（10 階西梯上至半層北平台 → 轉東 10 階南梯上至下一樓層檯面！）
  let candidates = [];
  if (pos.z >= -30.0) {
    candidates = [0, 3.7, 7.4, 11.1, 14.8];
  } else if (pos.z <= -35.2) {
    candidates = [1.85, 5.55, 9.25, 12.95];
  } else if (pos.x < cx) {
    const t = Math.max(0, Math.min(1, (-30.0 - pos.z) / 5.2));
    candidates = [0, 3.7, 7.4, 11.1].map(b => b + 1.85 * t);
  } else {
    const t = Math.max(0, Math.min(1, (pos.z - (-35.2)) / 5.2));
    candidates = [1.85, 5.55, 9.25, 12.95].map(b => b + 1.85 * t);
  }

  let bestY = prevY;
  let bestDiff = Infinity;
  for (const c of candidates) {
    const d = Math.abs(c - prevY);
    if (d < bestDiff) {
      bestDiff = d;
      bestY = c;
    }
  }

  const floor = Math.max(1, Math.min(5, Math.round(bestY / 3.7) + 1));
  return { stair: sw, y: bestY, floor };
}

// 莊敬樓 1F／2F 電梯左側「室內連通自強樓 1F 平台／2F 實體樓梯」連續步行求解（完全藏於建築內部！x ∈ [-31.8, -28.0], z ∈ [-28.0, -17.5]）
// 雙層疊置折返式室內樓梯（精準串聯四個錯層高程：莊敬 1F 0.0m ↔ 自強 1F 2.4m ↔ 莊敬 2F 3.7m ↔ 自強 2F 5.6m！）：
//   - 下層東側（x ∈ [-29.95, -28.55]）：12 階向上樓梯（莊敬 1F 0.0m → 自強 1F 架高平台 2.4m）
//   - 下層西側（x ∈ [-31.45, -30.18]）：7 階向上／向下樓梯（自強 1F 平台 2.4m ↔ 莊敬 2F 3.7m）
//   - 上層東側（x ∈ [-29.85, -28.1]）：10 階微幅向上樓梯（莊敬 2F 3.7m → 自強 2F 5.6m）
export function resolveElev2FConnector(pos, prevY, currentFloor) {
  // 1. 莊敬 1F 電梯左側轉進室內上「自強 1F 平台」之 1F 樓梯入口（z >= -25.15，避開 ziqiang-n-e 碰撞邊界 -25.05，完全不卡門！）
  const in1FEntry = currentFloor === 1 && prevY < 1.8 && pos.x >= -30.15 && pos.x <= -28.45 && pos.z >= -25.15 && pos.z <= -17.5;
  // 2. 已在室內樓梯下層（自強 1F 平台 2.4m 進出）或 2F（莊敬 2F / 自強 2F）
  const inUpperOrMid = (currentFloor === 2 || prevY >= 1.8) && pos.x >= -31.85 && pos.x <= -27.85 && pos.z >= -27.9 && pos.z <= -17.5;
  // 若玩家在 1F 走廊（prevY < 1.8）已踏上 1F→自強1F 階梯中段（prevY >= 0.08），保留接管直到走出門口！
  const in1FClimbing = currentFloor === 1 && prevY >= 0.08 && prevY < 1.85 && pos.x >= -30.2 && pos.x <= -27.85 && pos.z >= -25.15 && pos.z <= -17.5;
  if (!in1FEntry && !inUpperOrMid && !in1FClimbing) return null;

  const isUpperHalf = prevY >= 3.35;
  const zones = [];
  if (isUpperHalf) {
    // 2F 西側電梯連通平台（電梯左轉進室內即達，y=3.7m；四周保留 >=0.4m 牆距防止穿牆！）
    zones.push({ minX: -31.28, maxX: -27.5, minZ: -27.32, maxZ: -24.45 });
    // 上層東側：10 階微幅向上樓梯（y: 3.7m → 5.6m，嚴格置於東牆 -28.13 與中央隔牆 -29.94 之間！）
    zones.push({ minX: -29.52, maxX: -28.56, minZ: -24.6, maxZ: -18.55 });
    // 2F 東側出口門洞通道（z ∈ [-19.45, -18.55] 保留門框安全距離，絕不穿牆！）
    zones.push({ minX: -29.52, maxX: -26.0, minZ: -19.45, maxZ: -18.55 });
    // 西側：7 階向下樓梯上段（y: 3.7m → 2.4m，嚴格置於西牆 -31.69 與中央隔牆 -30.10 之間！）
    zones.push({ minX: -31.28, maxX: -30.50, minZ: -24.6, maxZ: -18.35 });
  } else {
    // 下層東側：12 階由莊敬 1F 電梯旁 (0.0m) 往上至自強 1F 架高平台 (2.4m) 之室內樓梯（置於 -29.54 ~ -28.60 零穿牆！）
    zones.push({ minX: -29.54, maxX: -28.60, minZ: -25.15, maxZ: -18.35 });
    // 自強樓 1F 架高平台（y=2.4m）室內轉角穿堂（z ∈ [-19.45, -18.35] 保留與南牆／門框距離，絕不穿牆！）
    zones.push({ minX: -31.28, maxX: -27.4, minZ: -19.45, maxZ: -18.35 });
    // 下層西側：7 階由自強 1F 平台 (2.4m) 往上至莊敬 2F (3.7m) 之室內樓梯！
    if (prevY >= 1.8) {
      zones.push({ minX: -31.28, maxX: -30.50, minZ: -24.6, maxZ: -18.35 });
    }
  }

  let inside = false;
  for (const z of zones) {
    if (pos.x >= z.minX && pos.x <= z.maxX && pos.z >= z.minZ && pos.z <= z.maxZ) {
      inside = true;
      break;
    }
  }
  if (!inside) {
    let bestX = pos.x;
    let bestZ = pos.z;
    let bestDistSq = Infinity;
    for (const z of zones) {
      const cx = Math.max(z.minX, Math.min(z.maxX, pos.x));
      const cz = Math.max(z.minZ, Math.min(z.maxZ, pos.z));
      const dSq = (cx - pos.x) ** 2 + (cz - pos.z) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestX = cx;
        bestZ = cz;
      }
    }
    pos.x = bestX;
    pos.z = bestZ;
  }

  // 計算高度：
  let y = 3.7;
  if (pos.x <= -30.02 && pos.z > -24.5) {
    // 西側 7 階樓梯：莊敬 2F (3.7m) ↔ 自強 1F 平台 (2.4m)
    if (pos.z >= -19.8) y = 2.4;
    else y = 3.7 - 1.3 * ((pos.z - (-24.5)) / 4.7);
  } else if (!isUpperHalf) {
    // 下層東側 12 階樓梯：莊敬 1F 電梯旁 (0.0m, z=-24.5) ↗ 自強 1F 平台 (2.4m, z=-19.8)
    if (pos.z >= -19.8) y = 2.4;
    else if (pos.z <= -24.5) y = 0.0;
    else y = 2.4 * ((pos.z - (-24.5)) / 4.7);
  } else if (isUpperHalf && pos.x > -30.02 && pos.z > -24.5) {
    // 上層東側 10 階樓梯：莊敬 2F (3.7m, z=-24.5) ↗ 自強 2F (5.6m, z=-19.5)
    if (pos.z >= -19.5) y = 5.6;
    else y = 3.7 + 1.9 * ((pos.z - (-24.5)) / 5.0);
  }

  const floor = y < 3.0 ? 1 : 2;
  return { y, floor };
}

// 自強樓 1F 架高連續陽台走廊（y = 2.4m，全長貫穿中庭西側並跨過下方往輪機／航海工廠通道！）
// 並設兩座面朝東側（梅花廣場／籃球場）之地面 12 階實體樓梯銜接中庭地面（y = 0.0m）：
//   - 北中庭樓梯（朝向梅花廣場！z ∈ [-11.5, -9.5], x: -21.6 → -25.8 直上自強 1F 走廊！）
//   - 南籃球場側樓梯（z ∈ [22.2, 23.8], x: -22.2 → -26.2 直上自強 1F 走廊！）
export function resolveZiqiang1FNetwork(pos, prevY, currentFloor) {
  // 1. 防止在自強樓 1F 架高走廊貼西牆／欄杆行走時意外掉落地面：
  //    僅於北端室內樓梯門洞（z ∈ [-19.8, -17.7]）允許往西跨過 x=-27.85 進入室內樓梯；
  //    其餘全線西側容差擴展至 x=-29.5、東側至 x=-24.5、南北至 [-21.5, +25.0]，絕不掉落地面！
  const atNorthDoorway = pos.z >= -19.8 && pos.z <= -17.7;
  const minXBound = atNorthDoorway ? -27.86 : -29.5;
  const onBalcony = prevY >= 1.85 && prevY <= 3.05 && pos.x >= minXBound && pos.x <= -24.5 && pos.z >= -21.5 && pos.z <= 25.0;
  const onSouthStair = pos.x >= -29.5 && pos.x <= -22.15 && (
    (prevY >= 0.08 && prevY <= 3.05 && pos.z >= 21.8 && pos.z <= 24.2) ||
    (currentFloor === 1 && pos.x >= -22.95 && pos.x <= -22.15 && pos.z >= 22.25 && pos.z <= 23.75)
  );
  const onNorthStair = pos.x >= -29.5 && pos.x <= -21.55 && (
    (prevY >= 0.08 && prevY <= 3.05 && pos.z >= -11.9 && pos.z <= -9.1) ||
    (currentFloor === 1 && pos.x >= -22.4 && pos.x <= -21.55 && pos.z >= -11.4 && pos.z <= -9.6)
  );
  if (!onBalcony && !onSouthStair && !onNorthStair) return null;

  const zones = [
    // 自強樓 1F 架高連續東側走廊（全長 z ∈ [-20.2, 23.8]，橫跨下方往輪機／航海工廠穿堂！）
    { minX: -27.85, maxX: -26.15, minZ: -20.2, maxZ: 23.8 },
    // 中庭樓梯（朝向梅花廣場！z ∈ [-11.22, -9.78], x: -25.8 → -21.55）
    { minX: -27.85, maxX: -21.55, minZ: -11.22, maxZ: -9.78 },
    // 南側 1F 平台 ↘ 地面中庭 12 階實體樓梯（z ∈ [22.35, 23.65], x: -26.2 → -22.15）
    { minX: -27.85, maxX: -22.15, minZ: 22.35, maxZ: 23.65 }
  ];

  let inside = false;
  for (const z of zones) {
    if (pos.x >= z.minX && pos.x <= z.maxX && pos.z >= z.minZ && pos.z <= z.maxZ) {
      inside = true;
      break;
    }
  }
  if (!inside) {
    let bestX = pos.x;
    let bestZ = pos.z;
    let bestDistSq = Infinity;
    for (const z of zones) {
      const cx = Math.max(z.minX, Math.min(z.maxX, pos.x));
      const cz = Math.max(z.minZ, Math.min(z.maxZ, pos.z));
      const dSq = (cx - pos.x) ** 2 + (cz - pos.z) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestX = cx;
        bestZ = cz;
      }
    }
    pos.x = bestX;
    pos.z = bestZ;
  }

  let y = 2.4;
  let onStair = false;
  if (pos.x > -26.2 && pos.z >= 22.15 && pos.z <= 23.85) {
    onStair = true;
    const t = Math.max(0, Math.min(1, (-22.2 - pos.x) / 4.0));
    y = 2.4 * t;
  } else if (pos.x > -25.85 && pos.z >= -11.55 && pos.z <= -9.45) {
    onStair = true;
    const t = Math.max(0, Math.min(1, (-21.6 - pos.x) / 4.2));
    y = 2.4 * t;
  }
  return { y, floor: 1, onStair };
}

// 敬業樓 1F ↔ 2F 兩座可真實上下步行之「折返式樓梯」（2F 走廊靠籃球場北側 z ∈ [24.4, 26.4]！）：
// (A) 敬業樓一樓中央連通右側「往上折返樓梯」（x ∈ [0.0, 2.6]：西半往南上至 1.5F 平台 → 折返東半往北上至敬業 2F 北側籃球場走廊！）
// (B) 敬業樓最左邊（東端）「上樓折返樓梯」（x ∈ [29.6, 34.0]：東半往南上至 1.5F 平台 → 折返西半往北上至敬業 2F 北側籃球場走廊！）
export function resolveJingyeStairs(pos, prevY, currentFloor) {
  // A. 敬業樓中央折返樓梯（x ∈ [0.0, 2.6], z ∈ [24.45, 33.4]）
  const inCenterX = pos.x >= 0.0 && pos.x <= 2.55;
  const inCenter1F = currentFloor === 1 && inCenterX && pos.z >= 24.45 && pos.z <= 33.4 && (prevY > 0.05 || (pos.x <= 1.35 && pos.z <= 25.8));
  const inCenter2F = currentFloor === 2 && inCenterX && pos.z >= 26.35 && pos.z <= 33.4 && (prevY < 3.65 || pos.x >= 1.25);
  if (inCenter1F || inCenter2F) {
    pos.x = Math.max(0.38, Math.min(2.08, pos.x));
    pos.z = Math.min(33.0, pos.z);
    // 中央分道欄杆（z ∈ [26.4, 30.8] 留足安全距離分隔西半下梯 0→1.85m 與東半上梯 1.85→3.7m，不陷入牆壁與欄杆！）
    if (pos.z > 26.4 && pos.z < 30.8) {
      if (Math.abs(pos.x - 1.25) < 0.34) {
        pos.x = pos.x < 1.25 ? 0.91 : 1.59;
      }
    }
    // 防止 1F 誤入東半高梯底或 2F 誤入西半低梯頂
    if (prevY < 1.2 && pos.x > 1.25 && pos.z < 30.8) pos.x = 0.91;
    if (prevY > 2.5 && pos.x < 1.25 && pos.z < 30.8) pos.x = 1.59;

    let y = prevY;
    if (pos.z >= 30.8) {
      y = 1.85;
    } else if (pos.x < 1.25) {
      const t = Math.max(0, Math.min(1, (pos.z - 25.0) / 5.8));
      y = 1.85 * t;
    } else {
      const t = Math.max(0, Math.min(1, (30.8 - pos.z) / 4.4));
      y = 1.85 + 1.85 * t;
    }
    const floor = (pos.x >= 1.25 && y >= 2.9) ? 2 : (pos.x < 1.25 && y <= 0.8 ? 1 : currentFloor);
    return { id: 'center', label: '敬業樓中央折返樓梯', y, floor };
  }

  // B. 敬業樓最左邊（東端）折返樓梯（x ∈ [29.6, 34.0], z ∈ [24.55, 33.4]）
  //    1F 由東側紅磚道 x=34.0, z∈[24.6, 27.3] 走入 → 東半往南上至 1.5F (y=1.85) → 轉西半往北上至敬業 2F 北側走廊 (y=3.7, z=26.4)！
  const inEastX = pos.x >= 29.6 && pos.x <= 34.05;
  const inEast1F = currentFloor === 1 && inEastX && pos.z >= 24.55 && pos.z <= 33.4 && (prevY > 0.05 || (pos.x >= 31.6 && pos.z <= 27.45));
  const inEast2F = currentFloor === 2 && inEastX && pos.z >= 26.35 && pos.z <= 33.4 && (prevY < 3.65 || pos.x <= 31.9);
  if (inEast1F || inEast2F) {
    pos.x = Math.max(30.15, Math.min(pos.z <= 26.8 && prevY < 0.8 ? 34.05 : 33.32, pos.x));
    pos.z = Math.max(24.75, Math.min(33.05, pos.z));
    // 中央分道欄杆（z ∈ [26.6, 31.0], x = 31.75，留足肩寬距離不陷入牆壁與欄杆！）
    if (pos.z > 26.6 && pos.z < 31.0) {
      if (Math.abs(pos.x - 31.75) < 0.38) {
        pos.x = pos.x < 31.75 ? 31.37 : 32.13;
      }
    }
    if (prevY < 1.2 && pos.x < 31.75 && pos.z < 31.0) pos.x = 32.13;
    if (prevY > 2.5 && pos.x > 31.75 && pos.z < 31.0) pos.x = 31.37;

    let y = prevY;
    if (pos.z >= 31.0) {
      y = 1.85;
    } else if (pos.x > 31.75) {
      const t = Math.max(0, Math.min(1, (pos.z - 26.6) / 4.4));
      y = 1.85 * t;
    } else {
      const t = Math.max(0, Math.min(1, (31.0 - pos.z) / 4.5));
      y = 1.85 + 1.85 * t;
    }
    const floor = (pos.x <= 31.75 && y >= 2.9) ? 2 : (pos.x > 31.75 && y <= 0.8 ? 1 : currentFloor);
    return { id: 'east', label: '敬業樓東端（最左側）折返樓梯', y, floor };
  }

  return null;
}

const FLOOR2_WALKABLE_ZONES = [
  // 1. 莊敬樓 2F 陽台走廊（西起電梯左轉連通平台 x=-31.45，東至盡頭 x=40.8！）
  { minX: -31.45, maxX: 40.8, minZ: -27.45, maxZ: -25.55 },
  // 1b. 莊敬樓 2F 西／東樓梯間左側敞開鐵門入口
  { minX: -11.15, maxX: -9.85, minZ: -28.4, maxZ: -27.0 },
  { minX: 16.95, maxX: 18.25, minZ: -28.4, maxZ: -27.0 },
  // 2a. 電梯出來左轉進室內往「自強樓 2F（向上 9 階）」與「自強樓 1F（向下 16 階）」連通樓梯
  { minX: -31.45, maxX: -28.05, minZ: -25.8, maxZ: -24.2 },
  { minX: -29.75, maxX: -28.05, minZ: -24.6, maxZ: -18.9 },
  { minX: -31.45, maxX: -30.18, minZ: -24.6, maxZ: -16.8 },
  // 3. 自強樓 2F 北端轉角銜接區（y=5.3m，銜接電梯左側向上樓梯與自強樓 2F 東側走廊）
  { minX: -29.75, maxX: -26.2, minZ: -20.5, maxZ: -18.9 },
  // 4. 自強樓 2F 東側走廊（y=5.3m，一路向南俯瞰中庭，通往南端連通管道樞紐北側）
  { minX: -27.6, maxX: -26.2, minZ: -20.5, maxZ: 24.2 },
  // 5. 自強樓 2F 南樞紐（北側與西側 y=5.3m）＋ 往敬業樓 2F 連通空橋降梯（z∈[24.6,26.6], x:-30.6→-26.6, y: 5.3→3.7m）
  { minX: -34.7, maxX: -26.2, minZ: 22.6, maxZ: 24.2 },
  { minX: -34.7, maxX: -30.5, minZ: 22.6, maxZ: 26.6 },
  { minX: -30.7, maxX: -26.2, minZ: 24.6, maxZ: 26.6 },
  // 5b. 敬業樓 2F 北側（靠籃球場側）陽台走廊（y=3.7m，直接與自強樓 2F 連通空橋同一直線對接，並串聯中央／東端兩座折返樓梯！）
  { minX: -26.6, maxX: 33.5, minZ: 24.55, maxZ: 26.45 },
  // 5c. 敬業樓 2F 中央折返樓梯口（東半上梯）與東端折返樓梯口（西半上梯）銜接區
  { minX: 1.4, maxX: 2.35, minZ: 25.5, maxZ: 26.8 },
  { minX: 29.95, maxX: 31.5, minZ: 25.5, maxZ: 26.8 },
  // 6. 自強樓 2F (5.3m) ↗ 海洋圖書館 3F (6.9m) 斜向連通樓梯管道
  { minX: -34.7, maxX: -32.3, minZ: 24.8, maxZ: 31.7 }
];

export function clampToFloor2Network(pos) {
  for (const z of FLOOR2_WALKABLE_ZONES) {
    if (pos.x >= z.minX && pos.x <= z.maxX && pos.z >= z.minZ && pos.z <= z.maxZ) {
      return;
    }
  }
  let bestX = pos.x;
  let bestZ = pos.z;
  let bestDistSq = Infinity;
  for (const z of FLOOR2_WALKABLE_ZONES) {
    const cx = Math.max(z.minX, Math.min(z.maxX, pos.x));
    const cz = Math.max(z.minZ, Math.min(z.maxZ, pos.z));
    const dSq = (cx - pos.x) ** 2 + (cz - pos.z) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }
  pos.x = bestX;
  pos.z = bestZ;
}

export function getFloor2Elevation(x, z) {
  // 1. 敬業樓 2F 區域（y=3.7m）
  if (x >= -26.6 && z >= 24.5) {
    return 3.7;
  }
  // 2. 自強樓 2F (5.6m) ↘ 敬業樓 2F (3.7m) 空橋內部 10 階連通樓梯（x: -30.6 → -26.6）
  if (x >= -30.6 && x < -26.6 && z >= 24.5) {
    const t = Math.max(0, Math.min(1, (x - (-30.6)) / 4.0));
    return 5.6 - 1.9 * t;
  }
  // 3. 自強樓 2F (5.6m) ↗ 海洋圖書館 3F (6.9m) 斜向樓梯管道（z: 24.8 → 30.8）
  if (x >= -35.2 && x <= -31.8 && z > 24.8) {
    if (z >= 30.8) return 6.9;
    return 5.6 + 1.3 * ((z - 24.8) / 6.0);
  }
  // 4. 自強樓 2F 東側走廊與南側連通樞紐（因自強樓架高 +2.4m，故自強 2F 高程為 5.6m！）
  if (z >= -20.6 && z <= 26.6 && x <= -26.0) {
    return 5.6;
  }
  // 5. 莊敬樓 2F 陽台走廊（y=3.7m）
  return 3.7;
}

// 5F 莊敬樓走廊 ＋ 可實際走入參觀之「5F 多功能討論室」（x ∈ [+8.0, +16.7], 寬 8.7m）室內步行區與家具碰撞！
export const FLOOR5_DISCUSSION_ROOM = {
  doorX: 8.85,
  doorZ: -28.0,
  minX: 8.0,
  maxX: 16.7,
  minZ: -37.8,
  maxZ: -28.0,
  baseY: 14.8,
  // 室內 4 張六角形討論桌與桌椅圓形碰撞、南北側長桌與櫃子碰撞
  tableCircles: [
    { cx: 11.1, cz: -31.0, r: 1.25 },
    { cx: 11.2, cz: -34.6, r: 1.25 },
    { cx: 14.2, cz: -34.2, r: 1.25 },
    { cx: 14.3, cz: -31.1, r: 1.15 }
  ],
  extraBoxes: [
    { minX: 11.5, maxX: 16.1, minZ: -29.15, maxZ: -28.0 }, // 南側窗邊長條桌
    { minX: 9.3, maxX: 16.2, minZ: -37.8, maxZ: -36.5 }, // 北側窗邊長條桌與教師桌
    { minX: 15.6, maxX: 16.7, minZ: -37.8, maxZ: -35.2 } // 東北角白色玻璃櫃
  ]
};

// 特教大樓頂樓・祕密觀景台（解開學習中心問號盒表格謎題後解鎖，直望西瀛虹橋與夜間造型煙火！）
export const SPED_ROOFTOP_DECK = {
  floorId: 6,
  y: 11.56,
  minX: 23.6,
  maxX: 33.1,
  minZ: 66.7,
  maxZ: 81.9,
  spawnX: 28.4,
  spawnZ: 74.0,
  spawnYaw: 1.90 // 面朝西南方西瀛虹橋與煙火！
};

// 5F 可實際走入參觀之「學習中心／資源班教室」（寬 16m = 2.5 間教室尺度，x ∈ [-8.0, +8.0], z ∈ [-37.8, -28.0]，前後雙門皆可自由進出！）
export const FLOOR5_RESOURCE_ROOM = {
  westDoorX: -7.09,
  eastDoorX: 7.34,
  doorZ: -28.0,
  minX: -8.0,
  maxX: 8.0,
  minZ: -37.8,
  maxZ: -28.0,
  baseY: 14.8,
  // 和室門座標與解鎖後室內範圍
  tatamiDoorX: 7.02,
  tatamiDoorZ: -34.5,
  tatamiBounds: { minX: 5.55, maxX: 7.82, minZ: -37.55, maxZ: -34.5 },
  furnitureBoxes: [
    // 西側教學區（x ∈ [-8.0, -2.6]）：後門北側深棕書櫃（臺灣百岳）、U 型上課桌、西北電腦桌
    { minX: -7.88, maxX: -6.05, minZ: -30.05, maxZ: -29.60 },
    { minX: -6.65, maxX: -4.10, minZ: -35.20, maxZ: -31.05 },
    { minX: -5.65, maxX: -3.20, minZ: -37.70, maxZ: -36.95 },
    // 北排中段：寬敞黑框玻璃茶水間、北側長桌、開放木書櫃（櫃子(木)）
    { minX: -2.20, maxX: 0.40, minZ: -37.75, maxZ: -34.45 },
    { minX: 0.92, maxX: 1.88, minZ: -37.45, maxZ: -34.68 },
    { minX: 2.25, maxX: 2.66, minZ: -37.55, maxZ: -34.58 },
    // 北排東側：櫃子與和室之間「兩座獨立寬敞老師辦公桌」（留出 x ∈ [2.66, 4.45] 寬敞座位與走道給兩位女老師 NPC！）
    { minX: 4.46, maxX: 5.26, minZ: -37.55, maxZ: -36.25 },
    { minX: 4.46, maxX: 5.26, minZ: -35.85, maxZ: -34.62 },
    // 東北角「和室」西側春聯壁龕柱（始終不可穿透；拉門區於密碼解鎖後開放進入！）
    { minX: 5.34, maxX: 6.18, minZ: -37.75, maxZ: -34.35 },
    { minX: 6.18, maxX: 8.00, minZ: -37.75, maxZ: -34.45, isTatamiInterior: true },
    // 東牆（莫蘭迪灰藍牆）：桶裝飲水機＋米白雙滑門鐵櫃（留出前門 x=7.34 寬敞入口動線！）
    { minX: 7.36, maxX: 8.00, minZ: -34.20, maxZ: -30.92 },
    // 南排：西隔間書架＋寬敞灰色 L 型沙發＋東隔間掛白板書架
    { minX: -2.48, maxX: 0.18, minZ: -30.35, maxZ: -28.15 },
    // 南排中右：南長桌收納椅＋背靠背櫃子／鐵櫃
    { minX: 0.52, maxX: 3.18, minZ: -30.25, maxZ: -28.15 },
    // 前門左手邊寬敞教師 L 型辦公桌（西側 x=4.45 留出寬敞空間放置紅衣黑褲女老師 NPC，東側留出前門大通道！）
    { minX: 4.98, maxX: 6.20, minZ: -30.12, maxZ: -28.38 }
  ]
};

const FLOOR5_WALKABLE_ZONES = [
  // 1. 莊敬樓 5F 陽台走廊
  { minX: -27.7, maxX: 40.8, minZ: -27.15, maxZ: -25.55 },
  // 1b. 5F 西／東樓梯間左側敞開鐵門入口（可直接走進樓梯間往下走到 4F~1F！）
  { minX: -11.15, maxX: -9.85, minZ: -28.4, maxZ: -27.0 },
  { minX: 16.95, maxX: 18.25, minZ: -28.4, maxZ: -27.0 },
  // 2. 多功能討論室門口通道（x=8.85, z=-28.0）與室內完整活動區（x ∈ [8.0, 16.7]）
  { minX: 8.42, maxX: 9.32, minZ: -28.9, maxZ: -26.8 },
  { minX: 8.55, maxX: 16.0, minZ: -36.9, maxZ: -28.45 },
  // 3. 資源班教室／學習中心 後門通道（x=-7.09）、前門通道（x=7.34）與 16m 寬敞室內完整活動區（輸入通關密語解鎖後才可由走廊進入！）
  { minX: -7.52, maxX: -6.66, minZ: -28.9, maxZ: -26.8, isResourceRoom: true },
  { minX: 6.90, maxX: 7.72, minZ: -28.9, maxZ: -26.8, isResourceRoom: true },
  { minX: -7.58, maxX: 7.68, minZ: -36.95, maxZ: -28.45, isResourceRoom: true }
];

function snapToFloor5Zones(pos, allowResourceRoom = true) {
  const canUseRes = allowResourceRoom || pos.z < -28.1;
  for (const z of FLOOR5_WALKABLE_ZONES) {
    if (z.isResourceRoom && !canUseRes) continue;
    if (pos.x >= z.minX && pos.x <= z.maxX && pos.z >= z.minZ && pos.z <= z.maxZ) {
      return;
    }
  }
  let bestX = pos.x;
  let bestZ = pos.z;
  let bestDistSq = Infinity;
  for (const z of FLOOR5_WALKABLE_ZONES) {
    if (z.isResourceRoom && !canUseRes) continue;
    const cx = Math.max(z.minX, Math.min(z.maxX, pos.x));
    const cz = Math.max(z.minZ, Math.min(z.maxZ, pos.z));
    const dSq = (cx - pos.x) ** 2 + (cz - pos.z) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }
  pos.x = bestX;
  pos.z = bestZ;
}

export function clampToFloor5Network(pos, allowResourceRoom = true, allowTatami = false) {
  snapToFloor5Zones(pos, allowResourceRoom);

  // 在 5F 多功能討論室室內（x ∈ [8.0, 16.7], z < -28.45）時，避開 4 張六角桌椅與窗邊長桌（不影響東樓梯間！）
  if (pos.x >= 8.0 && pos.x <= 16.7 && pos.z < -28.45) {
    const rPlayer = 0.4;
    for (let iter = 0; iter < 2; iter++) {
      for (const tc of FLOOR5_DISCUSSION_ROOM.tableCircles) {
        const minDist = tc.r + rPlayer;
        const dx = pos.x - tc.cx;
        const dz = pos.z - tc.cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq) || 0.001;
          const push = (minDist - d) / d;
          pos.x += dx * push;
          pos.z += dz * push;
        }
      }
      for (const b of FLOOR5_DISCUSSION_ROOM.extraBoxes) {
        const minX = b.minX - rPlayer;
        const maxX = b.maxX + rPlayer;
        const minZ = b.minZ - rPlayer;
        const maxZ = b.maxZ + rPlayer;
        if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
          const pL = pos.x - minX;
          const pR = maxX - pos.x;
          const pT = pos.z - minZ;
          const pB = maxZ - pos.z;
          const m = Math.min(pL, pR, pT, pB);
          if (m === pL) pos.x = minX;
          else if (m === pR) pos.x = maxX;
          else if (m === pT) pos.z = minZ;
          else pos.z = maxZ;
        }
      }
      snapToFloor5Zones(pos);
    }
  }

  // 在 5F 資源班教室／學習中心室內（x ∈ [-8.0, 8.0], z < -28.45）時，避開沙發、玻璃隔間、U 型桌與辦公桌（不影響西樓梯間！）
  if (pos.x >= -8.0 && pos.x < 8.0 && pos.z < -28.45) {
    const rPlayer = 0.35;
    for (let iter = 0; iter < 2; iter++) {
      for (const b of FLOOR5_RESOURCE_ROOM.furnitureBoxes) {
        if (b.isTatamiInterior && allowTatami) continue;
        const minX = b.minX - rPlayer;
        const maxX = b.maxX + rPlayer;
        const minZ = b.minZ - rPlayer;
        const maxZ = b.maxZ + rPlayer;
        if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
          const pL = pos.x - minX;
          const pR = maxX - pos.x;
          const pT = pos.z - minZ;
          const pB = maxZ - pos.z;
          const m = Math.min(pL, pR, pT, pB);
          if (m === pL) pos.x = minX;
          else if (m === pR) pos.x = maxX;
          else if (m === pT) pos.z = minZ;
          else pos.z = maxZ;
        }
      }
      snapToFloor5Zones(pos);
    }
  }
}

// 3F~4F 莊敬樓陽台走廊（含西／東樓梯間左側敞開鐵門入口，可直接走進去上下樓！）
const UPPER_CORRIDOR_STAIR_ZONES = [
  { minX: -27.7, maxX: 40.8, minZ: -27.15, maxZ: -25.55 },
  { minX: -11.15, maxX: -9.85, minZ: -28.4, maxZ: -27.0 },
  { minX: 16.95, maxX: 18.25, minZ: -28.4, maxZ: -27.0 }
];

export function clampToUpperCorridor34(pos) {
  for (const z of UPPER_CORRIDOR_STAIR_ZONES) {
    if (pos.x >= z.minX && pos.x <= z.maxX && pos.z >= z.minZ && pos.z <= z.maxZ) return;
  }
  let bestX = pos.x, bestZ = pos.z, bestDistSq = Infinity;
  for (const z of UPPER_CORRIDOR_STAIR_ZONES) {
    const cx = Math.max(z.minX, Math.min(z.maxX, pos.x));
    const cz = Math.max(z.minZ, Math.min(z.maxZ, pos.z));
    const dSq = (cx - pos.x) ** 2 + (cz - pos.z) ** 2;
    if (dSq < bestDistSq) { bestDistSq = dSq; bestX = cx; bestZ = cz; }
  }
  pos.x = bestX;
  pos.z = bestZ;
}

export function getFloor5Elevation(x, z) {
  // 踏上討論室西側白板前木質講台（x ∈ [8.0, 9.55], z ∈ [-35.2, -30.2]）自動升高 +0.26m！
  if (x >= 8.0 && x <= 9.55 && z >= -35.2 && z <= -30.2) {
    return 14.8 + 0.26;
  }
  // 走進東北角解鎖後的「和室」榻榻米墊自動升高 +0.48m！
  if (x >= 5.6 && x <= 7.9 && z >= -37.7 && z <= -34.55) {
    return 14.8 + 0.48;
  }
  return 14.8;
}

// 校園建築碰撞盒（AABB: minX, maxX, minZ, maxZ, height）
// 注意：保留走道、中庭穿堂與警衛室入口通道暢通
export const BUILDING_COLLIDERS = [
  // 莊敬樓（北棟 5F：於西樓梯間 x ∈ [-11.4, -8.0] 與東樓梯間 x ∈ [16.7, 20.1] 鏤空，並僅於鐵門右側設封閉碰撞，左側敞開可直接走上樓梯！）
  { id: 'zhuangjing-w', name: '莊敬樓西段', minX: -28.0, maxX: -11.4, minZ: -38, maxZ: -28, height: 19 },
  { id: 'zhuangjing-m', name: '莊敬樓中段', minX: -8.0, maxX: 16.7, minZ: -38, maxZ: -28, height: 19 },
  { id: 'zhuangjing-e', name: '莊敬樓東段', minX: 20.1, maxX: 42.0, minZ: -38, maxZ: -28, height: 19 },
  { id: 'zj-wstair-gate-r', name: '西樓梯間右側固定鐵柵', minX: -9.45, maxX: -8.0, minZ: -28.15, maxZ: -27.75, height: 3.2 },
  { id: 'zj-estair-gate-r', name: '東樓梯間右側固定鐵柵', minX: 18.65, maxX: 20.1, minZ: -28.15, maxZ: -27.75, height: 3.2 },
  { id: 'east-track-retaining', name: '操場東側民族路擋土牆', minX: 75.5, maxX: 76.4, minZ: -101, maxZ: -38.0, height: 1.6 },
  // 自強樓（西棟 3F：底層架空 +2.4m，北段完整封閉藏有室內連通樓梯通自強 1F 平台 2.4m 與自強 2F 5.6m！）
  { id: 'ziqiang-n-w', name: '自強樓北段西側', minX: -39, maxX: -31.8, minZ: -24.5, maxZ: -5, height: 12.5 },
  { id: 'ziqiang-n-e', name: '自強樓北段東側', minX: -31.8, maxX: -28, minZ: -24.5, maxZ: -5, height: 12.5 },
  { id: 'ziqiang-s', name: '自強樓南段', minX: -39, maxX: -29, minZ: 1, maxZ: 22, height: 12.5 },
  // 自強樓 1F 中庭樓梯（朝向梅花廣場！）與南側籃球場旁樓梯側面實體碰撞（禁止從側面穿入階梯！）
  { id: 'zq-1f-north-stair-body', name: '自強樓1F中庭樓梯實體', minX: -25.9, maxX: -22.25, minZ: -11.52, maxZ: -9.48, height: 2.5 },
  { id: 'zq-1f-south-stair-body', name: '自強樓1F南側樓梯實體', minX: -26.5, maxX: -22.85, minZ: 22.15, maxZ: 23.85, height: 2.5 },
  // 自強樓南端封實隔牆（對應 1F 平台西側封牆，西側樓梯口 pad1F 仍可由南側自由進入！）
  { id: 'zq-south-1f-wall', name: '自強樓南端封實牆', minX: -28.96, maxX: -28.65, minZ: 22.0, maxZ: 24.4, height: 5.6 },
  // 自強樓穿堂樓梯南北兩側護緣與圖書館西側高低差擋土緣（避免由側面穿入階梯／高台水泥！）
  { id: 'zq-stair-side-n', name: '自強樓梯北側護緣', minX: -41.5, maxX: -39.0, minZ: -5.15, maxZ: -4.85, height: 1.2 },
  { id: 'zq-stair-side-s', name: '自強樓梯南側護緣', minX: -41.5, maxX: -39.0, minZ: 0.85, maxZ: 1.15, height: 1.2 },
  { id: 'lib-west-curb', name: '圖書館南側高低差擋土緣', minX: -45.25, maxX: -44.75, minZ: 45.0, maxZ: 49.6, height: 1.4 },
  // 戶外斜坡西側低護牆（防止由上方轉角平台側落至下層工廠區）
  { id: 'ramp-west-guard', name: '戶外斜坡西側護牆', minX: -32.2, maxX: -31.7, minZ: -38.0, maxZ: -24.5, height: 1.5 },
  // 莊敬樓與自強樓交界處電梯井（位於走廊南側 z ∈ [-24.5, -20.9]，門朝北面對莊敬樓；西側留足寬度供 1F 步入上自強 1F 平台樓梯！）
  { id: 'elevator-shaft', name: '莊敬自強連通電梯井', minX: -28.25, maxX: -24.5, minZ: -24.5, maxZ: -20.9, height: 19.5 },
  // 敬業樓（南棟 4F：西側 x ∈ [-23.5, -17.5] 連通走廊；中央 x ∈ [0.5, 9.5] 留中央連通穿堂＋右側往上樓梯＋左側廁所；最東端 x ∈ [29.5, 34.0] 設上樓樓梯！）
  { id: 'jingye-w', name: '敬業樓西側', minX: -26.5, maxX: -23.5, minZ: 24, maxZ: 34, height: 15.5 },
  { id: 'jingye-mid-w', name: '敬業樓中西段', minX: -17.5, maxX: 0.0, minZ: 24, maxZ: 34, height: 15.5 },
  { id: 'jingye-mid-stair-wall', name: '敬業樓1F中央樓梯側牆', minX: 2.48, maxX: 2.66, minZ: 25.0, maxZ: 34, height: 3.7 },
  { id: 'jingye-mid-stair-under', name: '敬業樓1F中央樓梯底封閉區', minX: 0.0, maxX: 2.66, minZ: 27.6, maxZ: 34, height: 3.7 },
  { id: 'jingye-mid-toilet', name: '敬業樓1F中央左側廁所與磚柱', minX: 5.95, maxX: 9.5, minZ: 24.35, maxZ: 34, height: 3.7 },
  { id: 'jingye-mid-e', name: '敬業樓中東段', minX: 9.5, maxX: 29.5, minZ: 24, maxZ: 34, height: 15.5 },
  { id: 'jingye-east-n-parapet', name: '敬業樓東端樓梯北側矮牆', minX: 29.5, maxX: 33.8, minZ: 23.85, maxZ: 24.35, height: 1.2 },
  { id: 'jingye-east-s-under', name: '敬業樓東端樓梯底封閉區', minX: 29.5, maxX: 34.0, minZ: 27.8, maxZ: 34, height: 3.7 },
  // 司令台（中庭）、操場司令台與 L 型水泥觀景台階梯看台（沿莊敬樓北緣延伸至司令台，並續接東側看台！）
  { id: 'stage', name: '中庭司令台', minX: -2, maxX: 14, minZ: -24.5, maxZ: -20, height: 4.5 },
  { id: 'track-bleacher-w', name: '莊敬樓北側L型水泥階梯看台', minX: -24.5, maxX: 8.4, minZ: -41.4, maxZ: -38.0, height: 2.2 },
  { id: 'track-bleacher-corner', name: 'L型水泥階梯轉角看台', minX: 7.2, maxX: 10.8, minZ: -43.5, maxZ: -39.6, height: 2.2 },
  { id: 'track-stage', name: '操場司令台', minX: 8, maxX: 17, minZ: -49.5, maxZ: -43.5, height: 4.5 },
  { id: 'track-bleacher', name: '操場水泥觀景台階梯', minX: 18, maxX: 29, minZ: -57, maxZ: -50, height: 3.5 },
  { id: 'track-tower', name: '操場東側高塔柱', minX: 35.2, maxX: 36.8, minZ: -70.8, maxZ: -69.2, height: 16 },
  // 莊敬樓與新行政大樓間封閉圍牆（禁止由兩棟中間穿入操場）
  { id: 'zj-admin-wall', name: '莊敬樓與新行政大樓間封閉圍牆', minX: 41.8, maxX: 48.2, minZ: -28.6, maxZ: -27.4, height: 3.5 },
  { id: 'zj-east-track-wall', name: '莊敬樓東側往操場隔斷圍牆', minX: 42.0, maxX: 76.2, minZ: -38.6, maxZ: -37.5, height: 3.0 },
  // 東側中庭「還我河山」精神照壁
  { id: 'spirit-wall', name: '還我河山精神照壁', minX: 41.6, maxX: 42.8, minZ: 6.2, maxZ: 16.8, height: 3.8 },
  // 新行政大樓（東棟 3F，中間留開放大廳穿堂 z ∈ [-8, 0]；南端 z=24.8 與學生活動中心／體育館 z=26.8 間留出一條約一人可通行的空隙！）
  { id: 'admin-n', name: '新行政大樓北段', minX: 48, maxX: 62, minZ: -28, maxZ: -8, height: 13 },
  { id: 'admin-s', name: '新行政大樓南段', minX: 48, maxX: 62, minZ: 0, maxZ: 24.8, height: 13 },
  // 學生活動中心／體育館（北緣 z=26.8，與新行政大樓間保留單人可穿過之 2m 縫隙通道！）與沿街紅磚圍牆
  { id: 'activity', name: '學生活動中心', minX: 46, maxX: 68, minZ: 26.8, maxZ: 46, height: 13 },
  { id: 'act-wall-s', name: '學生活動中心南側紅磚圍牆', minX: 40.9, maxX: 75.85, minZ: 47.85, maxZ: 48.55, height: 1.5 },
  { id: 'act-wall-e', name: '學生活動中心東側紅磚圍牆', minX: 75.15, maxX: 75.85, minZ: 25.9, maxZ: 48.45, height: 1.5 },
  // 治平路沿街白瓷磚圍牆與入口柱（保留警衛室入口 x ∈ [-15, -9.5] 與側門 x ∈ [30, 40] 暢通）
  { id: 'zhiping-wall-w', name: '治平路西段圍牆與入口柱', minX: -30.0, maxX: -15.1, minZ: 47.75, maxZ: 48.65, height: 2.6 },
  { id: 'zhiping-wall-m', name: '治平路中段圍牆與側門西柱', minX: -2.5, maxX: 30.0, minZ: 47.8, maxZ: 48.65, height: 2.6 },
  { id: 'side-gate-pillar-e', name: '側門東側白柱', minX: 40.0, maxX: 41.1, minZ: 47.65, maxZ: 48.75, height: 3.0 },
  // 警衛室（機車停車棚左側）
  { id: 'guardhouse', name: '警衛室', minX: -9.5, maxX: -4.2, minZ: 43.2, maxZ: 47.6, height: 3.4 },
  // 海洋圖書館（4F）與玻璃圓塔
  { id: 'library', name: '海洋圖書館', minX: -45, maxX: -28, minZ: 32, maxZ: 45, height: 15.5 },
  { id: 'library-tower', name: '海洋圖書館玻璃樓梯塔', minX: -31.2, maxX: -25.6, minZ: 40.4, maxZ: 46.0, height: 15.8 },
  // 實習工廠、靠海建築與海堤圍牆（綜合體育館與綜合實習大樓保留 9m 寬敞通道，不黏連）
  { id: 'food-factory', name: '水產食品科工廠', minX: -74, maxX: -56, minZ: 20, maxZ: 46, height: 11 },
  { id: 'engine-factory', name: '輪機科工廠', minX: -76, maxX: -54, minZ: -4, maxZ: 14, height: 10 },
  { id: 'nav-factory', name: '航海科工廠', minX: -76, maxX: -54, minZ: -26, maxZ: -10, height: 10.5 },
  { id: 'gym', name: '綜合體育館', minX: -76, maxX: -55, minZ: -51, maxZ: -32, height: 14 },
  { id: 'seawall-gym-n', name: '體育館北側海堤圍牆', minX: -97.0, maxX: -51.5, minZ: -55.3, maxZ: -53.8, height: 3.0 },
  { id: 'practice-bldg', name: '綜合實習大樓', minX: -46, maxX: -33, minZ: -54.5, maxZ: -44.5, height: 18.5 },
  { id: 'dorm', name: '學生宿舍', minX: -91, maxX: -80, minZ: -16, maxZ: -2, height: 11.5 },
  { id: 'aqua-factory', name: '水產養殖科工廠', minX: -91, maxX: -80, minZ: -36, maxZ: -20, height: 11 },
  { id: 'auto-factory', name: '汽車教學實習大樓', minX: 30, maxX: 54, minZ: -101, maxZ: -86, height: 14 },
  // 治平路南側建築、斜坡護牆、沙灘排球場圍網與相對論公園入口矮牆
  { id: 'pool-building', name: '澎水游泳池', minX: -46, maxX: 8, minZ: 64, maxZ: 86, height: 8.5 },
  { id: 'principal-dorm', name: '校長宿舍', minX: 11, maxX: 21, minZ: 74, maxZ: 84, height: 7.5 },
  { id: 'special-ed', name: '特教大樓', minX: 23, maxX: 38.5, minZ: 64, maxZ: 83, height: 12.5 },
  { id: 'sped-ramp-wall-e', name: '特教大樓斜坡東側護牆', minX: 42.3, maxX: 42.65, minZ: 61.5, maxZ: 76.8, height: 1.5 },
  { id: 'bv-fence-n', name: '沙灘排球場北側圍網', minX: 43.3, maxX: 57.8, minZ: 74.15, maxZ: 74.5, height: 3.5 },
  { id: 'bv-fence-s', name: '沙灘排球場南側圍網', minX: 43.3, maxX: 57.8, minZ: 86.5, maxZ: 86.85, height: 3.5 },
  { id: 'bv-fence-e', name: '沙灘排球場東側圍網', minX: 57.55, maxX: 57.9, minZ: 74.3, maxZ: 86.7, height: 3.5 },
  { id: 'park-pebble-wall', name: '相對論公園波浪入口矮牆', minX: 70.0, maxX: 75.5, minZ: 62.8, maxZ: 68.5, height: 1.5 },
  // 校門主警衛室、正門雙柱與兩側水泥圍牆（民族路側，保留正門中段 11m 暢通）
  { id: 'main-guard', name: '大門警衛室', minX: 73.5, maxX: 77.5, minZ: -14.5, maxZ: -10.5, height: 3.5 },
  { id: 'main-gate-pillar-n', name: '校門北側磚柱', minX: 75.25, maxX: 76.75, minZ: -11.15, maxZ: -9.65, height: 5.2 },
  { id: 'main-gate-pillar-s', name: '校門南側磚柱', minX: 75.25, maxX: 76.75, minZ: 1.65, maxZ: 3.15, height: 5.2 },
  { id: 'east-gate-wall-n', name: '校門北側水泥圍牆', minX: 75.6, maxX: 76.4, minZ: -38.0, maxZ: -10.4, height: 2.3 },
  { id: 'east-gate-wall-s', name: '校門南側水泥圍牆', minX: 75.6, maxX: 76.4, minZ: 2.4, maxZ: 26.2, height: 2.3 }
];

// 可步行邊界（防止穿過西側與北側海堤圍牆掉入海中；操場西北側依實景採三角形斜邊海岸線！）
export const WORLD_BOUNDS = {
  minX: -95.6,
  maxX: 93,
  minZ: -99.8,
  maxZ: 89
};

// 操場西北側三角形斜邊海岸圍牆線：由 (-52, -55) 斜向延伸至 (+26, -101)
export function clampToCoastalBoundary(pos) {
  if (pos.z < -53.5 && pos.x < 27) {
    // 斜邊方程式：z >= -55 + (x - (-52)) * (-46 / 78) + 圍牆與人物半徑緩衝
    const minAllowedZ = -55 + ((pos.x + 52) * -46) / 78 + 1.35;
    if (pos.z < minAllowedZ) {
      pos.z = minAllowedZ;
    }
  }
}

// 18 個澎水特色景點（按 E 查看介紹並累計「校園足跡」）
export const LANDMARKS = [
  {
    id: 'guardhouse',
    name: '治平路警衛室與側門入口',
    category: '校園出入口',
    x: -12, z: 46,
    radius: 7,
    summary: '位於敬業樓南側、綠色屋頂機車停車棚左側的白色警衛室，是許多澎水師生每日上下學與通往游泳池、觀音亭的必經入口。',
    highlights: ['玩家起始探索點', '緊鄰機車停車棚與左前方大榕樹', '走出門即為治平路與澎水游泳池']
  },
  {
    id: 'pavilion',
    name: '敬業樓連通走廊與學務處入口',
    category: '校園通道',
    x: -20.5, z: 36,
    radius: 7,
    summary: '走進警衛室入口左前方的大樹旁即是通往中庭大梅花廣場的連通走廊；往右側機車停車棚前方則是進入敬業樓一樓學務處與教官室的主要大門。',
    highlights: ['左前方大樹旁連通走廊可直通中庭廣場', '機車停車棚正前方為學務處與教官室入口', '敬業樓三、四樓為航運管理科與門市服務科教室']
  },
  {
    id: 'plaza',
    name: '中庭大梅花廣場與司令台',
    category: '校園核心',
    x: 6, z: 0,
    radius: 13,
    summary: '被莊敬樓、自強樓與敬業樓環抱的ㄇ字型校園心臟！地面鋪設巨幅紅白梅花幾何圖騰，是全校朝會升旗、典禮與課餘打球的活力廣場。',
    highlights: ['空拍俯視最具辨識度的大梅花地坪', '北側司令台與中華民國國旗升旗台', '貼著敬業樓北側為整排相連的三座標準籃球場']
  },
  {
    id: 'zhuangjing',
    name: '莊敬樓（教學大樓、員生社與連通電梯）',
    category: '教學大樓',
    x: 8, z: -25.5,
    radius: 9,
    summary: '樓高五層的主教學大樓，西側與自強樓相連處建築體內設有 1F~5F 電梯！一樓有員生社、餐廳與保健室，搭電梯直上五樓即可直達網路控制室、學習中心與觀海走廊。',
    highlights: ['西側與自強樓交界建築體內設有 1F~5F 電梯（按 E 搭乘）', '1F 員生社、餐廳、保健室與教師辦公室', '5F 網路控制室、學習中心、電腦教室與連續洗手槽走廊']
  },
  {
    id: 'ziqiang',
    name: '自強樓（行政處室核心與下層工廠樓梯）',
    category: '行政與教學',
    x: -26, z: -2,
    radius: 8,
    summary: '座落中庭西側的三層白瓷磚校舍，搭配海洋藍屋簷與屋頂太陽能板，集結校長室、教務處、總務處、實習處等重要行政單位；中段穿堂設有往下樓梯直通下層輪機、航海實習工廠區。',
    highlights: ['1F 總務處、主計室、人事室、航一／航二', '2F 校長室、教務處、秘書室、實習處、校友室', '穿堂設有往下階梯與扶手，直通西側輪機與航海科工廠']
  },
  {
    id: 'new-admin',
    name: '新行政大樓',
    category: '行政大樓',
    x: 45, z: -4,
    radius: 9,
    summary: '面向民族路正門的現代化新行政大樓，一樓採開闊柱廊設計，門廊高掛「國立澎湖高級海事水產職業學校」校名，呈現簡約大氣的校園門面。',
    highlights: ['115 學年度校門入口主門面', '淺灰米白格狀窗景現代立面', '一樓開放式柱廊穿堂連結前庭與中庭']
  },
  {
    id: 'main-gate',
    name: '民族路校門（澎湖海事大門）',
    category: '校園出入口',
    x: 75, z: -4,
    radius: 8,
    summary: '位於馬公市民族路 63 號的學校正門，咖啡色磁磚雙柱托起白色四連波浪拱形雨遮，古銅大門鑲嵌「澎・湖・海・事」與船錨舵輪校徽。',
    highlights: ['四連海浪拱形門廊造型', '對街即為澎湖縣政府', '門前設有網球場與機車停車棚']
  },
  {
    id: 'activity-center',
    name: '學生活動中心',
    category: '大型場館',
    x: 56, z: 27,
    radius: 9,
    summary: '位於校園東南角的指標性大禮堂，以淡薄荷綠與米白直向立面打造清爽海島氣息，屋頂鋪滿整片太陽能光電板，舉辦典禮、展演與社團活動。',
    highlights: ['屋頂大面積太陽能發電陣列', '外牆鑲有船錨校徽與金色字樣', '沿民族路與治平路為紅磚白柱矮牆']
  },
  {
    id: 'library',
    name: '海洋圖書館',
    category: '特色場館',
    x: -26, z: 39,
    radius: 8,
    summary: '樓高四層的海洋主題圖書館，白瓷磚搭配粉米色飾條與醒目的弧形玻璃帷幕塔，收藏豐富海事水產專業書籍，窗外更可遠眺澎湖海景。',
    highlights: ['弧形玻璃帷幕樓梯塔', '豐富海洋文化與專業藏書', '鄰近警衛室入口與敬業樓連通走廊']
  },
  {
    id: 'nav-factory',
    name: '航海科實習工廠',
    category: '實習工廠區',
    x: -51, z: -18,
    radius: 8,
    summary: '培育未來商船船副與海事專才的實習基地！建築屋頂設有宛如駕駛台的觀測艙與雷達天線，提供航海儀器、操船模擬與繩結海事訓練。',
    highlights: ['海事群核心專業科別', '雷達與航海駕駛模擬實作', '直面澎湖海灣，海風相伴']
  },
  {
    id: 'engine-factory',
    name: '輪機科實習工廠',
    category: '實習工廠區',
    x: -51, z: 5,
    radius: 8,
    summary: '負責船用主機、發電機與機電管路維修訓練的輪機實習基地，培養馳騁各大洋的輪機工程師。',
    highlights: ['船舶動力與機電實務', '與航海科並列海事雙核心', '緊鄰水產食品科工廠']
  },
  {
    id: 'food-factory',
    name: '水產食品科工廠',
    category: '實習工廠區',
    x: -53, z: 32,
    radius: 8,
    summary: '結合澎湖豐富漁獲與食品檢驗烘焙技術的專業工廠，從水產加工、食品安全檢驗到特色海味產品研發一應俱全。',
    highlights: ['澎湖特色海味加工實作', '食品檢驗分析與烘焙技能', '屋頂同樣配備太陽能光電板']
  },
  {
    id: 'aqua-dorm',
    name: '水產養殖科工廠與學生宿舍',
    category: '實習與生活',
    x: -77, z: -18,
    radius: 9,
    summary: '坐擁第一排海景的校園西緣！北側為三層水產養殖科工廠與戶外養殖池，南側為照顧離島與遠道學子的學生宿舍。',
    highlights: ['戶外水產養殖循環池', '推窗即見澎湖蔚藍海面', '最接近觀音亭夕陽晚霞的位置']
  },
  {
    id: 'gym-practice',
    name: '綜合體育館與綜合實習大樓',
    category: '運動與實習',
    x: -49, z: -39,
    radius: 9,
    summary: '大型圓拱屋頂綜合體育館是全校室內球賽與體能舞台；東側五層綜合實習大樓則匯集漁業、餐飲管理、電子、資訊與自然科教室。',
    highlights: ['1F 漁業科、2F 餐飲管理科', '3F 電子科、4F 資訊科、5F 自然科', '室內外運動與實作無縫銜接']
  },
  {
    id: 'track',
    name: '臨海 PU 操場、觀景台階梯與汽車教學實習大樓',
    category: '運動與實習',
    x: 4, z: -53,
    radius: 11,
    summary: '緊貼三角形斜邊海岸線的無敵海景操場！42° 斜向紅色 PU 跑道一端靠近電梯旁通道，另一尖端直通雙圓拱頂「汽車教學實習大樓」，面對汽車大樓 11 點鐘方向還能遠眺重光半島上的媽祖神像！',
    highlights: ['操場司令台旁設有水泥觀景台階梯看台', '橢圓操場東北尖端為灰藍配色「汽車教學實習大樓」', '面對汽車大樓約 11 點鐘方向可遠眺海灣對岸媽祖神像']
  },
  {
    id: 'pool',
    name: '澎水游泳池',
    category: '運動場館',
    x: -18, z: 62,
    radius: 9,
    summary: '位於治平路南側的標準室外游泳池，以藍白磁磚、深藍遮陽網與小葉南洋杉圍繞，是海事學子磨練泳技與水域自救能力的關鍵場地。',
    highlights: ['治平路側寬大咖啡磁磚入口階梯', '標準藍白泳道與遮陽棚', '海事學校必備水域安全訓練場']
  },
  {
    id: 'special-ed',
    name: '特教大樓、無障礙斜坡與沙灘排球場',
    category: '特色教學',
    x: 34, z: 60.5,
    radius: 9,
    summary: '位於治平路南側的三層灰陶磁磚現代校舍，正面設有外露斜向階梯與深棕柱廊大門，左側（東側）則有寬敞無障礙斜坡可直達大樓側門；沿斜坡走到底左後方即緊鄰座落於相對論公園上的沙灘排球場！',
    highlights: ['灰褐細磚立面、深灰水平飾帶與外露階梯造型', '左側無障礙斜坡直通特教大樓側門', '斜坡走到底左後方即是相對論公園上的沙灘排球場']
  },
  {
    id: 'relativity-park',
    name: '相對論公園',
    category: '校園周邊',
    x: 60, z: 73,
    radius: 10,
    summary: '位於特教大樓右側（治平路與民族路西南角）的特色公園！入口有著鑲嵌紅馬賽克磚的波浪螺旋矮牆，草坪上立著鮮紅抽象雕塑與海風雕塑的老榕樹。',
    highlights: ['波浪螺旋洗石子入口地標', '草地上的鮮紅色抽象雕塑', '放學散步與欣賞街景的綠蔭秘境']
  }
];

// 115 學年度完整教室、處室與工廠資料（供「C 找教室」搜尋、樓層篩選與一鍵傳送）
export const CLASSROOMS = [
  // === 莊敬樓（北棟 5F）===
  { id: 'zj-elevator', name: '🛗 莊敬・自強連通電梯（可搭至 5F）', building: '莊敬樓', floor: '1F', dept: '校園設施', x: -26.5, z: -27.0, yaw: Math.PI },
  { id: 'skybridge-hub', name: '🪜 自強 2F ↔ 敬業 2F ／ 圖書館 3F 連通樓梯管道', building: '自強樓', floor: '2F', dept: '校園通道', x: -30.4, z: 25.2, yaw: Math.PI },
  { id: 'zj-1-club', name: '社團教室', building: '莊敬樓', floor: '1F', dept: '學生活動', x: -22, z: -26.5, yaw: 0 },
  { id: 'zj-1-auto3', name: '汽三（汽車科三年級）', building: '莊敬樓', floor: '1F', dept: '汽車科', x: -16, z: -26.5, yaw: 0 },
  { id: 'zj-1-auto2', name: '汽二（汽車科二年級）', building: '莊敬樓', floor: '1F', dept: '汽車科', x: -10, z: -26.5, yaw: 0 },
  { id: 'zj-1-coop', name: '員生社（合作社）', building: '莊敬樓', floor: '1F', dept: '生活服務', x: 0, z: -26.5, yaw: 0 },
  { id: 'zj-1-health', name: '保健室', building: '莊敬樓', floor: '1F', dept: '行政處室', x: 7, z: -26.5, yaw: 0 },
  { id: 'zj-1-auto1', name: '汽一（汽車科一年級）', building: '莊敬樓', floor: '1F', dept: '汽車科', x: 14, z: -26.5, yaw: 0 },
  { id: 'zj-1-cafeteria', name: '餐廳', building: '莊敬樓', floor: '1F', dept: '生活服務', x: 21, z: -26.5, yaw: 0 },
  { id: 'zj-1-to2', name: '教師辦公室(2)', building: '莊敬樓', floor: '1F', dept: '行政處室', x: 30, z: -26.5, yaw: 0 },
  { id: 'zj-1-to1', name: '教師辦公室(1)', building: '莊敬樓', floor: '1F', dept: '行政處室', x: 36, z: -26.5, yaw: 0 },

  { id: 'zj-2-math', name: '數字中心', building: '莊敬樓', floor: '2F', dept: '專科教室', x: -22, z: -26.5, yaw: 0 },
  { id: 'zj-2-me2a', name: '輪二甲（輪機科）', building: '莊敬樓', floor: '2F', dept: '輪機科', x: -16, z: -26.5, yaw: 0 },
  { id: 'zj-2-me2b', name: '輪二乙（輪機科）', building: '莊敬樓', floor: '2F', dept: '輪機科', x: -10, z: -26.5, yaw: 0 },
  { id: 'zj-2-me1a', name: '輪一甲（輪機科）', building: '莊敬樓', floor: '2F', dept: '輪機科', x: 0, z: -26.5, yaw: 0 },
  { id: 'zj-2-me1b', name: '輪一乙（輪機科）', building: '莊敬樓', floor: '2F', dept: '輪機科', x: 7, z: -26.5, yaw: 0 },
  { id: 'zj-2-me3b', name: '輪三乙（輪機科）', building: '莊敬樓', floor: '2F', dept: '輪機科', x: 14, z: -26.5, yaw: 0 },
  { id: 'zj-2-me3a', name: '輪三甲（輪機科）', building: '莊敬樓', floor: '2F', dept: '輪機科', x: 21, z: -26.5, yaw: 0 },
  { id: 'zj-2-ee1', name: '電一（電子科）', building: '莊敬樓', floor: '2F', dept: '電子科', x: 30, z: -26.5, yaw: 0 },
  { id: 'zj-2-cs1', name: '資一（資訊科）', building: '莊敬樓', floor: '2F', dept: '資訊科', x: 36, z: -26.5, yaw: 0 },

  { id: 'zj-3-sp', name: '特學教室', building: '莊敬樓', floor: '3F', dept: '專科教室', x: -22, z: -26.5, yaw: 0 },
  { id: 'zj-3-fd2a', name: '食二甲（水產食品科）', building: '莊敬樓', floor: '3F', dept: '水產食品科', x: -16, z: -26.5, yaw: 0 },
  { id: 'zj-3-fd2b', name: '食二乙（水產食品科）', building: '莊敬樓', floor: '3F', dept: '水產食品科', x: -10, z: -26.5, yaw: 0 },
  { id: 'zj-3-fd1a', name: '食一甲（水產食品科）', building: '莊敬樓', floor: '3F', dept: '水產食品科', x: 0, z: -26.5, yaw: 0 },
  { id: 'zj-3-fd1b', name: '食一乙（水產食品科）', building: '莊敬樓', floor: '3F', dept: '水產食品科', x: 7, z: -26.5, yaw: 0 },
  { id: 'zj-3-fd3b', name: '食三乙（水產食品科）', building: '莊敬樓', floor: '3F', dept: '水產食品科', x: 14, z: -26.5, yaw: 0 },
  { id: 'zj-3-fd3a', name: '食三甲（水產食品科）', building: '莊敬樓', floor: '3F', dept: '水產食品科', x: 21, z: -26.5, yaw: 0 },
  { id: 'zj-3-ee2', name: '電二（電子科）', building: '莊敬樓', floor: '3F', dept: '電子科', x: 30, z: -26.5, yaw: 0 },
  { id: 'zj-3-cs2', name: '資二（資訊科）', building: '莊敬樓', floor: '3F', dept: '資訊科', x: 36, z: -26.5, yaw: 0 },

  { id: 'zj-4-aq3', name: '養三（水產養殖科）', building: '莊敬樓', floor: '4F', dept: '水產養殖科', x: -22, z: -26.5, yaw: 0 },
  { id: 'zj-4-fb2a', name: '餐二甲（餐飲管理科）', building: '莊敬樓', floor: '4F', dept: '餐飲管理科', x: -16, z: -26.5, yaw: 0 },
  { id: 'zj-4-fb2b', name: '餐二乙（餐飲管理科）', building: '莊敬樓', floor: '4F', dept: '餐飲管理科', x: -10, z: -26.5, yaw: 0 },
  { id: 'zj-4-fb1a', name: '餐一甲（餐飲管理科）', building: '莊敬樓', floor: '4F', dept: '餐飲管理科', x: 0, z: -26.5, yaw: 0 },
  { id: 'zj-4-fb1b', name: '餐一乙（餐飲管理科）', building: '莊敬樓', floor: '4F', dept: '餐飲管理科', x: 7, z: -26.5, yaw: 0 },
  { id: 'zj-4-fb3b', name: '餐三乙（餐飲管理科）', building: '莊敬樓', floor: '4F', dept: '餐飲管理科', x: 14, z: -26.5, yaw: 0 },
  { id: 'zj-4-fb3a', name: '餐三甲（餐飲管理科）', building: '莊敬樓', floor: '4F', dept: '餐飲管理科', x: 21, z: -26.5, yaw: 0 },
  { id: 'zj-4-ee3', name: '電三（電子科）', building: '莊敬樓', floor: '4F', dept: '電子科', x: 30, z: -26.5, yaw: 0 },
  { id: 'zj-4-cs3', name: '資三（資訊科）', building: '莊敬樓', floor: '4F', dept: '資訊科', x: 36, z: -26.5, yaw: 0 },

  { id: 'zj-5-net', name: '網路控制室', building: '莊敬樓', floor: '5F', dept: '專科教室', x: -26.5, z: -26.2, yaw: 0 },
  { id: 'zj-5-spec', name: '專科教室', building: '莊敬樓', floor: '5F', dept: '專科教室', x: -20.4, z: -26.5, yaw: 0 },
  { id: 'zj-5-phys', name: '物理教室', building: '莊敬樓', floor: '5F', dept: '專科教室', x: -14.4, z: -26.5, yaw: 0 },
  { id: 'zj-5-learn', name: '🚪 學習中心／資源班教室（前後雙門可參觀！）', building: '莊敬樓', floor: '5F', dept: '專科教室', x: 7.34, z: -26.4, yaw: 0 },
  { id: 'zj-5-disc', name: '🚪 多功能討論室（可推門走入參觀！）', building: '莊敬樓', floor: '5F', dept: '專科教室', x: 8.85, z: -26.4, yaw: 0 },
  { id: 'zj-5-av', name: '多功能視聽室', building: '莊敬樓', floor: '5F', dept: '專科教室', x: 21, z: -26.5, yaw: 0 },
  { id: 'zj-5-comp', name: '電腦教室', building: '莊敬樓', floor: '5F', dept: '專科教室', x: 25, z: -26.5, yaw: 0 },

  // === 自強樓（西棟 3F）===
  { id: 'zq-1-bid', name: '開標室', building: '自強樓', floor: '1F', dept: '行政處室', x: -26.5, z: -20, yaw: Math.PI / 2 },
  { id: 'zq-1-acct', name: '主計室', building: '自強樓', floor: '1F', dept: '行政處室', x: -26.5, z: -15, yaw: Math.PI / 2 },
  { id: 'zq-1-ga', name: '總務處', building: '自強樓', floor: '1F', dept: '行政處室', x: -26.5, z: -9, yaw: Math.PI / 2 },
  { id: 'zq-1-hr', name: '人事室', building: '自強樓', floor: '1F', dept: '行政處室', x: -26.5, z: 3, yaw: Math.PI / 2 },
  { id: 'zq-1-nav2', name: '航二（航海科）', building: '自強樓', floor: '1F', dept: '航海科', x: -26.5, z: 10, yaw: Math.PI / 2 },
  { id: 'zq-1-nav1', name: '航一（航海科）', building: '自強樓', floor: '1F', dept: '航海科', x: -26.5, z: 17, yaw: Math.PI / 2 },

  { id: 'zq-2-print', name: '油印室', building: '自強樓', floor: '2F', dept: '行政處室', x: -26.5, z: -20, yaw: Math.PI / 2 },
  { id: 'zq-2-acad', name: '教務處', building: '自強樓', floor: '2F', dept: '行政處室', x: -26.5, z: -12, yaw: Math.PI / 2 },
  { id: 'zq-2-prin', name: '校長室', building: '自強樓', floor: '2F', dept: '行政處室', x: -26.5, z: -7, yaw: Math.PI / 2 },
  { id: 'zq-2-sec', name: '秘書室', building: '自強樓', floor: '2F', dept: '行政處室', x: -26.5, z: 3, yaw: Math.PI / 2 },
  { id: 'zq-2-alum', name: '校友室', building: '自強樓', floor: '2F', dept: '行政處室', x: -26.5, z: 10, yaw: Math.PI / 2 },
  { id: 'zq-2-prac', name: '實習處', building: '自強樓', floor: '2F', dept: '行政處室', x: -26.5, z: 17, yaw: Math.PI / 2 },

  // === 敬業樓（南棟 4F）===
  { id: 'jy-1-nav3', name: '航三（航海科）', building: '敬業樓', floor: '1F', dept: '航海科', x: -20, z: 22, yaw: Math.PI },
  { id: 'jy-1-rhythm', name: '韻律教室', building: '敬業樓', floor: '1F', dept: '專科教室', x: -11, z: 22, yaw: Math.PI },
  { id: 'jy-1-sa', name: '學務處', building: '敬業樓', floor: '1F', dept: '行政處室', x: 22, z: 37.5, yaw: 0 },
  { id: 'jy-1-mil', name: '教官室', building: '敬業樓', floor: '1F', dept: '行政處室', x: 24, z: 37.5, yaw: 0 },

  { id: 'jy-2-music', name: '音樂教室', building: '敬業樓', floor: '2F', dept: '專科教室', x: -20, z: 22, yaw: Math.PI },
  { id: 'jy-2-calm', name: '放心室', building: '敬業樓', floor: '2F', dept: '行政處室', x: -12, z: 22, yaw: Math.PI },
  { id: 'jy-2-coun', name: '輔導室', building: '敬業樓', floor: '2F', dept: '行政處室', x: -6, z: 22, yaw: Math.PI },
  { id: 'jy-2-conf', name: '國際視聽會議室', building: '敬業樓', floor: '2F', dept: '專科教室', x: 10, z: 22, yaw: Math.PI },
  { id: 'jy-2-nurse', name: '健康護理教室', building: '敬業樓', floor: '2F', dept: '專科教室', x: 18, z: 22, yaw: Math.PI },
  { id: 'jy-2-def', name: '全民國防教室', building: '敬業樓', floor: '2F', dept: '專科教室', x: 26, z: 22, yaw: Math.PI },

  { id: 'jy-3-ship2', name: '管二（航運管理科）', building: '敬業樓', floor: '3F', dept: '航運管理科', x: -18, z: 22, yaw: Math.PI },
  { id: 'jy-3-shipr', name: '航運教室', building: '敬業樓', floor: '3F', dept: '航運管理科', x: -10, z: 22, yaw: Math.PI },
  { id: 'jy-3-shipo', name: '航管科辦公室', building: '敬業樓', floor: '3F', dept: '航運管理科', x: 11, z: 22, yaw: Math.PI },
  { id: 'jy-3-ctrl', name: '控制室', building: '敬業樓', floor: '3F', dept: '航運管理科', x: 18, z: 22, yaw: Math.PI },
  { id: 'jy-3-shipc', name: '航管科電腦教室', building: '敬業樓', floor: '3F', dept: '航運管理科', x: 26, z: 22, yaw: Math.PI },

  { id: 'jy-4-ship3', name: '管三（航運管理科）', building: '敬業樓', floor: '4F', dept: '航運管理科', x: -18, z: 22, yaw: Math.PI },
  { id: 'jy-4-ret3', name: '門市服務三', building: '敬業樓', floor: '4F', dept: '門市服務科', x: -11, z: 22, yaw: Math.PI },
  { id: 'jy-4-ret2', name: '門市服務二', building: '敬業樓', floor: '4F', dept: '門市服務科', x: -5, z: 22, yaw: Math.PI },
  { id: 'jy-4-ship1', name: '管一（航運管理科）', building: '敬業樓', floor: '4F', dept: '航運管理科', x: 11, z: 22, yaw: Math.PI },
  { id: 'jy-4-shipres', name: '航管科研室', building: '敬業樓', floor: '4F', dept: '航運管理科', x: 18, z: 22, yaw: Math.PI },
  { id: 'jy-4-ret1', name: '門市服務一', building: '敬業樓', floor: '4F', dept: '門市服務科', x: 26, z: 22, yaw: Math.PI },

  // === 綜合實習大樓（5F）===
  { id: 'cp-1-fish', name: '漁業科教室（漁一～漁三）', building: '綜合實習大樓', floor: '1F', dept: '漁業科', x: -40, z: -41.5, yaw: 0 },
  { id: 'cp-2-fb', name: '餐飲管理科實習教室', building: '綜合實習大樓', floor: '2F', dept: '餐飲管理科', x: -40, z: -41.5, yaw: 0 },
  { id: 'cp-3-ee', name: '電子科實習教室', building: '綜合實習大樓', floor: '3F', dept: '電子科', x: -40, z: -41.5, yaw: 0 },
  { id: 'cp-4-cs', name: '資訊科實習教室', building: '綜合實習大樓', floor: '4F', dept: '資訊科', x: -40, z: -41.5, yaw: 0 },
  { id: 'cp-5-sci', name: '自然科教室', building: '綜合實習大樓', floor: '5F', dept: '專科教室', x: -40, z: -41.5, yaw: 0 },

  // === 實習工廠、場館與周邊 ===
  { id: 'fac-nav', name: '航海科工廠', building: '實習工廠區', floor: '1F', dept: '航海科', x: -51, z: -18, yaw: Math.PI / 2 },
  { id: 'fac-eng', name: '輪機科工廠', building: '實習工廠區', floor: '1F', dept: '輪機科', x: -51, z: 5, yaw: Math.PI / 2 },
  { id: 'fac-food', name: '水產食品科工廠', building: '實習工廠區', floor: '1F', dept: '水產食品科', x: -53, z: 32, yaw: Math.PI / 2 },
  { id: 'fac-aqua', name: '水產養殖科工廠（養一、養二與辦公室）', building: '實習工廠區', floor: '1F', dept: '水產養殖科', x: -77, z: -27, yaw: Math.PI / 2 },
  { id: 'fac-auto', name: '汽車教學實習大樓（汽車科工廠）', building: '實習工廠區', floor: '1F', dept: '汽車科', x: 26, z: -82, yaw: -0.6 },
  { id: 'bldg-gym', name: '綜合體育館', building: '運動場館', floor: '1F', dept: '運動設施', x: -49, z: -40, yaw: Math.PI / 2 },
  { id: 'bldg-track', name: '臨海 PU 操場與操場司令台', building: '運動場館', floor: '戶外', dept: '運動設施', x: 3, z: -53, yaw: 0.4 },
  { id: 'bldg-dorm', name: '學生宿舍', building: '生活設施', floor: '1F', dept: '生活服務', x: -77, z: -9, yaw: Math.PI / 2 },
  { id: 'bldg-lib', name: '海洋圖書館（1F~4F）', building: '海洋圖書館', floor: '1F', dept: '特色場館', x: -25, z: 39, yaw: Math.PI / 2 },
  { id: 'bldg-admin', name: '新行政大樓', building: '新行政大樓', floor: '1F', dept: '行政處室', x: 45, z: -4, yaw: -Math.PI / 2 },
  { id: 'bldg-act', name: '學生活動中心', building: '學生活動中心', floor: '1F', dept: '特色場館', x: 56, z: 27, yaw: Math.PI },
  { id: 'bldg-pool', name: '澎水游泳池', building: '治平路南側', floor: '戶外', dept: '運動設施', x: -18, z: 62, yaw: Math.PI },
  { id: 'bldg-sped', name: '特教大樓（綜職科 1F~3F／側門斜坡）', building: '治平路南側', floor: '1F', dept: '綜職科', x: 34, z: 59, yaw: Math.PI },
  { id: 'bldg-pdorm', name: '校長宿舍', building: '治平路南側', floor: '1F', dept: '生活服務', x: 16, z: 72, yaw: Math.PI },
  { id: 'bldg-park', name: '相對論公園', building: '校園周邊', floor: '戶外', dept: '周邊景點', x: 58, z: 72, yaw: Math.PI },
  { id: 'bldg-guard', name: '警衛室（起始入口）', building: '校園出入口', floor: '1F', dept: '出入口', x: -12, z: 48, yaw: 0 },
  { id: 'bldg-gate', name: '民族路正門（校門）', building: '校園出入口', floor: '1F', dept: '出入口', x: 75, z: -4, yaw: Math.PI / 2 }
];

// 校園友善 NPC（按 E 對話；僅顯示身分職稱，不加姓氏或名字）
export const NPCS = [
  {
    id: 'npc-guard',
    name: '警衛伯伯',
    role: '警衛室守衛',
    x: -10.5, z: 46.5, yaw: -0.35,
    shirtColor: '#2c4a70', pantsColor: '#1f2937', hairColor: '#5c6470',
    umbrellaColor: '#1d4ed8',
    lines: [
      '歡迎來到國立澎湖高級海事水產職業學校！',
      '這裡是側門的警衛室，過個馬路對面就是游泳池和特教大樓。',
      '進去左前方是通往中庭的連通走廊，右邊機車停車棚前面則是學務處跟教官室的門，逛校園注意安全，祝你玩得愉快！'
    ]
  },
  {
    id: 'npc-senior',
    name: '學姐',
    role: '校園導覽志工',
    x: -16.5, z: 36.5, yaw: 0.7,
    isStudent: true, gender: 'female',
    umbrellaColor: '#7c3aed',
    lines: [
      '嗨！你看我們澎水的紫色運動服加上左胸倒三角校徽，是不是很有特色？',
      '如果想快速前往某個地點，可以開啟教室名單或點選地圖，也可以使用導航功能帶著你走路線喔！'
    ]
  },
  {
    id: 'npc-librarian',
    name: '圖書館館員',
    role: '海洋圖書館',
    x: -26.5, z: 39.5, yaw: 1.4,
    shirtColor: '#e07a5f', pantsColor: '#3d405b', hairColor: '#2b2d42',
    umbrellaColor: '#0ea5e9',
    lines: [
      '歡迎來到海洋圖書館！',
      '這裡除了許多書籍，還有國軍招募站的攤位呢！'
    ]
  },
  {
    id: 'npc-nav-teacher',
    name: '航海科老師',
    role: '實習工廠區',
    x: -51.5, z: -17.5, yaw: 1.5,
    shirtColor: '#1e3a5f', pantsColor: '#334155', hairColor: '#1f2937',
    umbrellaColor: '#0284c7',
    lines: [
      '歡迎來到澎水實習工廠，我身後是航海科工廠，隔壁還有輪機科、水產食品科跟水產養殖科工廠。',
      '在澎水，我們不只在教室裡學理論，更會透過模擬駕駛台、船舶主機與水產加工實作，為未來走向藍海打下紮實基礎！'
    ]
  },
  {
    id: 'npc-coach',
    name: '體育老師',
    role: '臨海操場',
    x: 2, z: -52.5, yaw: 2.5,
    shirtColor: '#0f766e', pantsColor: '#1e293b', hairColor: '#111827',
    umbrellaColor: '#14b8a6',
    lines: [
      '這座操場可是全台灣數一數二的無敵海景跑道！',
      '往海的方向望過去，還能看到比自由女神還高的媽祖神像喔！',
      '天氣好時能看到波光粼粼的海面，到了傍晚更是欣賞西瀛晚霞的絕佳位置——可以切換不同天氣或時間看看。'
    ]
  },
  {
    id: 'npc-park-grandpa',
    name: '退休校友',
    role: '相對論公園',
    x: 62, z: 71, yaw: -0.9,
    shirtColor: '#d97706', pantsColor: '#4b5563', hairColor: '#cbd5e1',
    umbrellaColor: '#ea580c',
    lines: [
      '少年仔，逛到相對論公園來啦！這座公園就在特教大樓旁邊。'
    ]
  },
  // === 5F 學習中心／資源班教室 三位女老師 NPC（不加姓氏或名字，僅標示身份）===
  {
    id: 'npc-res-teacher-front',
    name: '資源班老師',
    role: '學習中心・前門辦公座',
    floor: 5,
    indoor: true,
    yOffset: 0.05,
    gender: 'female',
    hairStyle: 'straightLong',
    hairColor: '#1a181a',
    shirtColor: '#dc2626',
    pantsColor: '#18181b',
    isSkirt: false,
    x: 4.35, z: -29.25, yaw: -1.9,
    lines: [
      '歡迎來到5樓學習中心，這裡是資源班的上課與活動區域。',
      '你可以進去逛逛，裡面還有另外兩位老師喔！'
    ]
  },
  {
    id: 'npc-res-teacher-aisle',
    name: '資源班老師',
    role: '學習中心・走道側辦公座',
    floor: 5,
    indoor: true,
    yOffset: 0.05,
    gender: 'female',
    hairStyle: 'curlyLong',
    hairColor: '#6e4726',
    shirtColor: '#1f2937',
    pantsColor: '#6b7280',
    isSkirt: false,
    x: 3.72, z: -35.20, yaw: 2.35,
    lines: [
      '嗨，你好！我們平常除了上課外，也會和資源班的同學在這裡晤談，或協助提供各樣的特教資源和服務。',
      '旁邊是我們的和室，牆上還貼了喜氣洋洋的紅色春聯呢！'
    ]
  },
  {
    id: 'npc-res-teacher-window',
    name: '資源班老師',
    role: '學習中心・窗側辦公座',
    floor: 5,
    indoor: true,
    yOffset: 0.05,
    gender: 'female',
    hairStyle: 'shoulderLength',
    hairColor: '#3d2415',
    shirtColor: '#7c4d32',
    pantsColor: '#d9c8a9',
    isSkirt: true,
    x: 3.72, z: -36.85, yaw: 1.55,
    lines: [
      '我們隔壁還有一間上課教室，可以去參觀看看。',
      '對了！還可以去走廊上觀望5樓的風景，教室出去左前方可以看到麥當勞，右前方可以看到美麗的彩虹橋喔！'
    ]
  }
];

// 校園路線導航節點圖（Dijkstra 多樓層大路尋路；hidden: true 為內部防卡關轉折點，不顯示於下拉選單）
export const NAV_NODES = [
  // === 下拉選單可見目的地（依使用者指定順序排列）===
  { id: 'guard', name: '警衛室入口（起點）', x: -12, z: 48, floor: 1 },
  { id: 'learning-center', name: '學習中心（資源班）', x: 6.75, z: -30.8, floor: 5, tight: true },
  { id: 'counseling-office', name: '輔導室', x: -11.5, z: 25.5, floor: 2, yHint: 3.7, tight: true },
  { id: 'student-affairs', name: '學務處', x: 22.0, z: 36.6, floor: 1 },
  { id: 'academic-affairs', name: '教務處', x: -26.8, z: -12.0, floor: 2, yHint: 5.6, tight: true },
  { id: 'library', name: '海洋圖書館前', x: -25.2, z: 38.2, floor: 1 },
  { id: 'jy-pass', name: '敬業樓連通走廊', x: -20.5, z: 29.0, floor: 1 },
  { id: 'plaza-c', name: '中庭梅花廣場', x: 6.0, z: 0.0, floor: 1 },
  { id: 'zj-w', name: '莊敬樓電梯前', x: -26.5, z: -26.4, floor: 1, tight: true },
  { id: 'zj-ramp-end', name: '戶外斜坡北端（接弧形樓梯）', x: -29.9, z: -38.0, floor: 1, tight: true },
  { id: 'zj-track-ramp', name: '弧形往下樓梯出口（操場）', x: -26.2, z: -44.2, floor: 1, tight: true },
  { id: 'zq-pass', name: '自強樓穿堂', x: -34.0, z: -2.0, floor: 1 },
  { id: 'main-gate', name: '民族路正門（校門）', x: 75.0, z: -4.0, floor: 1 },
  { id: 'act-n', name: '學生活動中心前', x: 41.5, z: 27.0, floor: 1 },
  { id: 'side-gate', name: '側門車道', x: 35.0, z: 48.0, floor: 1 },
  { id: 'road-sped', name: '治平路（特教大樓前）', x: 26.0, z: 55.0, floor: 1 },
  { id: 'park-c', name: '相對論公園草坪', x: 60.0, z: 71.0, floor: 1 },
  { id: 'fac-lane-s', name: '實習工廠（水產食品）', x: -49.0, z: 28.0, floor: 1 },
  { id: 'fac-lane-m', name: '實習工廠（輪機）', x: -49.0, z: -2.0, floor: 1 },
  { id: 'fac-lane-n', name: '實習工廠（航海）', x: -49.0, z: -18.0, floor: 1 },
  { id: 'gym-front', name: '綜合體育館／實習大樓', x: -49.5, z: -38.0, floor: 1 },
  { id: 'dorm-lane', name: '養殖工廠／學生宿舍', x: -78.0, z: -18.0, floor: 1 },
  { id: 'track-s', name: '操場', x: 4.0, z: -53.0, floor: 1 },
  { id: 'auto-front', name: '汽車教學實習大樓前', x: 26.0, z: -82.0, floor: 1 },

  // === 內部大路與避障轉折節點（hidden: true，確保全程走大路、完全避開樹木／車輛／球架／水槽／牆角）===
  // 警衛室北側＆敬業樓南側大通道（避開 (-15.5, 41.5) 榕樹與機車棚）
  { id: 'guard-n', name: '警衛室內側通道', x: -12.0, z: 38.5, floor: 1, hidden: true },
  { id: 'pavilion', name: '敬業樓連通走廊口', x: -20.5, z: 38.5, floor: 1, hidden: true },
  { id: 'jy-south-mid', name: '敬業樓中央穿堂南口', x: 4.3, z: 38.5, floor: 1, hidden: true },
  { id: 'jy-south-e', name: '學務處東側大道', x: 35.0, z: 38.5, floor: 1, hidden: true },
  { id: 'jy-center-pass', name: '敬業樓1F中央穿堂', x: 4.3, z: 29.0, floor: 1, hidden: true, tight: true },
  { id: 'jy-center-n', name: '敬業樓中央穿堂北口', x: 4.3, z: 23.0, floor: 1, hidden: true, tight: true },

  // 敬業樓 1F 中央折返樓梯 → 敬業樓 2F 北側走廊（通往輔導室）
  { id: 'jy-stair-entry', name: '敬業中央梯1F入口', x: 0.75, z: 23.4, floor: 1, hidden: true, tight: true },
  { id: 'jy-stair-1f', name: '敬業中央梯下段起點', x: 0.75, z: 25.3, floor: 1, yHint: 0.12, hidden: true, tight: true },
  { id: 'jy-stair-lw', name: '敬業中央梯1.5F西平台', x: 0.75, z: 31.8, floor: 1, yHint: 1.85, hidden: true, tight: true },
  { id: 'jy-stair-le', name: '敬業中央梯1.5F東平台', x: 1.80, z: 31.8, floor: 1, yHint: 1.85, hidden: true, tight: true },
  { id: 'jy-stair-2f', name: '敬業中央梯2F出口', x: 1.80, z: 25.5, floor: 2, yHint: 3.7, hidden: true, tight: true },

  // 中庭梅花廣場大路（靠左側自強樓直通莊敬電梯，避開樹木、籃球架、停車格汽車與升旗桿！）
  { id: 'plaza-sw', name: '梅花廣場西南角', x: -20.5, z: 13.5, floor: 1, hidden: true },
  { id: 'plaza-w-mid', name: '梅花廣場西側（靠自強樓）', x: -19.5, z: -2.0, floor: 1, hidden: true },
  { id: 'plaza-nw', name: '梅花廣場西北側', x: -21.0, z: -16.0, floor: 1, hidden: true },
  { id: 'zj-elev-gap-s', name: '莊敬電梯走廊入口南', x: -23.5, z: -20.5, floor: 1, hidden: true, tight: true },
  { id: 'zj-elev-gap-n', name: '莊敬電梯走廊入口北', x: -23.5, z: -26.4, floor: 1, hidden: true, tight: true },
  { id: 'plaza-s-mid', name: '梅花廣場南側大路', x: 4.3, z: 12.0, floor: 1, hidden: true },
  { id: 'plaza-se', name: '梅花廣場東南大路', x: 20.0, z: 3.8, floor: 1, hidden: true },
  { id: 'plaza-e-lane', name: '中庭東側主走道', x: 38.5, z: 3.8, floor: 1, hidden: true },
  { id: 'plaza-e-south', name: '活動中心西側主道', x: 37.5, z: 27.0, floor: 1, hidden: true },

  // 莊敬樓電梯外左轉 → 戶外斜坡 → 弧形樓梯 → 操場
  { id: 'zj-pass-entry', name: '電梯左轉戶外斜坡口', x: -29.9, z: -26.4, floor: 1, hidden: true, tight: true },
  { id: 'zj-arc-mid', name: '弧形樓梯中段', x: -28.6, z: -41.9, floor: 1, hidden: true, tight: true },
  { id: 'track-w', name: '操場西南彎道', x: -14.0, z: -50.5, floor: 1, hidden: true },

  // 莊敬樓 5F 電梯 → 5F 走廊 → 學習中心前門（室內）
  { id: 'zj-5f-elev', name: '莊敬樓5F電梯口', x: -26.5, z: -26.4, floor: 5, hidden: true, tight: true },
  { id: 'zj-5f-door-out', name: '學習中心前門走廊', x: 7.31, z: -26.4, floor: 5, hidden: true, tight: true },
  { id: 'zj-5f-door-in', name: '學習中心前門入口', x: 7.31, z: -29.1, floor: 5, hidden: true, tight: true },

  // 莊敬樓 2F / 3F / 4F 電梯口（供玩家從其他樓層「目前所在位置」自動搭電梯下 1F 或上 5F！）
  { id: 'zj-2f-elev', name: '莊敬樓2F電梯口', x: -26.5, z: -26.4, floor: 2, yHint: 3.7, hidden: true, tight: true },
  { id: 'zj-3f-elev', name: '莊敬樓3F電梯口', x: -26.5, z: -26.4, floor: 3, hidden: true, tight: true },
  { id: 'zj-4f-elev', name: '莊敬樓4F電梯口', x: -26.5, z: -26.4, floor: 4, hidden: true, tight: true },

  // 自強樓 1F 中庭樓梯 → 自強 1F 架高走廊 → 室內連通樓梯 → 莊敬 2F → 自強 2F（教務處）↔ 敬業 2F 連通空橋
  { id: 'zq-1f-nstair-foot', name: '自強中庭樓梯1F起點', x: -21.0, z: -10.5, floor: 1, yHint: 0.0, hidden: true, tight: true },
  { id: 'zq-1f-corridor-m', name: '自強1F架高走廊中段', x: -26.8, z: -10.5, floor: 1, yHint: 2.4, hidden: true, tight: true },
  { id: 'zq-1f-corridor-n', name: '自強1F走廊北端入口', x: -26.8, z: -18.9, floor: 1, yHint: 2.4, hidden: true, tight: true },
  { id: 'zq-1f-stair-w', name: '室內連通梯西側下口', x: -30.88, z: -18.9, floor: 1, yHint: 2.4, hidden: true, tight: true },
  { id: 'zj-2f-conn-w', name: '莊敬2F連通平台西', x: -30.88, z: -25.4, floor: 2, yHint: 3.7, hidden: true, tight: true },
  { id: 'zj-2f-conn-e', name: '莊敬2F連通平台東', x: -29.04, z: -25.4, floor: 2, yHint: 3.7, hidden: true, tight: true },
  { id: 'zq-2f-door-in', name: '自強2F室內梯上口', x: -29.04, z: -19.0, floor: 2, yHint: 5.6, hidden: true, tight: true },
  { id: 'zq-2f-corridor-n', name: '自強2F走廊北口', x: -26.8, z: -19.0, floor: 2, yHint: 5.6, hidden: true, tight: true },
  { id: 'zq-2f-hub-e', name: '自強2F走廊南樞紐', x: -26.8, z: 23.4, floor: 2, yHint: 5.6, hidden: true, tight: true },
  { id: 'zq-2f-hub-w', name: '自強2F空橋西轉角', x: -31.5, z: 23.4, floor: 2, yHint: 5.6, hidden: true, tight: true },
  { id: 'zq-2f-bridge-w', name: '自強敬業2F空橋西', x: -31.5, z: 25.5, floor: 2, yHint: 5.6, hidden: true, tight: true },
  { id: 'jy-2f-bridge-e', name: '自強敬業2F空橋東', x: -26.2, z: 25.5, floor: 2, yHint: 3.7, hidden: true, tight: true },

  // 新行政大樓穿堂與外圍治平路／民族路大路（避開路燈、照壁、長椅與圍牆）
  { id: 'admin-w', name: '新行政大樓西側', x: 45.2, z: -4.0, floor: 1, hidden: true },
  { id: 'admin-pass', name: '新行政大樓穿堂', x: 55.0, z: -4.0, floor: 1, hidden: true },
  { id: 'road-mid', name: '治平路（警衛室前）', x: -12.0, z: 55.0, floor: 1, hidden: true },
  { id: 'road-west', name: '治平路（工廠南口）', x: -49.0, z: 55.0, floor: 1, hidden: true },
  { id: 'road-side', name: '治平路（側門前）', x: 35.0, z: 55.0, floor: 1, hidden: true },
  { id: 'road-park', name: '治平路（相對論公園口）', x: 60.0, z: 55.0, floor: 1, hidden: true },
  { id: 'road-east', name: '治平路・民族路口', x: 83.0, z: 55.0, floor: 1, hidden: true },
  { id: 'minzu-gate', name: '民族路正門外側', x: 83.0, z: -4.0, floor: 1, hidden: true },

  // 西側實習工廠區大路（完全避開綜合實習大樓、航海工廠與海堤！）
  { id: 'fac-cross-e', name: '輪機航海間路口東', x: -49.0, z: -7.0, floor: 1, hidden: true },
  { id: 'fac-cross-w', name: '輪機航海間路口西', x: -78.0, z: -7.0, floor: 1, hidden: true },
  { id: 'gym-track-w', name: '實習大樓南側車道西', x: -49.5, z: -41.5, floor: 1, hidden: true },
  { id: 'gym-track-e', name: '實習大樓南側車道東', x: -34.0, z: -41.5, floor: 1, hidden: true }
];

export const NAV_EDGES = [
  // 1. 警衛室入口 ↔ 敬業樓連通走廊 / 海洋圖書館 / 學務處 / 治平路
  ['guard', 'guard-n'],
  ['guard', 'road-mid'],
  ['guard-n', 'pavilion'],
  ['guard-n', 'jy-south-mid'],
  ['pavilion', 'library'],
  ['pavilion', 'jy-pass'],
  ['jy-south-mid', 'student-affairs'],
  ['jy-south-mid', 'jy-center-pass'],
  ['student-affairs', 'jy-south-e'],
  ['jy-south-e', 'side-gate'],
  ['jy-south-e', 'plaza-e-south'],

  // 2. 敬業樓中央穿堂 ↔ 敬業樓 1F 中央折返樓梯 ↔ 2F 輔導室
  ['jy-center-pass', 'jy-center-n'],
  ['jy-center-n', 'jy-stair-entry'],
  ['jy-center-n', 'plaza-s-mid'],
  ['jy-stair-entry', 'jy-stair-1f'],
  ['jy-stair-1f', 'jy-stair-lw'],
  ['jy-stair-lw', 'jy-stair-le'],
  ['jy-stair-le', 'jy-stair-2f'],
  ['jy-stair-2f', 'counseling-office'],

  // 3. 敬業樓連通走廊 ↔ 梅花廣場（西側沿自強樓大路 / 中央 / 東側大路）
  ['jy-pass', 'plaza-sw'],
  ['plaza-sw', 'plaza-w-mid'],
  ['plaza-sw', 'plaza-s-mid'],
  ['plaza-s-mid', 'plaza-c'],
  ['plaza-w-mid', 'plaza-c'],
  ['plaza-w-mid', 'zq-pass'],
  ['plaza-w-mid', 'plaza-nw'],
  ['plaza-w-mid', 'zq-1f-nstair-foot'],
  ['plaza-nw', 'zq-1f-nstair-foot'],
  ['plaza-nw', 'zj-elev-gap-s'],
  ['zj-elev-gap-s', 'zj-elev-gap-n'],
  ['zj-elev-gap-n', 'zj-w'],

  // 3b. 自強樓 1F 中庭樓梯 ↔ 自強 1F 架高走廊 ↔ 室內連通樓梯 ↔ 莊敬 2F ↔ 自強 2F 教務處 ↔ 敬業 2F 空橋（輔導室）
  ['zq-1f-nstair-foot', 'zq-1f-corridor-m'],
  ['zq-1f-corridor-m', 'zq-1f-corridor-n'],
  ['zq-1f-corridor-n', 'zq-1f-stair-w'],
  ['zq-1f-stair-w', 'zj-2f-conn-w'],
  ['zj-2f-conn-w', 'zj-2f-conn-e'],
  ['zj-2f-elev', 'zj-2f-conn-e'],
  ['zj-2f-conn-e', 'zq-2f-door-in'],
  ['zq-2f-door-in', 'zq-2f-corridor-n'],
  ['zq-2f-corridor-n', 'academic-affairs'],
  ['academic-affairs', 'zq-2f-hub-e'],
  ['zq-2f-hub-e', 'zq-2f-hub-w'],
  ['zq-2f-hub-w', 'zq-2f-bridge-w'],
  ['zq-2f-bridge-w', 'jy-2f-bridge-e'],
  ['jy-2f-bridge-e', 'counseling-office'],

  // 4. 莊敬樓電梯前 ↔ 戶外斜坡 ↔ 弧形樓梯 ↔ 臨海操場 ↔ 汽車大樓
  ['zj-w', 'zj-pass-entry'],
  ['zj-pass-entry', 'zj-ramp-end'],
  ['zj-ramp-end', 'zj-arc-mid'],
  ['zj-arc-mid', 'zj-track-ramp'],
  ['zj-track-ramp', 'track-w'],
  ['track-w', 'track-s'],
  ['track-s', 'auto-front'],

  // 5. 莊敬樓電梯 1F ↔ 5F（自動帶我走模式統一搭乘電梯，不詢問！）↔ 學習中心（資源班）
  ['zj-w', 'zj-5f-elev', { weight: 8, action: 'elevator' }],
  ['zj-2f-elev', 'zj-w', { weight: 6, action: 'elevator' }],
  ['zj-2f-elev', 'zj-5f-elev', { weight: 6, action: 'elevator' }],
  ['zj-3f-elev', 'zj-w', { weight: 6, action: 'elevator' }],
  ['zj-3f-elev', 'zj-5f-elev', { weight: 6, action: 'elevator' }],
  ['zj-4f-elev', 'zj-w', { weight: 6, action: 'elevator' }],
  ['zj-4f-elev', 'zj-5f-elev', { weight: 6, action: 'elevator' }],
  ['zj-5f-elev', 'zj-5f-door-out'],
  ['zj-5f-door-out', 'zj-5f-door-in'],
  ['zj-5f-door-in', 'learning-center'],

  // 6. 中庭東側大路 ↔ 新行政大樓穿堂 ↔ 民族路正門 ↔ 學生活動中心
  ['plaza-c', 'plaza-se'],
  ['plaza-se', 'plaza-e-lane'],
  ['plaza-e-lane', 'admin-w'],
  ['plaza-e-lane', 'plaza-e-south'],
  ['plaza-e-south', 'act-n'],
  ['admin-w', 'admin-pass'],
  ['admin-pass', 'main-gate'],
  ['main-gate', 'minzu-gate'],
  ['minzu-gate', 'road-east'],

  // 7. 治平路大馬路 ↔ 警衛室 / 特教大樓 / 相對論公園 / 西側工廠南口（優先經梅花廣場→敬業樓連通道→警衛室→特教大樓前，不鑽縫隙！）
  ['road-mid', 'road-west'],
  ['road-west', 'fac-lane-s'],
  ['road-mid', 'road-sped'],
  ['road-sped', 'road-side'],
  ['road-side', 'side-gate', { weight: 95 }],
  ['road-side', 'road-park'],
  ['road-park', 'park-c'],
  ['road-park', 'road-east'],

  // 8. 自強樓穿堂 ↔ 西側實習工廠大道 ↔ 養殖宿舍 / 體育館 / 操場
  ['zq-pass', 'fac-lane-m'],
  ['fac-lane-s', 'fac-lane-m'],
  ['fac-lane-m', 'fac-cross-e'],
  ['fac-cross-e', 'fac-lane-n'],
  ['fac-cross-e', 'fac-cross-w'],
  ['fac-cross-w', 'dorm-lane'],
  ['fac-lane-n', 'gym-front'],
  ['gym-front', 'gym-track-w'],
  ['gym-track-w', 'gym-track-e'],
  ['gym-track-e', 'zj-track-ramp']
];
