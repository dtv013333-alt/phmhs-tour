import * as THREE from 'three';
import {
  SPAWN_POINT,
  ELEVATOR_CONFIG,
  SKYBRIDGE_STAIR_ACCESS,
  ZHUANGJING_STAIRWELLS,
  FLOOR5_DISCUSSION_ROOM,
  FLOOR5_RESOURCE_ROOM,
  SPED_ROOFTOP_DECK,
  getGroundHeight,
  clampToCoastalBoundary,
  clampToFloor2Network,
  getFloor2Elevation,
  clampToFloor5Network,
  getFloor5Elevation,
  resolveZhuangjingStairwell,
  resolveElev2FConnector,
  resolveZiqiang1FNetwork,
  resolveJingyeStairs,
  clampToUpperCorridor34,
  BUILDING_COLLIDERS,
  WORLD_BOUNDS,
  LANDMARKS,
  CLASSROOMS,
  NPCS,
  NAV_NODES
} from './campusData.js';
import {
  createVoxelCharacter,
  createFirstPersonHands,
  createNameplateSprite
} from './characterBuilder.js';
import { buildCampus } from './campusBuilder.js';
import { createWeatherSystem } from './weatherSystem.js';
import { createAudioSystem } from './audioSystem.js';
import { createNavigationSystem } from './navigationSystem.js';
import { createMinimapSystem } from './minimapSystem.js';
import { createFireworksSystem } from './fireworksSystem.js';

// =========================================================================
// 1. 裝置與畫質自動偵測 ＋ Three.js 場景、相機與渲染器初始化
// =========================================================================
function detectTouchDevice() {
  const ua = navigator.userAgent || '';
  const isMobileOrTabletUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const hasCoarsePrimary = Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches &&
    !window.matchMedia?.('(pointer: fine)')?.matches
  );
  return isMobileOrTabletUA || isIPadOS || hasCoarsePrimary;
}

const QUALITY_STORAGE_KEY = 'penghu_campus_quality_v1';
function detectDefaultQuality(isTouch) {
  try {
    const saved = localStorage.getItem(QUALITY_STORAGE_KEY);
    if (saved === 'lite' || saved === 'high') return saved;
  } catch (_) {}
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
  return (isTouch || lowCores || lowMem) ? 'lite' : 'high';
}

const initialTouchDevice = detectTouchDevice();
const initialQualityMode = detectDefaultQuality(initialTouchDevice);

const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.15, initialQualityMode === 'lite' ? 420 : 900);
const renderer = new THREE.WebGLRenderer({
  antialias: initialQualityMode !== 'lite',
  powerPreference: 'high-performance'
});
renderer.shadowMap.enabled = initialQualityMode !== 'lite';
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

let currentQualityMode = initialQualityMode;

function resizeViewport() {
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(container?.clientWidth || vv?.width || window.innerWidth || 1));
  const h = Math.max(1, Math.round(container?.clientHeight || vv?.height || window.innerHeight || 1));
  const aspect = w / h;
  const isLite = currentQualityMode === 'lite';
  const baseFov = 58;
  // 直向或接近正方形的平板／手機適度放寬垂直視角，避免畫面看起來像被放大裁切
  camera.fov = aspect < 1.45
    ? Math.min(78, Math.max(baseFov, baseFov + (1.45 - aspect) * 22))
    : baseFov;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(isLite ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
}

resizeViewport();
window.addEventListener('resize', resizeViewport);
window.addEventListener('orientationchange', () => {
  resizeViewport();
  setTimeout(resizeViewport, 120);
  setTimeout(resizeViewport, 320);
});
window.visualViewport?.addEventListener('resize', resizeViewport);
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

// =========================================================================
// 2. 建置澎水校園、即時天氣系統、導航與環境音效
// =========================================================================
const campus = buildCampus(scene);
const weather = createWeatherSystem(scene);
const audio = createAudioSystem();
const nav = createNavigationSystem(scene);
const fireworks = createFireworksSystem(scene, (isMain) => {
  if (gameState.started) audio.playFireworkPop(isMain);
});

// 建立所有 NPC（含名牌、專屬髮型／裙褲裝與樓層定位）
const npcEntities = NPCS.map(data => {
  const char = createVoxelCharacter({
    gender: data.gender || 'male',
    isStudent: Boolean(data.isStudent),
    shirtColor: data.shirtColor,
    pantsColor: data.pantsColor,
    hairColor: data.hairColor,
    hairStyle: data.hairStyle || 'default',
    isSkirt: Boolean(data.isSkirt),
    umbrellaColor: data.umbrellaColor || '#38bdf8'
  });
  const npcFloor = data.floor || 1;
  const npcY = npcFloor > 1
    ? (ELEVATOR_CONFIG.floorHeights[npcFloor] ?? 0) + (data.yOffset || 0)
    : getGroundHeight(data.x, data.z);
  char.root.position.set(data.x, npcY, data.z);
  char.root.rotation.y = data.yaw || 0;
  char.root.add(createNameplateSprite(data.name, data.role));
  scene.add(char.root);
  return { data, char, baseYaw: data.yaw || 0 };
});

// =========================================================================
// 3. 玩家角色與狀態（手機／平板自動預設觸控搖桿＋流暢模式，電腦自動預設鍵盤＋高畫質）
// =========================================================================
const gameState = {
  started: false,
  gender: 'female',
  viewMode: 'third', // 'third' | 'first'
  touchMode: initialTouchDevice,
  qualityMode: initialQualityMode, // 'lite' | 'high'
  hudCollapsed: window.innerWidth <= 760 || window.innerHeight <= 500,
  activeModal: null,
  activeNpc: null,
  npcLineIndex: 0,
  tourIndex: -1,
  visitedLandmarks: new Set(JSON.parse(localStorage.getItem('penghu_campus_footprints') || '[]'))
};

// 套用已儲存的足跡光環顏色
for (const id of gameState.visitedLandmarks) {
  campus.markLandmarkVisited(id);
}

let playerChar = null;
const playerPos = new THREE.Vector3(SPAWN_POINT.x, 0, SPAWN_POINT.z);
let playerFloor = 1; // 1 = 地面, 2~5 = 莊敬樓對應樓層陽台走廊
let floorBaseY = 0;
let activeStairState = null; // { type: 'zj' | 'elev-conn', y, floor, stair? }（真實步行樓梯間／2F 連通樓梯狀態）
let playerYaw = SPAWN_POINT.yaw;
let cameraYaw = SPAWN_POINT.yaw;
let cameraPitch = -0.22;
let cameraDist = 7.2;
let currentCamDist = 7.2;
let velY = 0;
let isGrounded = true;
let isCrouching = false;

// 第三人稱防穿牆／防穿透樓層射線工具（零額外記憶體配置）
const camRaycaster = new THREE.Raycaster();
const _camPivot = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camOrigin = new THREE.Vector3();
const _camSafePos = new THREE.Vector3();
const _camUp = new THREE.Vector3(0, 1, 0);

// 電梯搭乘動畫狀態機（三段式真實搭乘：詢問 → 外呼上下按鈕 → 開門進入車廂按樓層 → 關門運行抵達）
const elevRide = {
  active: false,
  phase: 'idle', // 'opening_in' | 'entering' | 'inside_panel' | 'closing' | 'moving' | 'opening_out' | 'exiting'
  callDir: 'up', // 'up' | 'down'
  fromFloor: 1,
  toFloor: 5,
  phaseStartMs: 0,
  startPos: new THREE.Vector3(),
  cabinY: 0,
  closingFloor: null,
  closingStartMs: 0,
  wasNearElevator: false,
  autoTargetFloor: null
};

// 第一人稱雙手（掛在相機上）
const fpHands = createFirstPersonHands();
camera.add(fpHands.group);
scene.add(camera);

function rebuildPlayerCharacter() {
  if (playerChar) {
    scene.remove(playerChar.root);
  }
  playerChar = createVoxelCharacter({
    gender: gameState.gender,
    isStudent: true,
    umbrellaColor: '#38bdf8'
  });
  playerChar.root.position.copy(playerPos);
  playerChar.root.rotation.y = playerYaw;
  playerChar.root.visible = gameState.viewMode === 'third';
  scene.add(playerChar.root);
  fpHands.group.visible = gameState.started && gameState.viewMode === 'first';
}
rebuildPlayerCharacter();

// =========================================================================
// 4. 小地圖與全校互動地圖
// =========================================================================
const minimapCanvas = document.getElementById('minimap-canvas');
const fullmapCanvas = document.getElementById('fullmap-canvas');
const minimap = createMinimapSystem(minimapCanvas, fullmapCanvas, (tx, tz, name, floor = 1, yaw = 0) => {
  const floorTag = floor > 1 ? `（${floor}F）` : '';
  teleportTo(tx, tz, yaw, `已傳送至「${name}」${floorTag}`, floor);
  closeAllModals();
});

// =========================================================================
// 5. DOM 參照與 UI 輔助
// =========================================================================
const elLanding = document.getElementById('landing-overlay');
const elHud = document.getElementById('hud');
const elHudTopLeft = document.getElementById('hud-topleft');
const elHudCollapseBtn = document.getElementById('hud-btn-collapse');
const elLandingWeather = document.getElementById('landing-weather-pill');
const elHudWeather = document.getElementById('hud-weather-line');
const elMenuWeather = document.getElementById('menu-weather-kicker');
const elHudLocation = document.getElementById('hud-location');
const elHudFootprint = document.getElementById('hud-footprint');
const elHudViewBadge = document.getElementById('hud-view-badge');
const elHudNavStatus = document.getElementById('hud-nav-status');
const elInteractPrompt = document.getElementById('interact-prompt');
const elInteractText = document.getElementById('interact-text');
const elToast = document.getElementById('toast-box');
const elKeybar = document.getElementById('keybar');
const elTouchControls = document.getElementById('touch-controls');
const elElevRideHud = document.getElementById('elevator-ride-hud');
const elElevHudDir = document.getElementById('elev-hud-dir');
const elElevHudFloor = document.getElementById('elev-hud-floor');

let toastTimer = null;
function showToast(msg, duration = 2600) {
  elToast.textContent = msg;
  elToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.add('hidden'), duration);
}

function updateWeatherUI() {
  const s = weather.getSummary();
  elLandingWeather.textContent = s.badgeText;
  elHudWeather.textContent = `${s.badgeText}｜${s.timeIcon} ${s.timeName}`;
  elMenuWeather.textContent = `國立澎湖高級海事水產職業學校｜${s.badgeText}`;

  // 同步選單內按鈕 active 樣式
  document.querySelectorAll('#weather-selector button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.weather === s.manualMode);
  });
  document.querySelectorAll('#time-selector button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.time === s.timeSetting);
  });
}

function updateFootprintUI() {
  elHudFootprint.textContent = `${gameState.visitedLandmarks.size} / ${LANDMARKS.length}`;
}
updateFootprintUI();

function updateViewUI() {
  elHudViewBadge.textContent = gameState.viewMode === 'third' ? '第三人稱' : '第一人稱';
  if (playerChar) playerChar.root.visible = gameState.viewMode === 'third';
  fpHands.group.visible = gameState.started && gameState.viewMode === 'first';
}

function updateTouchUI() {
  elTouchControls.classList.toggle('hidden', !gameState.touchMode);
  elKeybar.classList.toggle('hidden', gameState.touchMode);
}

function updateHudCollapseUI() {
  if (!elHudTopLeft || !elHudCollapseBtn) return;
  elHudTopLeft.classList.toggle('hud-collapsed', gameState.hudCollapsed);
  elHudCollapseBtn.textContent = gameState.hudCollapsed ? '▾ 資訊' : '▴';
  elHudCollapseBtn.setAttribute('aria-expanded', String(!gameState.hudCollapsed));
}
updateHudCollapseUI();

const elQualityBtn = document.getElementById('menu-btn-quality');
function applyQualityMode(mode, persist = false) {
  gameState.qualityMode = mode === 'lite' ? 'lite' : 'high';
  currentQualityMode = gameState.qualityMode;
  const isLite = gameState.qualityMode === 'lite';
  if (persist) {
    try { localStorage.setItem(QUALITY_STORAGE_KEY, gameState.qualityMode); } catch (_) {}
  }
  renderer.shadowMap.enabled = !isLite;
  renderer.shadowMap.needsUpdate = true;
  camera.far = isLite ? 420 : 900;
  resizeViewport();
  document.body.classList.toggle('perf-lite', isLite);
  weather.setLiteMode(isLite);
  campus.setPerformanceMode(isLite);
  if (elQualityBtn) {
    elQualityBtn.textContent = isLite ? '⚡ 畫質：流暢模式（省電順跑）' : '✨ 畫質：高畫質模式';
  }
}
applyQualityMode(gameState.qualityMode, false);

// 取得澎湖馬公即時天氣（每 10 分鐘自動更新一次）
weather.fetchLiveWeather(() => updateWeatherUI());
setInterval(() => weather.fetchLiveWeather(() => updateWeatherUI()), 10 * 60 * 1000);

// =========================================================================
// 6. Modal 與對話視窗控制
// =========================================================================
const modals = {
  menu: document.getElementById('modal-menu'),
  classrooms: document.getElementById('modal-classrooms'),
  map: document.getElementById('modal-map'),
  nav: document.getElementById('modal-nav'),
  spot: document.getElementById('modal-spot'),
  audio: document.getElementById('modal-audio'),
  elevator: document.getElementById('modal-elevator'),
  stairs: document.getElementById('modal-stairs'),
  gift: document.getElementById('modal-gift'),
  passphrase: document.getElementById('modal-passphrase'),
  washiAsk: document.getElementById('modal-washi-ask'),
  washiLock: document.getElementById('modal-washi-lock'),
  examIntro: document.getElementById('modal-exam-intro'),
  exam: document.getElementById('modal-exam'),
  gridPaper: document.getElementById('modal-grid-paper')
};
const elNpcBar = document.getElementById('modal-npc');

function openModal(name) {
  closeAllModals(false);
  if (modals[name]) {
    modals[name].classList.remove('hidden');
    gameState.activeModal = name;
    if (document.pointerLockElement) document.exitPointerLock();
    if (name === 'map') {
      minimap.renderFullMap(playerPos, playerYaw, gameState.visitedLandmarks, nav.getPath());
    }
    if (name === 'classrooms') {
      renderClassroomList();
      setTimeout(() => document.getElementById('classroom-search').focus(), 40);
    }
    if (name === 'passphrase') {
      setTimeout(() => document.getElementById('passphrase-input')?.focus(), 50);
    }
  }
}

function closeAllModals(closeNpc = true) {
  Object.values(modals).forEach(m => m.classList.add('hidden'));
  gameState.activeModal = null;
  resumeAutoWalkAfterUnlock = false;
  if (closeNpc) {
    elNpcBar.classList.add('hidden');
    gameState.activeNpc = null;
  }
}

document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => closeAllModals());
});
document.querySelectorAll('[data-open]').forEach(btn => {
  btn.addEventListener('click', () => openModal(btn.dataset.open));
});

// =========================================================================
// 7. 開場畫面事件（選擇人物、視角、出發）
// =========================================================================
document.querySelectorAll('[data-gender]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-gender]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    gameState.gender = btn.dataset.gender;
    rebuildPlayerCharacter();
  });
});

document.querySelectorAll('[data-view]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    gameState.viewMode = btn.dataset.view;
    updateViewUI();
  });
});

document.getElementById('btn-start-game').addEventListener('click', () => {
  gameState.started = true;
  elLanding.classList.add('hidden');
  elHud.classList.remove('hidden');
  resizeViewport();
  requestAnimationFrame(resizeViewport);
  audio.init();
  updateViewUI();
  updateTouchUI();
  updateHudCollapseUI();
  updateWeatherUI();
  showToast(
    gameState.touchMode
      ? '已從治平路警衛室出發！用左下搖桿移動、拖曳畫面環視校園'
      : '已從治平路警衛室出發！用 WASD 移動、拖曳畫面環視校園',
    3600
  );
});

document.getElementById('btn-fullscreen').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

// =========================================================================
// 8. 115 學年度找教室系統（搜尋＋樓層篩選＋一鍵傳送）
// =========================================================================
const elClassroomSearch = document.getElementById('classroom-search');
const elBuildingFilter = document.getElementById('classroom-building-filter');
const elFloorFilter = document.getElementById('classroom-floor-filter');
const elClassroomList = document.getElementById('classroom-list');
const elClassroomCount = document.getElementById('classroom-count');

function renderClassroomList() {
  const q = elClassroomSearch.value.trim().toLowerCase();
  const bldg = elBuildingFilter.value;
  const fl = elFloorFilter.value;

  const filtered = CLASSROOMS.filter(item => {
    if (bldg !== 'all' && item.building !== bldg) return false;
    if (fl !== 'all' && item.floor !== fl) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.building.toLowerCase().includes(q) ||
      item.dept.toLowerCase().includes(q) ||
      item.floor.toLowerCase().includes(q)
    );
  });

  elClassroomCount.textContent = `共找到 ${filtered.length} 個教室／處室／設施（點擊即可傳送至該棟門口）`;
  elClassroomList.innerHTML = '';

  for (const item of filtered) {
    const btn = document.createElement('button');
    btn.className = 'classroom-item';
    btn.innerHTML = `
      <div class="c-name">${item.name}</div>
      <div class="c-meta">${item.building}・${item.floor}｜${item.dept}</div>
    `;
    btn.addEventListener('click', () => {
      // 若為莊敬樓 2F~5F 教室，直接傳送到該樓層陽台走廊門口！
      const floorMatch = item.building === '莊敬樓' && /^([2-5])F$/.exec(item.floor);
      if (floorMatch) {
        const fNum = Number(floorMatch[1]);
        const clampedX = Math.max(ELEVATOR_CONFIG.balconyBounds.minX + 1, Math.min(ELEVATOR_CONFIG.balconyBounds.maxX - 1, item.x));
        teleportTo(clampedX, -26.2, 0, `已傳送至 莊敬樓 ${item.floor}「${item.name}」（西側可搭電梯上下樓）`, fNum);
      } else if (item.id === 'skybridge-hub') {
        teleportTo(item.x, item.z, item.yaw ?? Math.PI, `🪜 已抵達「${item.name}」（往左敬業樓 2F、往右斜梯上圖書館 3F）`, 2);
      } else {
        teleportTo(item.x, item.z, item.yaw ?? 0, `已前往 ${item.building} ${item.floor}「${item.name}」`, 1);
      }
      closeAllModals();
    });
    elClassroomList.appendChild(btn);
  }
}

elClassroomSearch.addEventListener('input', renderClassroomList);
elBuildingFilter.addEventListener('change', renderClassroomList);
elFloorFilter.addEventListener('change', renderClassroomList);

// =========================================================================
// 9. 校園路線導航（N）
// =========================================================================
const elNavStart = document.getElementById('nav-start-select');
const elNavEnd = document.getElementById('nav-end-select');
const selectableNavNodes = NAV_NODES.filter(n => !n.hidden);

elNavStart.innerHTML = `<option value="__current__">📍 目前所在位置</option>` +
  selectableNavNodes.map(n => `<option value="${n.id}">${n.name}</option>`).join('');
elNavEnd.innerHTML = selectableNavNodes.map(n => `<option value="${n.id}">${n.name}</option>`).join('');
elNavEnd.value = 'track-s';

// 自動帶路防卡住追蹤器
const autoWalkGuard = {
  stuckSec: 0,
  steerSide: 1,
  lastWpId: null,
  reset() {
    this.stuckSec = 0;
    this.lastWpId = null;
  }
};

function launchNavigation(autoWalk) {
  const startVal = elNavStart.value;
  const endVal = elNavEnd.value;
  let startFloor = playerFloor;
  const startParam = startVal === '__current__' ? playerPos : startVal;
  if (startVal !== '__current__') {
    const node = NAV_NODES.find(n => n.id === startVal);
    if (node) {
      startFloor = node.floor || 1;
      teleportTo(node.x, node.z, 0, null, startFloor);
    }
  }
  autoWalkGuard.reset();
  nav.startRoute(startParam, endVal, autoWalk, startFloor);
  elHudNavStatus.textContent = `🧭 前往：${nav.getTargetName()}`;
  elHudNavStatus.classList.remove('hidden');
  closeAllModals();
  showToast(
    autoWalk
      ? `開始自動帶路前往「${nav.getTargetName()}」（按移動鍵可隨時接手）`
      : `已繪製導航路線：${nav.getTargetName()}（跟提示自己走！）`
  );
}

document.getElementById('btn-nav-guide').addEventListener('click', () => launchNavigation(false));
document.getElementById('btn-nav-auto').addEventListener('click', () => launchNavigation(true));
document.getElementById('btn-nav-clear').addEventListener('click', () => {
  nav.clearRoute();
  elHudNavStatus.classList.add('hidden');
  closeAllModals();
  showToast('已清除導航路線');
});

// =========================================================================
// 10. 景點介紹、NPC 對話與設施輪巡導覽（E / F）
// =========================================================================
let nearbyTarget = null; // { type: 'npc' | 'landmark', data }

function openLandmarkCard(lm) {
  if (!gameState.visitedLandmarks.has(lm.id)) {
    gameState.visitedLandmarks.add(lm.id);
    localStorage.setItem('penghu_campus_footprints', JSON.stringify([...gameState.visitedLandmarks]));
    campus.markLandmarkVisited(lm.id);
    updateFootprintUI();
  }
  document.getElementById('spot-category').textContent = `澎水校園景點｜${lm.category}`;
  document.getElementById('spot-title').textContent = lm.name;
  document.getElementById('spot-summary').textContent = lm.summary;
  const ul = document.getElementById('spot-highlights');
  ul.innerHTML = lm.highlights.map(h => `<li>⚓ ${h}</li>`).join('');
  document.getElementById('spot-progress').textContent =
    `🐾 已收集校園足跡 ${gameState.visitedLandmarks.size} / ${LANDMARKS.length}`;
  openModal('spot');
}

function openNpcDialog(npcEntity) {
  closeAllModals(false);
  gameState.activeNpc = npcEntity;
  gameState.npcLineIndex = 0;
  renderNpcDialog();
  elNpcBar.classList.remove('hidden');
}

function renderNpcDialog() {
  const ent = gameState.activeNpc;
  if (!ent) return;
  const lines = ent.data.lines;
  document.getElementById('npc-name').textContent = ent.data.name;
  document.getElementById('npc-role').textContent = ent.data.role;
  document.getElementById('npc-text').textContent = lines[gameState.npcLineIndex];
  document.getElementById('npc-page').textContent = `${gameState.npcLineIndex + 1} / ${lines.length}`;
  document.getElementById('npc-next-btn').textContent =
    gameState.npcLineIndex < lines.length - 1 ? '下一句 →' : '謝謝！';
}

document.getElementById('npc-next-btn').addEventListener('click', () => {
  if (!gameState.activeNpc) return;
  if (gameState.npcLineIndex < gameState.activeNpc.data.lines.length - 1) {
    gameState.npcLineIndex++;
    renderNpcDialog();
  } else {
    elNpcBar.classList.add('hidden');
    gameState.activeNpc = null;
  }
});
document.getElementById('npc-close-btn').addEventListener('click', () => {
  elNpcBar.classList.add('hidden');
  gameState.activeNpc = null;
});

const elElevModal = document.getElementById('modal-elevator');
const elElevKicker = document.getElementById('elev-modal-kicker');
const elElevTitle = document.getElementById('elev-modal-title');
const elElevStepAsk = document.getElementById('elev-step-ask');
const elElevStepCall = document.getElementById('elev-step-call');
const elElevStepCabin = document.getElementById('elev-step-cabin');
const elBtnElevUp = document.getElementById('btn-elev-up');
const elBtnElevDown = document.getElementById('btn-elev-down');

function setElevatorStepUI(step) {
  elElevStepAsk.classList.toggle('hidden', step !== 'ask');
  elElevStepCall.classList.toggle('hidden', step !== 'call');
  elElevStepCabin.classList.toggle('hidden', step !== 'cabin');
  elElevModal.classList.toggle('cabin-mode', step === 'cabin');
  if (elElevKicker) {
    elElevKicker.classList.toggle('hidden', step === 'ask');
    elElevKicker.textContent = '莊敬樓電梯';
  }
}

// 階段一：抵達電梯門口，詢問是否搭乘電梯
function openElevatorPanel() {
  if (elevRide.active) return;
  elevRide.wasNearElevator = true;
  elElevTitle.textContent = '🛗 要搭乘電梯嗎？';
  document.getElementById('elev-ask-desc').textContent =
    `您已抵達莊敬樓電梯門口（目前位於 ${playerFloor}F），請問要搭乘電梯嗎？`;
  setElevatorStepUI('ask');
  openModal('elevator');
}

// 階段二：顯示門外牆壁呼叫按鈕（▲ 往上 / ▼ 往下）
function showElevatorCallStep() {
  elElevTitle.textContent = '🛗 呼叫電梯（請選擇方向）';
  document.getElementById('elev-call-floor').textContent = `${playerFloor}F`;
  elBtnElevUp.disabled = playerFloor >= 5;
  elBtnElevDown.disabled = playerFloor <= 1;
  setElevatorStepUI('call');
}

// 按下「▲ 往上」或「▼ 往下」後：電梯開門並步入車廂
function callElevatorAndBoard(dir) {
  if (elevRide.active) return;
  closeAllModals();
  nav.stopAutoWalk();
  elevRide.active = true;
  elevRide.phase = 'opening_in';
  elevRide.callDir = dir;
  elevRide.fromFloor = playerFloor;
  elevRide.toFloor = playerFloor;
  elevRide.autoTargetFloor = null;
  elevRide.phaseStartMs = performance.now();
  elevRide.startPos.copy(playerPos);
  elevRide.cabinY = ELEVATOR_CONFIG.floorHeights[playerFloor];
  campus.elevatorRig.setCabinY(elevRide.cabinY);
  audio.playElevatorChime(false);

  elElevHudDir.textContent = dir === 'up' ? '▲ 電梯已抵達，開門進入中...' : '▼ 電梯已抵達，開門進入中...';
  elElevHudFloor.textContent = `${playerFloor}F`;
  elElevRideHud.classList.remove('hidden');
}

// 自動帶我走專用：抵達電梯口時免詢問直接搭乘電梯前往目標樓層（例如 1F ⇄ 5F 學習中心）！
function startAutoElevatorRide(targetFloor) {
  if (elevRide.active || targetFloor === playerFloor) return;
  closeAllModals();
  const dir = targetFloor > playerFloor ? 'up' : 'down';
  elevRide.active = true;
  elevRide.phase = 'opening_in';
  elevRide.callDir = dir;
  elevRide.fromFloor = playerFloor;
  elevRide.toFloor = targetFloor;
  elevRide.autoTargetFloor = targetFloor;
  elevRide.phaseStartMs = performance.now();
  elevRide.startPos.copy(playerPos);
  elevRide.cabinY = ELEVATOR_CONFIG.floorHeights[playerFloor] ?? 0;
  campus.elevatorRig.setCabinY(elevRide.cabinY);
  audio.playElevatorChime(false);

  elElevHudDir.textContent = `${dir === 'up' ? '▲' : '▼'} 自動搭乘電梯前往 ${targetFloor}F...`;
  elElevHudFloor.textContent = `${playerFloor}F`;
  elElevRideHud.classList.remove('hidden');
}

// 階段三：走進電梯車廂內，跳出右側車廂樓層按鈕面板
function openElevatorCabinStep() {
  elElevRideHud.classList.add('hidden');
  elElevTitle.textContent = '🛗 請按樓層';
  document.getElementById('elev-current-label').textContent = `${playerFloor}F`;
  document.getElementById('elev-dir-badge').textContent =
    elevRide.callDir === 'up' ? '▲ 準備上樓' : '▼ 準備下樓';

  const listEl = document.getElementById('elev-floor-buttons');
  listEl.innerHTML = '';
  for (const item of ELEVATOR_CONFIG.floorMeta) {
    const isCur = item.floor === playerFloor;
    const matchesDir =
      (elevRide.callDir === 'up' && item.floor > playerFloor) ||
      (elevRide.callDir === 'down' && item.floor < playerFloor);
    const btn = document.createElement('button');
    btn.className = `elev-floor-btn${isCur ? ' current' : ''}${matchesDir ? ' highlight' : ''}`;
    btn.disabled = isCur;
    btn.innerHTML = `
      <span class="elev-circle">${item.label}</span>
      <span class="elev-desc">${item.desc}</span>
    `;
    btn.addEventListener('click', () => selectCabinFloor(item.floor));
    listEl.appendChild(btn);
  }
  setElevatorStepUI('cabin');
  openModal('elevator');
}

// 在車廂內按下樓層按鈕後：關門並平滑運行至指定樓層
function selectCabinFloor(targetFloor) {
  if (!elevRide.active || elevRide.phase !== 'inside_panel') return;
  closeAllModals();
  elevRide.toFloor = targetFloor;
  elevRide.phase = 'closing';
  elevRide.phaseStartMs = performance.now();
  audio.playElevatorChime(false);

  elElevHudDir.textContent = targetFloor > elevRide.fromFloor
    ? `▲ 關門中（準備前往 ${targetFloor}F）`
    : `▼ 關門中（準備前往 ${targetFloor}F）`;
  elElevHudFloor.textContent = `${elevRide.fromFloor}F`;
  elElevRideHud.classList.remove('hidden');
}

// 若在車廂內決定不搭了，平順走出電梯回到原樓層
function exitElevatorSameFloor() {
  if (!elevRide.active || elevRide.phase !== 'inside_panel') {
    closeAllModals();
    return;
  }
  elElevModal.classList.add('hidden');
  elElevModal.classList.remove('cabin-mode');
  gameState.activeModal = null;
  elevRide.toFloor = elevRide.fromFloor;
  elevRide.phase = 'exiting';
  elevRide.phaseStartMs = performance.now();
  elevRide.startPos.copy(playerPos);
}

document.getElementById('btn-elev-yes').addEventListener('click', showElevatorCallStep);
document.getElementById('btn-elev-no').addEventListener('click', () => closeAllModals());
elBtnElevUp.addEventListener('click', () => callElevatorAndBoard('up'));
elBtnElevDown.addEventListener('click', () => callElevatorAndBoard('down'));
document.getElementById('btn-elev-exit-now').addEventListener('click', exitElevatorSameFloor);
document.getElementById('elev-close-btn').addEventListener('click', () => {
  if (elevRide.active && elevRide.phase === 'inside_panel') exitElevatorSameFloor();
  else closeAllModals();
});

// 莊敬樓西／東樓梯間（1F~5F 上下樓互動面板）
let activeStairwell = ZHUANGJING_STAIRWELLS[0];
const elStairsTitle = document.getElementById('stairs-modal-title');
const elStairsCurrent = document.getElementById('stairs-current-label');
const elBtnStairsUp = document.getElementById('btn-stairs-up');
const elBtnStairsDown = document.getElementById('btn-stairs-down');
const elStairsFloorButtons = document.getElementById('stairs-floor-buttons');

function walkStairsToFloor(targetFloor) {
  if (!activeStairwell || targetFloor < 1 || targetFloor > 5) return;
  closeAllModals();
  teleportTo(
    activeStairwell.x,
    activeStairwell.exitZ,
    Math.PI,
    `🪜 已沿莊敬樓「${activeStairwell.label}（${activeStairwell.shortTag}${targetFloor}）」抵達 ${targetFloor}F！`,
    targetFloor
  );
}

function openStairwellPanel(stair) {
  activeStairwell = stair;
  elStairsTitle.textContent = `🪜 莊敬樓 ${stair.label}（${stair.shortTag}${playerFloor}）`;
  elStairsCurrent.textContent = `${playerFloor}F`;
  elBtnStairsUp.disabled = playerFloor >= 5;
  elBtnStairsDown.disabled = playerFloor <= 1;
  elStairsFloorButtons.innerHTML = '';
  for (let f = 5; f >= 1; f--) {
    const btn = document.createElement('button');
    btn.className = 'elev-floor-btn' + (f === playerFloor ? ' current' : '');
    const meta = ELEVATOR_CONFIG.floorMeta.find(m => m.floor === f);
    const desc = meta ? meta.desc : '';
    btn.innerHTML = `
      <span class="ef-num">${stair.shortTag}${f} (${f}F)</span>
      <span class="ef-desc">${desc}</span>
      <span class="ef-tag">${f === playerFloor ? '目前樓層' : (f > playerFloor ? '▲ 上樓' : '▼ 下樓')}</span>
    `;
    btn.disabled = f === playerFloor;
    btn.addEventListener('click', () => walkStairsToFloor(f));
    elStairsFloorButtons.appendChild(btn);
  }
  openModal('stairs');
}

elBtnStairsUp.addEventListener('click', () => walkStairsToFloor(playerFloor + 1));
elBtnStairsDown.addEventListener('click', () => walkStairsToFloor(playerFloor - 1));

// 隱藏彩蛋禮物盒 🎁：未點選前皆保持蓋著，點選後打開並播放驚喜彈窗與彩紙特效
const hiddenGiftList = campus.hiddenGifts || [];
for (const g of hiddenGiftList) {
  g.opened = false;
}

const elGiftConfetti = document.getElementById('gift-confetti');
const elGiftHeroIcon = document.querySelector('#modal-gift .gift-hero-icon');
const elGiftKicker = document.querySelector('#modal-gift .gift-kicker');
const elGiftTitle = document.getElementById('gift-modal-title');
const giftRaycaster = new THREE.Raycaster();
const giftPointerNdc = new THREE.Vector2();

function spawnGiftConfetti() {
  if (!elGiftConfetti) return;
  elGiftConfetti.innerHTML = '';
  const colors = ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#f472b6', '#fb923c', '#c084fc'];
  for (let i = 0; i < 38; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${(Math.random() * 96 + 2).toFixed(1)}%`;
    piece.style.width = `${Math.round(6 + Math.random() * 6)}px`;
    piece.style.height = `${Math.round(9 + Math.random() * 8)}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty('--delay', `${(Math.random() * 0.55).toFixed(2)}s`);
    piece.style.setProperty('--dur', `${(2.0 + Math.random() * 1.4).toFixed(2)}s`);
    piece.style.setProperty('--drift', `${Math.round((Math.random() - 0.5) * 140)}px`);
    piece.style.setProperty('--spin', `${Math.round((Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 480))}deg`);
    elGiftConfetti.appendChild(piece);
  }
}

function isGiftReachable(gift, maxDist = 8.5) {
  if (!gift) return false;
  if (playerFloor !== (gift.floor || 1)) return false;
  if (gift.indoor && !(playerFloor === 5 && playerPos.z < -28.0)) return false;
  return Math.hypot(playerPos.x - gift.x, playerPos.z - gift.z) <= maxDist;
}

function pickReachableGift(clientX, clientY) {
  const candidateObjects = [];
  for (const g of hiddenGiftList) {
    if (g.requiresTatami && !puzzleState.washiUnlocked) continue;
    if (isGiftReachable(g, 8.5)) candidateObjects.push(g.group);
  }
  if (
    !puzzleState.washiUnlocked &&
    playerFloor === 5 &&
    playerPos.z < -28.0 &&
    campus.washiLockMeshes &&
    Math.hypot(playerPos.x - FLOOR5_RESOURCE_ROOM.tatamiDoorX, playerPos.z - FLOOR5_RESOURCE_ROOM.tatamiDoorZ) <= 8.5
  ) {
    candidateObjects.push(...campus.washiLockMeshes);
  }
  if (!candidateObjects.length) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  giftPointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  giftPointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  giftRaycaster.setFromCamera(giftPointerNdc, camera);
  const hits = giftRaycaster.intersectObjects(candidateObjects, true);
  if (!hits.length) return null;
  if (hits[0].object?.userData?.puzzleId === 'washi-lock') {
    return { type: 'washi-lock' };
  }
  const hitGiftId = hits[0].object?.userData?.giftId;
  return hiddenGiftList.find(g => g.id === hitGiftId) || null;
}

// === 學習中心完整連環解謎狀態 ===
const puzzleState = {
  washiUnlocked: false,
  examStarted: false,
  exam1aLetters: false,
  exam1aMc: false,
  exam1bLetters: false,
  exam1bMc: false,
  examCompleted: false,
  rooftopUnlocked: false,
  fireworkControlUnlocked: false
};
let wasNearWashi = false;
let dialValues = [0, 0, 0]; // 目標：6 (羊), 3 (墨鏡), 5 (乖乖)

const elFwCtrlHud = document.getElementById('firework-control-hud');
const elFwCtrlBody = document.getElementById('fw-ctrl-body');
const elBtnFwToggle = document.getElementById('btn-fw-toggle');
const elMenuBtnRooftop = document.getElementById('menu-btn-rooftop');

function renderLockDials() {
  for (let i = 0; i < 3; i++) {
    const v = dialValues[i];
    const pEl = document.getElementById(`dial-prev-${i}`);
    const cEl = document.getElementById(`dial-cur-${i}`);
    const nEl = document.getElementById(`dial-next-${i}`);
    if (pEl) pEl.textContent = String((v + 9) % 10);
    if (cEl) cEl.textContent = String(v);
    if (nEl) nEl.textContent = String((v + 1) % 10);
  }
}
renderLockDials();

function openWashiLockModal() {
  if (puzzleState.washiUnlocked) return;
  const errEl = document.getElementById('lock-error');
  if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
  renderLockDials();
  openModal('washiLock');
}

function checkWashiLockCode() {
  if (puzzleState.washiUnlocked) return;
  const code = dialValues.join('');
  const errEl = document.getElementById('lock-error');
  if (code === '635') {
    puzzleState.washiUnlocked = true;
    if (campus.washiPadlockGroup) campus.washiPadlockGroup.visible = false;
    audio.playGiftFanfare();
    closeAllModals();
    showToast('🔓 密碼正確（6-3-5）！和室門打開囉，快進去看看裡面藏了什麼！', 4000);
  } else if (errEl) {
    errEl.textContent = '❌ 密碼不對喔！再數一次春聯上的「羊、墨鏡、乖乖」數量吧！';
    errEl.classList.remove('hidden');
  }
}

document.getElementById('btn-washi-open-lock')?.addEventListener('click', openWashiLockModal);
document.getElementById('btn-lock-submit')?.addEventListener('click', checkWashiLockCode);
document.querySelectorAll('[data-dial-step]').forEach(btn => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.dialIdx);
    const step = Number(btn.dataset.dialStep);
    dialValues[idx] = (dialValues[idx] + step + 10) % 10;
    audio.playElevatorChime(false);
    renderLockDials();
    if (dialValues.join('') === '635') {
      setTimeout(checkWashiLockCode, 280);
    }
  });
});
document.querySelectorAll('[data-dial-wheel]').forEach(el => {
  el.addEventListener('click', () => {
    const idx = Number(el.dataset.dialWheel);
    dialValues[idx] = (dialValues[idx] + 1) % 10;
    audio.playElevatorChime(false);
    renderLockDials();
    if (dialValues.join('') === '635') {
      setTimeout(checkWashiLockCode, 280);
    }
  });
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    const idx = Number(el.dataset.dialWheel);
    const step = e.deltaY > 0 ? -1 : 1;
    dialValues[idx] = (dialValues[idx] + step + 10) % 10;
    renderLockDials();
    if (dialValues.join('') === '635') {
      setTimeout(checkWashiLockCode, 280);
    }
  }, { passive: false });
});

// === 神秘考卷互動 ===
function spawnConfettiIn(containerEl, count = 34) {
  if (!containerEl) return;
  containerEl.innerHTML = '';
  const colors = ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#f472b6', '#fb923c', '#c084fc'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${(Math.random() * 96 + 2).toFixed(1)}%`;
    piece.style.width = `${Math.round(6 + Math.random() * 6)}px`;
    piece.style.height = `${Math.round(9 + Math.random() * 8)}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty('--delay', `${(Math.random() * 0.45).toFixed(2)}s`);
    piece.style.setProperty('--dur', `${(1.8 + Math.random() * 1.2).toFixed(2)}s`);
    piece.style.setProperty('--drift', `${Math.round((Math.random() - 0.5) * 140)}px`);
    piece.style.setProperty('--spin', `${Math.round((Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 480))}deg`);
    containerEl.appendChild(piece);
  }
}

// === 走去隔壁多功能討論室坐下寫考卷之真實動畫狀態機 ===
const EXAM_WALK_WAYPOINTS = [
  { x: 7.02, z: -33.75 }, // 走出和室榻榻米
  { x: 7.31, z: -29.0 },  // 走到資源班前門內側
  { x: 7.31, z: -26.4 },  // 穿過前門來到 5F 走廊
  { x: 8.85, z: -26.4 },  // 沿走廊走到隔壁討論室門口
  { x: 8.85, z: -29.0 },  // 推門進入多功能討論室
  { x: 9.75, z: -31.0 },  // 走到第一張六角討論桌椅旁
  { x: 10.04, z: -31.0 }  // 入座位置
];
const EXAM_RETURN_WAYPOINTS = [
  { x: 9.75, z: -31.0 },  // 起身離開桌旁
  { x: 8.85, z: -29.0 },  // 走到討論室門口內側
  { x: 8.85, z: -26.4 },  // 走出討論室來到 5F 走廊
  { x: 7.31, z: -26.4 },  // 沿走廊走回學習中心前門外
  { x: 7.31, z: -29.0 },  // 推門進入學習中心前門內側
  { x: 6.55, z: -32.2 },  // 繞過前門旁座位與櫃子進入中央走道
  { x: -3.2, z: -32.4 },  // 穿越中央走道一路走到隔壁後方（西側）教學區
  { x: -3.2, z: -33.6 }   // 停在 U 型上課桌旁，面向問號盒子所在位置
];
const examWalkState = {
  active: false,
  mode: 'to-exam', // 'to-exam' | 'to-learning-center'
  phase: 'idle',   // 'walking' | 'sitting' | 'arrived-turn'
  waypoints: EXAM_WALK_WAYPOINTS,
  wpIdx: 0,
  sitTimer: 0
};
let isSeatedForExam = false;
let examAutoWalkTimer = null;

function clearExamAutoWalkTimer() {
  if (examAutoWalkTimer) {
    clearInterval(examAutoWalkTimer);
    examAutoWalkTimer = null;
  }
}

function scheduleExamAutoWalk(seconds = 4) {
  clearExamAutoWalkTimer();
  const btn = document.getElementById('btn-exam-back');
  let remain = seconds;
  if (btn) btn.textContent = `🚶 立即帶你走去後方教學區（${remain} 秒後自動出發）`;
  examAutoWalkTimer = setInterval(() => {
    remain -= 1;
    if (remain <= 0) {
      clearExamAutoWalkTimer();
      if (gameState.activeModal === 'exam') {
        startWalkBackToLearningCenter();
      }
      return;
    }
    if (btn) btn.textContent = `🚶 立即帶你走去後方教學區（${remain} 秒後自動出發）`;
  }, 1000);
}

function startWalkToExam() {
  closeAllModals();
  nav.clearRoute();
  elHudNavStatus.classList.add('hidden');
  puzzleState.examStarted = true;
  isSeatedForExam = false;
  examWalkState.active = true;
  examWalkState.mode = 'to-exam';
  examWalkState.phase = 'walking';
  examWalkState.waypoints = EXAM_WALK_WAYPOINTS;
  examWalkState.wpIdx = 0;
  examWalkState.sitTimer = 0;
  // 若玩家已經在討論室裡面，直接走去座位坐下
  if (playerPos.x >= 8.2 && playerPos.z <= -28.4) {
    examWalkState.wpIdx = 5;
  } else if (playerPos.z >= -27.5) {
    examWalkState.wpIdx = 3;
  }
  showToast('🚶 正在走去隔壁教室坐下寫考卷...', 3600);
}

function startWalkBackToLearningCenter() {
  clearExamAutoWalkTimer();
  closeAllModals();
  nav.clearRoute();
  elHudNavStatus.classList.add('hidden');
  isSeatedForExam = false;
  isCrouching = false;
  examWalkState.active = true;
  examWalkState.mode = 'to-learning-center';
  examWalkState.phase = 'walking';
  examWalkState.waypoints = EXAM_RETURN_WAYPOINTS;
  examWalkState.wpIdx = 0;
  examWalkState.sitTimer = 0;
  // 若玩家已經在走廊或學習中心內，從最近的轉折點接續走
  if (playerPos.x <= 7.8 && playerPos.z <= -28.2) {
    examWalkState.wpIdx = playerPos.x <= -2.6 ? 7 : 5;
  } else if (playerPos.z >= -27.5) {
    examWalkState.wpIdx = 3;
  }
  showToast('🚶 考卷寫完囉！正在自動帶你走去隔壁後方教學區...', 4200);
}

document.getElementById('btn-go-write-exam')?.addEventListener('click', startWalkToExam);

function updateExamPart2Visibility() {
  const ready = puzzleState.exam1aMc && puzzleState.exam1bMc;
  document.getElementById('exam-part2')?.classList.toggle('hidden', !ready);
}

document.getElementById('btn-exam-hint')?.addEventListener('click', () => {
  document.getElementById('exam-hint-note')?.classList.remove('hidden');
});

document.getElementById('btn-ex1-check')?.addEventListener('click', () => {
  const a = (document.getElementById('ex1-0')?.value || '').trim().toLowerCase();
  const b = (document.getElementById('ex1-1')?.value || '').trim().toLowerCase();
  const c = (document.getElementById('ex1-2')?.value || '').trim().toLowerCase();
  const st = document.getElementById('ex1-status');
  if (a === 'y' && b === 'd' && c === 's') {
    puzzleState.exam1aLetters = true;
    if (st) { st.textContent = '✓ 正確'; st.style.color = '#16a34a'; }
    document.getElementById('ex1-mc')?.classList.remove('hidden');
    audio.playElevatorChime(false);
  } else if (st) {
    st.textContent = '再想想喔！';
    st.style.color = '#dc2626';
  }
});

document.getElementById('btn-ex2-check')?.addEventListener('click', () => {
  const a = (document.getElementById('ex2-0')?.value || '').trim().toLowerCase();
  const b = (document.getElementById('ex2-1')?.value || '').trim().toLowerCase();
  const st = document.getElementById('ex2-status');
  if (a === 'u' && b === 't') {
    puzzleState.exam1bLetters = true;
    if (st) { st.textContent = '✓ 正確'; st.style.color = '#16a34a'; }
    document.getElementById('ex2-mc')?.classList.remove('hidden');
    audio.playElevatorChime(false);
  } else if (st) {
    st.textContent = '再想想喔！';
    st.style.color = '#dc2626';
  }
});

document.querySelectorAll('[data-mc]').forEach(btn => {
  btn.addEventListener('click', () => {
    const q = btn.dataset.mc;
    const isRight = btn.dataset.ans === 'correct';
    const msgEl = document.getElementById(`ex${q}-mc-msg`);
    btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('wrong'));
    if (isRight) {
      btn.classList.add('correct');
      btn.parentElement.querySelectorAll('button').forEach(b => { b.disabled = true; });
      if (q === '1') {
        puzzleState.exam1aMc = true;
        if (msgEl) { msgEl.textContent = '🎉 答對了！正是「財源廣進」！'; msgEl.style.color = '#15803d'; }
      } else {
        puzzleState.exam1bMc = true;
        if (msgEl) { msgEl.textContent = '🎉 答對了！正是「過勞倦怠」！'; msgEl.style.color = '#15803d'; }
      }
      audio.playElevatorChime(false);
      updateExamPart2Visibility();
    } else {
      btn.classList.add('wrong');
      if (msgEl) { msgEl.textContent = '再選選看喔！'; msgEl.style.color = '#dc2626'; }
    }
  });
});

// === 考卷第二部分：拖曳（或點選）字母放入五個格子重組 STUDY ===
const slotContents = [null, null, null, null, null]; // [{ tileId, letter }]
let draggingTileData = null;

function renderDragWordUI() {
  const usedIds = new Set(slotContents.filter(Boolean).map(s => s.tileId));
  document.querySelectorAll('#exam-letter-pool .drag-tile').forEach(tile => {
    const isUsed = usedIds.has(tile.dataset.tileId);
    tile.classList.toggle('placed', isUsed);
    tile.setAttribute('draggable', String(!isUsed));
  });
  document.querySelectorAll('#exam-drop-slots .drop-slot').forEach(slot => {
    const idx = Number(slot.dataset.slot);
    const item = slotContents[idx];
    slot.textContent = item ? item.letter : '';
    slot.classList.toggle('filled', Boolean(item));
  });
}

function placeTileInSlot(tileId, letter, slotIdx) {
  // 若該字母原本已在其他格子，先移除
  for (let i = 0; i < 5; i++) {
    if (slotContents[i]?.tileId === tileId) slotContents[i] = null;
  }
  slotContents[slotIdx] = { tileId, letter };
  renderDragWordUI();
}

document.querySelectorAll('#exam-letter-pool .drag-tile').forEach(tile => {
  tile.addEventListener('dragstart', (e) => {
    if (tile.classList.contains('placed')) { e.preventDefault(); return; }
    draggingTileData = { tileId: tile.dataset.tileId, letter: tile.dataset.letter };
    e.dataTransfer?.setData('text/plain', tile.dataset.tileId);
  });
  // 手機／平板／電腦點擊也能直接依序放入下一個空格！
  tile.addEventListener('click', () => {
    if (tile.classList.contains('placed')) return;
    const emptyIdx = slotContents.findIndex(v => !v);
    if (emptyIdx !== -1) {
      placeTileInSlot(tile.dataset.tileId, tile.dataset.letter, emptyIdx);
    }
  });
});

document.querySelectorAll('#exam-drop-slots .drop-slot').forEach(slot => {
  const idx = Number(slot.dataset.slot);
  slot.addEventListener('dragover', (e) => {
    e.preventDefault();
    slot.classList.add('drag-over');
  });
  slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
  slot.addEventListener('drop', (e) => {
    e.preventDefault();
    slot.classList.remove('drag-over');
    if (draggingTileData) {
      placeTileInSlot(draggingTileData.tileId, draggingTileData.letter, idx);
      draggingTileData = null;
    }
  });
  // 點已填入的格子可把字母放回上方池子
  slot.addEventListener('click', () => {
    if (slotContents[idx]) {
      slotContents[idx] = null;
      renderDragWordUI();
    }
  });
});

document.getElementById('btn-ex3-reset')?.addEventListener('click', () => {
  for (let i = 0; i < 5; i++) slotContents[i] = null;
  renderDragWordUI();
  const msg = document.getElementById('ex3-msg');
  if (msg) msg.textContent = '';
});

document.getElementById('btn-ex3-check')?.addEventListener('click', () => {
  const word = slotContents.map(s => s ? s.letter : '').join('').toLowerCase();
  const msg = document.getElementById('ex3-msg');
  if (word.length < 5) {
    if (msg) { msg.textContent = '請先把 5 個字母都放進格子裡喔！'; msg.style.color = '#d97706'; }
    return;
  }
  if (word === 'study') {
    puzzleState.examCompleted = true;
    const scoreVal = document.getElementById('exam-score-val');
    if (scoreVal) scoreVal.textContent = '100分';
    document.getElementById('exam-complete-box')?.classList.remove('hidden');
    if (msg) { msg.textContent = '✅ 拼對了！滿分 100 分！'; msg.style.color = '#15803d'; }
    audio.playGiftFanfare();
    spawnConfettiIn(document.getElementById('exam-confetti'), 42);
    scheduleExamAutoWalk(4);
  } else if (msg) {
    msg.textContent = '❌ 順序還不對喔！試試拖曳調整成「學習」的英文單字！';
    msg.style.color = '#dc2626';
  }
});

document.getElementById('btn-exam-back')?.addEventListener('click', startWalkBackToLearningCenter);
document.querySelector('#modal-exam .exam-close-btn')?.addEventListener('click', () => {
  if (examAutoWalkTimer) {
    startWalkBackToLearningCenter();
  }
});

// === 問號盒子裡的紙條座標表格（點錯 3 次重新排列字母與數字；M + 12 始終為 🎆！）===
const BASE_GRID_COLS = ['A', 'K', 'M', 'S', 'W'];
const BASE_GRID_ROWS = [8, 10, 12, 14];
const GRID_ICON_MAP = {
  A8: '⭐', K8: '🐚', M8: '⛵', S8: '🌙', W8: '🌊',
  A10: '🎁', K10: '🐬', M10: '⚓', S10: '🐑', W10: '☁️',
  A12: '🌈', K12: '🕶️', M12: '🎆', S12: '☀️', W12: '🐠',
  A14: '🔔', K14: '🌴', M14: '💚', S14: '🧭', W14: '🏖️'
};
let curGridCols = [...BASE_GRID_COLS];
let curGridRows = [...BASE_GRID_ROWS];
let gridWrongCount = 0;

function shuffleArray(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildMysteryGridUI() {
  const grid = document.getElementById('mystery-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const corner = document.createElement('div');
  corner.className = 'grid-hdr grid-hdr-corner';
  grid.appendChild(corner);
  for (const col of curGridCols) {
    const h = document.createElement('div');
    h.className = 'grid-hdr';
    h.textContent = col;
    grid.appendChild(h);
  }
  for (let r = 0; r < curGridRows.length; r++) {
    const rowNum = curGridRows[r];
    const rh = document.createElement('div');
    rh.className = 'grid-hdr';
    rh.textContent = String(rowNum);
    grid.appendChild(rh);
    for (let c = 0; c < curGridCols.length; c++) {
      const colLet = curGridCols[c];
      const coord = `${colLet}${rowNum}`;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'grid-cell';
      cell.textContent = GRID_ICON_MAP[coord] || '❓';
      cell.dataset.coord = coord;
      cell.addEventListener('click', () => {
        const err = document.getElementById('grid-error');
        if (coord === 'M12') {
          cell.classList.add('right');
          if (err) err.classList.add('hidden');
          puzzleState.rooftopUnlocked = true;
          elMenuBtnRooftop?.classList.remove('hidden');
          audio.playGiftFanfare();
          spawnConfettiIn(document.getElementById('grid-confetti'), 40);
          setTimeout(() => {
            document.getElementById('grid-puzzle-body')?.classList.add('hidden');
            document.getElementById('grid-unlock-box')?.classList.remove('hidden');
          }, 320);
        } else {
          gridWrongCount++;
          cell.classList.remove('wrong');
          void cell.offsetWidth;
          cell.classList.add('wrong');
          if (gridWrongCount % 3 === 0) {
            curGridCols = shuffleArray(BASE_GRID_COLS);
            curGridRows = shuffleArray(BASE_GRID_ROWS);
            if (err) {
              err.textContent = `🔄 已點錯 3 次，字母與數字已重新排列！請重新找找看喔！`;
              err.classList.remove('hidden');
            }
            setTimeout(() => buildMysteryGridUI(), 260);
          } else if (err) {
            const left = 3 - (gridWrongCount % 3);
            err.textContent = `❌ 不是「${coord}」喔！（再錯 ${left} 次會重新排列）`;
            err.classList.remove('hidden');
          }
        }
      });
      grid.appendChild(cell);
    }
  }
}
buildMysteryGridUI();

function goToSecretRooftop() {
  closeAllModals();
  puzzleState.fireworkControlUnlocked = true;
  elFwCtrlHud?.classList.remove('hidden');
  teleportTo(
    SPED_ROOFTOP_DECK.spawnX,
    SPED_ROOFTOP_DECK.spawnZ,
    SPED_ROOFTOP_DECK.spawnYaw,
    '🎆 已抵達特教大樓頂樓・祕密觀景台！獲得「煙火控制權」✨',
    SPED_ROOFTOP_DECK.floorId
  );
  cameraYaw = SPED_ROOFTOP_DECK.spawnYaw;
  cameraPitch = 0.08;
  // 自動切換為夜晚模式並立即施放煙火（之後持續自動輪播造型煙火）
  weather.setTimeSetting('night');
  updateWeatherUI();
  fireworks.launchPattern(0);
  fireworks.enableAutoRotate();
  showToast('🌙🎆 已抵達特教大樓頂樓・祕密觀景台！自動切換為夜晚並施放煙火 ✨', 4600);
}

document.getElementById('btn-go-rooftop')?.addEventListener('click', goToSecretRooftop);
elMenuBtnRooftop?.addEventListener('click', goToSecretRooftop);

// === 煙火控制台按鈕 ===
elBtnFwToggle?.addEventListener('click', () => {
  const hidden = elFwCtrlBody?.classList.toggle('hidden');
  if (elBtnFwToggle) elBtnFwToggle.textContent = hidden ? '▾' : '▴';
});
function manualLaunchFirework(idx, label) {
  if (weather.state.effectiveTime !== 'night') {
    weather.setTimeSetting('night');
    updateWeatherUI();
  }
  fireworks.launchPattern(idx);
  showToast(`🎆 施放「${label}」造型煙火！`, 2600);
}
document.getElementById('btn-fw-toothless')?.addEventListener('click', () => manualLaunchFirework(0, '沒牙'));
document.getElementById('btn-fw-shrek')?.addEventListener('click', () => manualLaunchFirework(1, '史瑞克'));
document.getElementById('btn-fw-jurassic')?.addEventListener('click', () => manualLaunchFirework(2, '侏羅紀世界'));
document.getElementById('btn-fw-auto')?.addEventListener('click', () => {
  if (weather.state.effectiveTime !== 'night') {
    weather.setTimeSetting('night');
    updateWeatherUI();
  }
  fireworks.enableAutoRotate();
  showToast('🔁 已切換回煙火自動輪播秀！', 2200);
});
document.getElementById('btn-fw-night')?.addEventListener('click', () => {
  weather.setTimeSetting('night');
  updateWeatherUI();
  showToast('🌙 已切換至夜晚模式，欣賞西瀛虹橋煙火秀！', 2400);
});
document.getElementById('btn-fw-leave')?.addEventListener('click', () => {
  teleportTo(34, 60.5, 0, '已從特教大樓頂樓返回 1F 地面', 1);
});

function openGiftSurprise(gift) {
  if (!gift) return;
  if (gift.type === 'washi-lock') {
    openWashiLockModal();
    return;
  }
  if (gift.kind === 'exam-gift') {
    if (!puzzleState.washiUnlocked) {
      openWashiLockModal();
      return;
    }
    gift.opened = true;
    audio.playGiftFanfare();
    if (puzzleState.examCompleted) {
      openModal('exam');
    } else {
      // 先跳出「恭喜獲得一張神秘考卷！」卡片，等玩家親手按下「去寫考卷」才真的走去隔壁教室坐下！
      openModal('examIntro');
    }
    return;
  }
  if (gift.kind === 'mystery-grid') {
    if (!puzzleState.examCompleted) {
      showToast('❓ 裡面好像有一張神秘紙條…先去解開「和室密碼鎖」完成考卷再來看看吧！', 3800);
      return;
    }
    gift.opened = true;
    audio.playGiftFanfare();
    openModal('gridPaper');
    return;
  }
  const isFirstOpen = !gift.opened;
  gift.opened = true;
  audio.playGiftFanfare();
  spawnGiftConfetti();
  if (elGiftHeroIcon) {
    elGiftHeroIcon.textContent = gift.icon || '🎁';
  }
  if (elGiftKicker) {
    elGiftKicker.textContent = gift.kicker || '✨ 學習中心隱藏彩蛋 ✨';
  }
  if (elGiftTitle) {
    elGiftTitle.textContent = isFirstOpen
      ? (gift.titleFirst || '🎉 恭喜你找到隱藏禮物！')
      : (gift.titleAgain || '🎁 再次打開隱藏禮物！');
  }
  openModal('gift');
  showToast(gift.toastText || '🎁 恭喜你找到隱藏禮物！', 3000);
}

// 5F 學習中心（資源班）門口通關密語驗證（輸入任一句學習中心春聯即可開門進入！）
const LEARNING_CENTER_PASSPHRASES = new Set([
  '咩你達樂思',
  '喜咧皮在羊',
  '我心已打羊',
  '一切都咩事',
  '咩事多喝水'
]);
let learningCenterUnlocked = false;
let wasNearResDoor = false;
let resumeAutoWalkAfterUnlock = false;

const elPassForm = document.getElementById('passphrase-form');
const elPassInput = document.getElementById('passphrase-input');
const elPassError = document.getElementById('passphrase-error');

function openPassphraseModal() {
  if (learningCenterUnlocked) return;
  if (elPassInput) {
    elPassInput.value = '';
    elPassInput.classList.remove('shake');
  }
  if (elPassError) {
    elPassError.textContent = '';
    elPassError.classList.add('hidden');
  }
  openModal('passphrase');
}

elPassForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const ans = (elPassInput?.value || '').trim();
  if (LEARNING_CENTER_PASSPHRASES.has(ans)) {
    const shouldResumeAuto = resumeAutoWalkAfterUnlock;
    learningCenterUnlocked = true;
    closeAllModals();
    audio.playGiftFanfare();
    showToast('🔓 通關密語正確！歡迎進入 5F 學習中心！', 3400);
    if (shouldResumeAuto) {
      autoWalkGuard.reset();
      nav.startRoute(playerPos, 'learning-center', true, 5);
    }
  } else {
    if (elPassError) {
      elPassError.textContent = '❌ 密語不正確，請輸入學習中心春聯任一句（中文，無標點符號）';
      elPassError.classList.remove('hidden');
    }
    if (elPassInput) {
      elPassInput.classList.remove('shake');
      void elPassInput.offsetWidth;
      elPassInput.classList.add('shake');
      elPassInput.focus();
      elPassInput.select();
    }
  }
});

function triggerInteract() {
  if (elevRide.active) return;
  if (gameState.activeNpc) {
    document.getElementById('npc-next-btn').click();
    return;
  }
  if (!nearbyTarget) {
    showToast('靠近發光景點圓環、電梯、樓梯間或校園 NPC，即可按 E 互動喔！');
    return;
  }
  if (nearbyTarget.type === 'elevator') {
    openElevatorPanel();
  } else if (nearbyTarget.type === 'zj-stair') {
    openStairwellPanel(nearbyTarget.data);
  } else if (nearbyTarget.type === 'skybridge-up') {
    const e2 = SKYBRIDGE_STAIR_ACCESS.entry2F;
    teleportTo(e2.x, e2.z, e2.yaw, '🪜 已走上樓梯抵達「自強樓 2F 連通管道」（往左敬業樓 2F、往右斜梯上圖書館 3F）！', 2);
  } else if (nearbyTarget.type === 'skybridge-down') {
    const e1 = SKYBRIDGE_STAIR_ACCESS.exit1F;
    teleportTo(e1.x, e1.z, e1.yaw, '🪜 已走下樓梯返回自強樓南側 1F 地面', 1);
  } else if (nearbyTarget.type === 'res-door-locked') {
    openPassphraseModal();
  } else if (nearbyTarget.type === 'washi-lock') {
    openWashiLockModal();
  } else if (nearbyTarget.type === 'npc') {
    openNpcDialog(nearbyTarget.data);
  } else {
    openLandmarkCard(nearbyTarget.data);
  }
}

function nextFacilityTour() {
  gameState.tourIndex = (gameState.tourIndex + 1) % LANDMARKS.length;
  const lm = LANDMARKS[gameState.tourIndex];
  teleportTo(lm.x, lm.z, 0, `⭐ 設施導覽 (${gameState.tourIndex + 1}/${LANDMARKS.length})：${lm.name}（按 E 看介紹）`, 1);
}

function teleportTo(x, z, yaw = 0, toastMsg = null, targetFloor = 1) {
  // 若正在搭乘電梯則中止並關閉電梯 HUD
  if (elevRide.active) {
    elevRide.active = false;
    elevRide.phase = 'idle';
    elevRide.autoTargetFloor = null;
    elElevRideHud.classList.add('hidden');
  }
  elevRide.wasNearElevator = false;
  activeStairState = null;
  examWalkState.active = false;
  clearExamAutoWalkTimer();
  isSeatedForExam = false;
  autoWalkGuard.reset();
  playerFloor = targetFloor;
  floorBaseY = targetFloor === 1
    ? getGroundHeight(x, z)
    : (targetFloor === 2
      ? getFloor2Elevation(x, z)
      : (targetFloor === 5
        ? getFloor5Elevation(x, z)
        : (targetFloor === SPED_ROOFTOP_DECK.floorId ? SPED_ROOFTOP_DECK.y : (ELEVATOR_CONFIG.floorHeights[targetFloor] ?? 0))));
  campus.elevatorRig.setCabinY(ELEVATOR_CONFIG.floorHeights[targetFloor] ?? 0);
  playerPos.set(x, floorBaseY, z);
  velY = 0;
  isGrounded = true;
  playerYaw = yaw;
  cameraYaw = yaw;
  nav.stopAutoWalk();
  if (toastMsg) showToast(toastMsg);
}

// =========================================================================
// 11. HUD、選單與聲音按鈕事件
// =========================================================================
document.getElementById('btn-interact-action').addEventListener('click', triggerInteract);
document.getElementById('minimap-click-area').addEventListener('click', () => openModal('map'));
document.getElementById('hud-btn-menu').addEventListener('click', () => openModal('menu'));
document.getElementById('hud-btn-menu-compact')?.addEventListener('click', () => openModal('menu'));
elHudCollapseBtn?.addEventListener('click', () => {
  gameState.hudCollapsed = !gameState.hudCollapsed;
  updateHudCollapseUI();
});
// 點擊彈窗外圍遮罩即可關閉（電梯車廂模式則平順走出電梯）
Object.values(modals).forEach(backdrop => {
  backdrop?.addEventListener('click', (e) => {
    if (e.target !== backdrop) return;
    if (backdrop === elElevModal && elevRide.active && elevRide.phase === 'inside_panel') {
      exitElevatorSameFloor();
    } else {
      closeAllModals();
    }
  });
});
document.getElementById('hud-btn-weather').addEventListener('click', () => {
  const s = weather.cycleWeather();
  updateWeatherUI();
  showToast(`天氣已切換：${s.badgeText}`);
});
document.getElementById('hud-btn-time').addEventListener('click', () => {
  const s = weather.cycleTime();
  updateWeatherUI();
  showToast(`時間已切換：${s.timeIcon} ${s.timeSettingName}（目前${s.timeName}）`);
});

document.getElementById('menu-btn-tour').addEventListener('click', () => {
  closeAllModals();
  nextFacilityTour();
});
document.getElementById('menu-btn-view').addEventListener('click', () => {
  gameState.viewMode = gameState.viewMode === 'third' ? 'first' : 'third';
  updateViewUI();
  closeAllModals();
  showToast(`已切換為${gameState.viewMode === 'third' ? '第三人稱漫遊' : '第一人稱探索'}`);
});
document.getElementById('menu-btn-gender').addEventListener('click', () => {
  gameState.gender = gameState.gender === 'female' ? 'male' : 'female';
  rebuildPlayerCharacter();
  showToast(`已切換角色為：${gameState.gender === 'female' ? '女同學' : '男同學'}`);
});
document.getElementById('menu-btn-respawn').addEventListener('click', () => {
  teleportTo(SPAWN_POINT.x, SPAWN_POINT.z, SPAWN_POINT.yaw, '已回到治平路警衛室入口');
  closeAllModals();
});
document.getElementById('menu-btn-touch').addEventListener('click', () => {
  gameState.touchMode = !gameState.touchMode;
  updateTouchUI();
  closeAllModals();
  showToast(gameState.touchMode ? '已切換為觸控操作模式' : '已切換為鍵盤滑鼠模式');
});
elQualityBtn?.addEventListener('click', () => {
  const nextMode = gameState.qualityMode === 'lite' ? 'high' : 'lite';
  applyQualityMode(nextMode, true);
  showToast(nextMode === 'lite' ? '⚡ 已切換為流暢模式（舊平板／手機最順暢！）' : '✨ 已切換為高畫質模式（含即時軟陰影與室內燈光）');
});

// 選單內天氣與時間快捷選擇
document.querySelectorAll('#weather-selector button').forEach(btn => {
  btn.addEventListener('click', () => {
    weather.setManualWeather(btn.dataset.weather);
    updateWeatherUI();
    showToast(`天氣模式：${weather.getSummary().badgeText}`);
  });
});
document.querySelectorAll('#time-selector button').forEach(btn => {
  btn.addEventListener('click', () => {
    weather.setTimeSetting(btn.dataset.time);
    updateWeatherUI();
    showToast(`時間模式：${weather.getSummary().timeSettingName}`);
  });
});

// 底部快捷列可點擊
document.querySelectorAll('#keybar button[data-action]').forEach(btn => {
  btn.addEventListener('click', () => handleAction(btn.dataset.action));
});

// 音效控制面板
document.getElementById('vol-master').addEventListener('input', e => audio.setSetting('master', +e.target.value));
document.getElementById('vol-ocean').addEventListener('input', e => audio.setSetting('ocean', +e.target.value));
document.getElementById('vol-wind').addEventListener('input', e => audio.setSetting('wind', +e.target.value));
document.getElementById('vol-rain').addEventListener('input', e => audio.setSetting('rain', +e.target.value));
document.getElementById('btn-test-bell').addEventListener('click', () => {
  audio.playSchoolBell();
  showToast('🔔 正在播放示範上下課鐘聲...');
});
document.getElementById('btn-mute-toggle').addEventListener('click', e => {
  const nextMuted = !audio.settings.muted;
  audio.setSetting('muted', nextMuted);
  e.target.textContent = nextMuted ? '🔊 取消靜音' : '🔇 全部靜音';
});

function handleAction(action) {
  switch (action) {
    case 'view':
      gameState.viewMode = gameState.viewMode === 'third' ? 'first' : 'third';
      updateViewUI();
      showToast(`已切換：${gameState.viewMode === 'third' ? '第三人稱漫遊' : '第一人稱探索'}`);
      break;
    case 'interact': triggerInteract(); break;
    case 'classrooms': openModal('classrooms'); break;
    case 'tour': nextFacilityTour(); break;
    case 'nav': openModal('nav'); break;
    case 'map': openModal('map'); break;
    case 'weather': {
      const s = weather.cycleWeather();
      updateWeatherUI();
      showToast(`天氣切換：${s.badgeText}`);
      break;
    }
    case 'time': {
      const s = weather.cycleTime();
      updateWeatherUI();
      showToast(`時間切換：${s.timeIcon} ${s.timeSettingName}（${s.timeName}）`);
      break;
    }
    case 'audio': openModal('audio'); break;
    case 'respawn':
      teleportTo(SPAWN_POINT.x, SPAWN_POINT.z, SPAWN_POINT.yaw, '已回到治平路警衛室入口');
      break;
    case 'menu':
      if (gameState.activeModal) closeAllModals();
      else openModal('menu');
      break;
  }
}

// =========================================================================
// 12. 鍵盤、滑鼠拖曳／環視與觸控搖桿操控
// =========================================================================
const keys = new Set();

window.addEventListener('keydown', (e) => {
  if (!gameState.started) return;
  if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    if (e.key === 'Escape') closeAllModals();
    return;
  }

  const code = e.code;
  if (code === 'Escape') {
    if (elevRide.active && elevRide.phase === 'inside_panel') exitElevatorSameFloor();
    else if (gameState.activeModal || gameState.activeNpc) closeAllModals();
    else openModal('menu');
    return;
  }

  if (gameState.activeModal) return;

  if (code === 'KeyE') { triggerInteract(); return; }
  if (code === 'KeyV') { handleAction('view'); return; }
  if (code === 'KeyC') { e.preventDefault(); handleAction('classrooms'); return; }
  if (code === 'KeyM') { handleAction('map'); return; }
  if (code === 'KeyN') { handleAction('nav'); return; }
  if (code === 'KeyF') { handleAction('tour'); return; }
  if (code === 'KeyW' && e.altKey) { handleAction('weather'); return; }
  if (code === 'KeyL') { handleAction('time'); return; }
  if (code === 'KeyO') { handleAction('audio'); return; }
  if (code === 'KeyR') { handleAction('respawn'); return; }
  if (code === 'KeyZ') { isCrouching = !isCrouching; return; }
  if (code === 'Space' && isGrounded) {
    e.preventDefault();
    velY = 7.4;
    isGrounded = false;
    return;
  }
  keys.add(code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

// 額外提供按「Q」或點擊按鈕切天氣（避免與前進鍵 W 衝突！）
// 注意：下方鍵盤列也標示 W 按鈕可直接點，同時支援按「T」快速切天氣！
window.addEventListener('keydown', (e) => {
  if (!gameState.started || gameState.activeModal) return;
  if (document.activeElement && ['INPUT', 'SELECT'].includes(document.activeElement.tagName)) return;
  if (e.code === 'KeyT') handleAction('weather');
});

// 滑鼠／觸控拖曳環視（支援雙指同時「左手搖桿＋右手轉視角」、滾輪縮放與直接點選 3D 隱藏禮物盒 🎁）
let isDragging = false;
let lookPointerId = null;
let pointerDownOnCanvas = false;
let pointerDownX = 0;
let pointerDownY = 0;
let lastPointerX = 0;
let lastPointerY = 0;

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!gameState.started || gameState.activeModal) return;
  if (isDragging && lookPointerId !== null && lookPointerId !== e.pointerId) return;
  audio.init();
  isDragging = true;
  lookPointerId = e.pointerId;
  pointerDownOnCanvas = true;
  pointerDownX = e.clientX;
  pointerDownY = e.clientY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (!gameState.started || gameState.activeModal) {
    renderer.domElement.style.cursor = '';
    return;
  }
  if (!isDragging) {
    if (e.target === renderer.domElement && hiddenGiftList.some(g => g.floor === playerFloor)) {
      const hoverGift = pickReachableGift(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hoverGift ? 'pointer' : '';
    } else {
      renderer.domElement.style.cursor = '';
    }
    return;
  }
  if (lookPointerId !== null && e.pointerId !== lookPointerId) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  cameraYaw -= dx * 0.0055;
  cameraPitch = Math.max(-0.95, Math.min(0.65, cameraPitch - dy * 0.0045));
});

function finishCanvasPointer(e, allowClick) {
  if (lookPointerId !== null && e.pointerId !== lookPointerId) return;
  const wasCanvasClick =
    allowClick &&
    pointerDownOnCanvas &&
    gameState.started &&
    !gameState.activeModal &&
    !elevRide.active &&
    Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) < 9;
  isDragging = false;
  lookPointerId = null;
  pointerDownOnCanvas = false;
  if (wasCanvasClick) {
    const clickedGift = pickReachableGift(e.clientX, e.clientY);
    if (clickedGift) {
      openGiftSurprise(clickedGift);
    }
  }
}

window.addEventListener('pointerup', (e) => finishCanvasPointer(e, true));
window.addEventListener('pointercancel', (e) => finishCanvasPointer(e, false));

renderer.domElement.addEventListener('wheel', (e) => {
  if (!gameState.started || gameState.activeModal || gameState.viewMode !== 'third') return;
  cameraDist = Math.max(3.5, Math.min(18, cameraDist + e.deltaY * 0.008));
}, { passive: true });

// 觸控虛擬搖桿與動作按鈕
const joyState = { active: false, pointerId: null, x: 0, y: 0, sprint: false };
const joyZone = document.getElementById('touch-joystick-zone');
const joyBase = joyZone.querySelector('.joystick-base');
const joyKnob = document.getElementById('joystick-knob');

function updateJoystickFromClient(clientX, clientY) {
  const rect = (joyBase || joyZone).getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = Math.max(28, rect.width * 0.36);
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyState.x = dx / maxR;
  joyState.y = dy / maxR;
}

joyZone.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  audio.init();
  joyState.active = true;
  joyState.pointerId = e.pointerId;
  joyZone.setPointerCapture(e.pointerId);
  updateJoystickFromClient(e.clientX, e.clientY);
});
joyZone.addEventListener('pointermove', (e) => {
  if (!joyState.active || (joyState.pointerId !== null && e.pointerId !== joyState.pointerId)) return;
  updateJoystickFromClient(e.clientX, e.clientY);
});
function resetJoystick(e) {
  if (e && joyState.pointerId !== null && e.pointerId !== joyState.pointerId) return;
  joyState.active = false;
  joyState.pointerId = null;
  joyState.x = 0;
  joyState.y = 0;
  joyKnob.style.transform = 'translate(0px, 0px)';
}
joyZone.addEventListener('pointerup', resetJoystick);
joyZone.addEventListener('pointercancel', resetJoystick);

document.getElementById('tbtn-interact').addEventListener('click', triggerInteract);
document.getElementById('tbtn-jump').addEventListener('click', () => {
  if (isGrounded) { velY = 7.4; isGrounded = false; }
});
document.getElementById('tbtn-sprint').addEventListener('click', (e) => {
  joyState.sprint = !joyState.sprint;
  e.target.style.background = joyState.sprint ? 'rgba(56,189,248,0.8)' : '';
});
document.getElementById('tbtn-crouch').addEventListener('click', () => { isCrouching = !isCrouching; });

// =========================================================================
// 13. 建築碰撞檢測（平滑貼牆滑行）
// =========================================================================
const PLAYER_RADIUS = 0.55;

function resolveCollisions(pos) {
  // 0a. 莊敬樓西／東樓梯間真實折返步行樓梯（1F~5F 任意樓層走入左側敞開鐵門即可真實步行上下各層檯面！）
  const zjStairRes = resolveZhuangjingStairwell(pos, floorBaseY);
  if (zjStairRes) {
    activeStairState = { type: 'zj', y: zjStairRes.y, floor: zjStairRes.floor, stair: zjStairRes.stair };
    playerFloor = zjStairRes.floor;
    return;
  }

  // 0b. 莊敬樓 2F 電梯出來左轉之「室內連通自強樓 1F 平台／2F 實體樓梯」（藏於建築內，東側向上 10 階至自強 2F，西側向下 7 階至自強 1F 平台！）
  const elevConnRes = resolveElev2FConnector(pos, floorBaseY, playerFloor);
  if (elevConnRes) {
    activeStairState = { type: 'elev-conn', y: elevConnRes.y, floor: elevConnRes.floor };
    playerFloor = elevConnRes.floor;
    return;
  }

  // 0b2. 自強樓 1F 架高連續走廊（y=2.4m，全長貫穿並跨過下方往工廠通道）與南側 12 階室外下樓梯
  const zq1FRes = resolveZiqiang1FNetwork(pos, floorBaseY, playerFloor);
  if (zq1FRes) {
    activeStairState = { type: 'zq-1f', y: zq1FRes.y, floor: 1, onStair: zq1FRes.onStair };
    playerFloor = 1;
    return;
  }

  // 0c. 敬業樓 1F ↔ 2F 兩座實體樓梯（中央連通右側往上樓梯、最左側東端上樓樓梯）
  const jyStairRes = resolveJingyeStairs(pos, floorBaseY, playerFloor);
  if (jyStairRes) {
    activeStairState = { type: 'jy-stair', y: jyStairRes.y, floor: jyStairRes.floor, id: jyStairRes.id, label: jyStairRes.label };
    playerFloor = jyStairRes.floor;
    return;
  }

  activeStairState = null;

  // 2F 包含莊敬樓 2F、自強樓 2F 走廊、自強 2F↔敬業 2F 連通空橋及往海洋圖書館 3F 斜向樓梯管道！
  if (playerFloor === 2) {
    clampToFloor2Network(pos);
    return;
  }
  // 6 = 特教大樓頂樓・祕密觀景台（安全圍欄範圍內自由漫遊賞煙火！）
  if (playerFloor === SPED_ROOFTOP_DECK.floorId) {
    pos.x = Math.max(SPED_ROOFTOP_DECK.minX, Math.min(SPED_ROOFTOP_DECK.maxX, pos.x));
    pos.z = Math.max(SPED_ROOFTOP_DECK.minZ, Math.min(SPED_ROOFTOP_DECK.maxZ, pos.z));
    return;
  }
  // 5F 包含莊敬樓 5F 陽台走廊＋學習中心與多功能討論室兩間可走入教室（學習中心需先輸入通關密語；和室需先解開 635 密碼鎖！）
  if (playerFloor === 5) {
    clampToFloor5Network(pos, learningCenterUnlocked, puzzleState.washiUnlocked);
    for (const ent of npcEntities) {
      if ((ent.data.floor || 1) !== 5) continue;
      const minDist = 0.36 + 0.36;
      const dx = pos.x - ent.data.x;
      const dz = pos.z - ent.data.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        const d = Math.sqrt(dSq) || 0.001;
        const push = (minDist - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
    clampToFloor5Network(pos);
    return;
  }
  // 3F~4F 莊敬樓陽台走廊（含西／東樓梯間左側敞開鐵門入口，可直接走入上下樓！）
  if (playerFloor >= 3) {
    clampToUpperCorridor34(pos);
    return;
  }

  const resolveBox = (b) => {
    const minX = b.minX - PLAYER_RADIUS;
    const maxX = b.maxX + PLAYER_RADIUS;
    const minZ = b.minZ - PLAYER_RADIUS;
    const maxZ = b.maxZ + PLAYER_RADIUS;
    if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
      const penLeft = pos.x - minX;
      const penRight = maxX - pos.x;
      const penTop = pos.z - minZ;
      const penBottom = maxZ - pos.z;
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);
      if (minPen === penLeft) pos.x = minX;
      else if (minPen === penRight) pos.x = maxX;
      else if (minPen === penTop) pos.z = minZ;
      else pos.z = maxZ;
    }
  };

  const resolveCircle = (cx, cz, r) => {
    const minDist = r + PLAYER_RADIUS;
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = (minDist - dist) / dist;
        pos.x += dx * push;
        pos.z += dz * push;
      } else {
        pos.z += minDist;
      }
    }
  };

  // 多次疊代碰撞推回，確保所有建築、圍牆、一樓水槽、汽機車、柱子、樹幹與 NPC 絕對無法穿過！
  for (let iter = 0; iter < 3; iter++) {
    pos.x = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, pos.x));
    pos.z = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, pos.z));
    clampToCoastalBoundary(pos);

    for (const b of BUILDING_COLLIDERS) resolveBox(b);
    if (campus.propColliders) {
      for (const p of campus.propColliders) resolveBox(p);
    }
    if (campus.propCircleColliders) {
      for (const c of campus.propCircleColliders) resolveCircle(c.cx, c.cz, c.r);
    }
    for (const ent of npcEntities) {
      if ((ent.data.floor || 1) !== 1) continue;
      resolveCircle(ent.data.x, ent.data.z, 0.42);
    }
  }
}

function updateElevatorRide(dt) {
  const now = performance.now();

  // 走出電梯後的關門收尾動畫
  if (!elevRide.active && elevRide.closingFloor) {
    const t = Math.min(1, (now - elevRide.closingStartMs) / 500);
    campus.elevatorRig.setDoorOpen(elevRide.closingFloor, 1 - t);
    if (t >= 1) elevRide.closingFloor = null;
    return false;
  }
  if (!elevRide.active) return false;

  const phaseSec = (now - elevRide.phaseStartMs) / 1000;
  const fromY = ELEVATOR_CONFIG.floorHeights[elevRide.fromFloor];
  const toY = ELEVATOR_CONFIG.floorHeights[elevRide.toFloor];
  const cabinCenter = new THREE.Vector3(ELEVATOR_CONFIG.shaftX, fromY, ELEVATOR_CONFIG.shaftZ);

  if (elevRide.phase === 'opening_in') {
    const t = Math.min(1, phaseSec / 0.4);
    campus.elevatorRig.setDoorOpen(elevRide.fromFloor, t);
    if (t >= 1) {
      elevRide.phase = 'entering';
      elevRide.phaseStartMs = now;
      elevRide.startPos.copy(playerPos);
    }
  } else if (elevRide.phase === 'entering') {
    const t = Math.min(1, phaseSec / 0.55);
    playerPos.lerpVectors(elevRide.startPos, cabinCenter, t);
    playerYaw = 0; // 進入車廂並轉身面對北側電梯門
    playerChar.updateAnimation(dt, 5, false, true, false);
    if (t >= 1) {
      if (elevRide.autoTargetFloor !== null && elevRide.autoTargetFloor !== elevRide.fromFloor) {
        // 自動帶我走模式：直接關門並開往目標樓層，不跳出詢問或樓層按鈕視窗！
        elevRide.toFloor = elevRide.autoTargetFloor;
        elevRide.phase = 'closing';
        elevRide.phaseStartMs = now;
        audio.playElevatorChime(false);
        elElevHudDir.textContent = elevRide.toFloor > elevRide.fromFloor
          ? `▲ 關門中（自動前往 ${elevRide.toFloor}F）`
          : `▼ 關門中（自動前往 ${elevRide.toFloor}F）`;
      } else {
        // 手動搭電梯模式：走進車廂後停下，彈出右側樓層按鈕讓玩家親手按樓層！
        elevRide.phase = 'inside_panel';
        elevRide.phaseStartMs = now;
        openElevatorCabinStep();
      }
    }
  } else if (elevRide.phase === 'inside_panel') {
    playerPos.copy(cabinCenter);
    playerYaw = 0;
    playerChar.updateAnimation(dt, 0, false, true, false);
  } else if (elevRide.phase === 'closing') {
    const t = Math.min(1, phaseSec / 0.4);
    campus.elevatorRig.setDoorOpen(elevRide.fromFloor, 1 - t);
    playerChar.updateAnimation(dt, 0, false, true, false);
    if (t >= 1) {
      elevRide.phase = 'moving';
      elevRide.phaseStartMs = now;
      elElevHudDir.textContent = elevRide.toFloor > elevRide.fromFloor
        ? `▲ 電梯上升中（前往 ${elevRide.toFloor}F）`
        : `▼ 電梯下降中（前往 ${elevRide.toFloor}F）`;
    }
  } else if (elevRide.phase === 'moving') {
    const dur = Math.max(1.2, Math.abs(elevRide.toFloor - elevRide.fromFloor) * 0.6);
    const rawT = Math.min(1, phaseSec / dur);
    // 平滑加減速（smoothstep）
    const ease = rawT * rawT * (3 - 2 * rawT);
    const curY = fromY + (toY - fromY) * ease;
    elevRide.cabinY = curY;
    playerPos.set(ELEVATOR_CONFIG.shaftX, curY, ELEVATOR_CONFIG.shaftZ);
    campus.elevatorRig.setCabinY(curY);
    playerChar.updateAnimation(dt, 0, false, true, false);

    // 即時更新數位樓層顯示器
    const approxFloor = Math.max(1, Math.min(5, Math.round(curY / 3.7) + 1));
    elElevHudFloor.textContent = `${approxFloor}F`;

    if (rawT >= 1) {
      elevRide.phase = 'opening_out';
      elevRide.phaseStartMs = now;
      playerFloor = elevRide.toFloor;
      floorBaseY = toY;
      audio.playElevatorChime(true);
      elElevHudDir.textContent = `✓ 已抵達 ${elevRide.toFloor}F`;
      elElevHudFloor.textContent = `${elevRide.toFloor}F`;
    }
  } else if (elevRide.phase === 'opening_out') {
    const t = Math.min(1, phaseSec / 0.45);
    campus.elevatorRig.setDoorOpen(elevRide.toFloor, t);
    playerChar.updateAnimation(dt, 0, false, true, false);
    if (t >= 1) {
      elevRide.phase = 'exiting';
      elevRide.phaseStartMs = now;
      elevRide.startPos.copy(playerPos);
    }
  } else if (elevRide.phase === 'exiting') {
    const t = Math.min(1, phaseSec / 0.5);
    const exitCfg = elevRide.toFloor === 1 ? ELEVATOR_CONFIG.entry1F : ELEVATOR_CONFIG.entryUpper;
    const exitVec = new THREE.Vector3(exitCfg.x, toY, exitCfg.z);
    playerPos.lerpVectors(elevRide.startPos, exitVec, t);
    playerYaw = exitCfg.yaw;
    playerChar.updateAnimation(dt, 5, false, true, false);
    if (t >= 1) {
      const wasAutoElev = elevRide.autoTargetFloor !== null;
      elevRide.active = false;
      elevRide.phase = 'idle';
      elevRide.autoTargetFloor = null;
      activeStairState = null;
      elevRide.closingFloor = elevRide.toFloor;
      elevRide.closingStartMs = now;
      elevRide.wasNearElevator = true; // 剛走出電梯不重複立即詢問，走開再回來會再次詢問
      cameraYaw = exitCfg.yaw;
      cameraPitch = -0.04;
      elElevRideHud.classList.add('hidden');
      if (wasAutoElev && nav.isAutoWalking()) {
        nav.advancePastElevator(elevRide.toFloor);
        autoWalkGuard.reset();
        showToast(`🛗 已抵達 ${elevRide.toFloor}F，繼續自動帶路前往「${nav.getTargetName()}」...`, 2800);
      } else if (elevRide.toFloor === elevRide.fromFloor) {
        showToast(`🚪 已走出電梯，留在 ${elevRide.toFloor}F`, 2200);
      } else if (elevRide.toFloor === 5) {
        showToast('🎉 已抵達莊敬樓 5F！電梯正前方即是「網路控制室」，往右沿洗手槽走廊可走到男廁與女廁', 4600);
      } else if (elevRide.toFloor === 2) {
        showToast('🛗 已抵達莊敬樓 2F！電梯出來左轉設有連通樓梯，可步行前往自強樓 1F 與 2F！', 4200);
      } else if (elevRide.toFloor === 1) {
        showToast('🛗 已回到莊敬樓 1F 電梯口！', 2400);
      } else {
        showToast(`🛗 已抵達莊敬樓 ${elevRide.toFloor}F 陽台走廊！`, 2800);
      }
    }
  }

  // 室內密閉電梯車廂內觀景相機（平穩跟隨並直視北側電梯門開啟迎接 5F 網路控制室！）
  playerChar.root.position.copy(playerPos);
  playerChar.root.rotation.y = playerYaw;
  if (gameState.viewMode === 'first') {
    const eyeY = playerPos.y + 1.56;
    camera.position.set(playerPos.x, eyeY, playerPos.z);
    camera.lookAt(playerPos.x, eyeY, playerPos.z - 12);
  } else {
    // 位於車廂後側內緣，避免穿出建築實體外牆，並清楚看見角色與開啟的電梯門
    const insideCam = new THREE.Vector3(
      ELEVATOR_CONFIG.shaftX,
      playerPos.y + 1.92,
      ELEVATOR_CONFIG.shaftZ + 1.15
    );
    camera.position.lerp(insideCam, Math.min(1, dt * 10));
    camera.lookAt(ELEVATOR_CONFIG.shaftX, playerPos.y + 1.45, ELEVATOR_CONFIG.shaftZ - 3.2);
  }
  return true;
}

// =========================================================================
// 14. 主動畫迴圈
// =========================================================================
const clock = new THREE.Clock();
let minimapTick = 0;
let nearbyOccluders = [];
let lastOccX = Infinity;
let lastOccY = Infinity;
let lastOccZ = Infinity;

function getNearbyCameraOccluders(pos) {
  const all = campus.cameraOccluders;
  if (!all || all.length === 0) return nearbyOccluders;
  const dx = pos.x - lastOccX;
  const dy = pos.y - lastOccY;
  const dz = pos.z - lastOccZ;
  if (dx * dx + dy * dy + dz * dz < 1.0 && nearbyOccluders.length > 0) {
    return nearbyOccluders;
  }
  lastOccX = pos.x;
  lastOccY = pos.y;
  lastOccZ = pos.z;
  const range = Math.max(22, cameraDist + 6);
  const out = [];
  for (let i = 0; i < all.length; i++) {
    const obj = all[i];
    const b = obj.userData._worldBox;
    if (!b) { out.push(obj); continue; }
    if (
      b.max.x >= pos.x - range && b.min.x <= pos.x + range &&
      b.max.z >= pos.z - range && b.min.z <= pos.z + range &&
      b.max.y >= pos.y - 6 && b.min.y <= pos.y + 12
    ) {
      out.push(obj);
    }
  }
  nearbyOccluders = out;
  return nearbyOccluders;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;
  const isLite = gameState.qualityMode === 'lite';

  // 1. 更新天氣、海浪、動態室內剔除、夜間彩虹橋造型煙火與校園動畫
  weather.update(dt, elapsed, gameState.started ? playerPos : new THREE.Vector3(0, 0, 0));
  campus.updateCampusAnimations(elapsed, dt, weather.state, weather.state.nightFactor, isLite);
  campus.updateInteriorVisibility(gameState.started ? playerFloor : 1, gameState.started ? playerPos : null);
  fireworks.update(dt, elapsed, weather.state.nightFactor, isLite);

  // 下雨時僅於戶外無遮蔽區域自動撐傘；凡進入任何室內教室、電梯、樓梯間、穿堂、走廊或雨遮下皆自動收傘！
  const isRaining = weather.state.mode === 'rainy';
  const underRoofNow = weather.isUnderRoof(playerPos.x, playerPos.y + 1.0, playerPos.z);
  const playerIn5FRoom = playerFloor === 5 && playerPos.z < -28.0;
  const playerSheltered =
    underRoofNow ||
    elevRide.active ||
    (Boolean(activeStairState) && !(activeStairState.type === 'zq-1f' && activeStairState.onStair)) ||
    playerIn5FRoom;
  if (playerChar) playerChar.setUmbrella(isRaining && !playerSheltered);
  for (const ent of npcEntities) {
    const npcUnderRoof = weather.isUnderRoof(ent.char.root.position.x, ent.char.root.position.y + 1.0, ent.char.root.position.z);
    ent.char.setUmbrella(isRaining && !ent.data.indoor && !npcUnderRoof);
    // NPC 待機微動；若正在對話則面向玩家
    if (gameState.activeNpc === ent) {
      const targetYaw = Math.atan2(playerPos.x - ent.data.x, playerPos.z - ent.data.z) + Math.PI;
      ent.char.root.rotation.y += (targetYaw - ent.char.root.rotation.y) * Math.min(1, dt * 6);
      ent.char.updateAnimation(dt, 0, false, true, true);
    } else {
      ent.char.root.rotation.y += (ent.baseYaw - ent.char.root.rotation.y) * Math.min(1, dt * 3);
      ent.char.updateAnimation(dt, 0, false, true, false);
    }
  }

  // 2. 開場畫面：優雅高空盤旋俯瞰整個澎水校園與蔚藍澎湖海灣！
  if (!gameState.started) {
    const orbitAngle = elapsed * 0.12 - 0.65;
    const radius = 115;
    camera.position.set(
      Math.cos(orbitAngle) * radius,
      54 + Math.sin(elapsed * 0.25) * 6,
      Math.sin(orbitAngle) * radius + 12
    );
    camera.lookAt(-6, 4, 8);
    renderer.render(scene, camera);
    return;
  }

  // 3. 若正在搭乘電梯，交由電梯動畫狀態機接管
  if (updateElevatorRide(dt)) {
    elInteractPrompt.classList.add('hidden');
    audio.update(elapsed, playerPos, weather.state);
    renderer.render(scene, camera);
    return;
  }

  // 3b. 遊戲中玩家移動與自動導航
  let moveForward = 0;
  let moveRight = 0;
  if (!gameState.activeModal) {
    if (keys.has('KeyW') || keys.has('ArrowUp')) moveForward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveForward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveRight += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveRight -= 1;

    if (joyState.active) {
      moveForward -= joyState.y;
      moveRight += joyState.x;
    }
  }

  const navAuto = nav.update(dt, elapsed, playerPos, playerFloor, (doneName) => {
    elHudNavStatus.classList.add('hidden');
    autoWalkGuard.reset();
    showToast(`🎉 已抵達目的地「${doneName}」！`, 3200);
  });

  // 使用者手動按鍵時中止自動帶路
  if ((Math.abs(moveForward) > 0.05 || Math.abs(moveRight) > 0.05) && nav.isAutoWalking()) {
    nav.stopAutoWalk();
    autoWalkGuard.reset();
  }

  const isSprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || joyState.sprint;
  const moveSpeed = isCrouching ? 3.2 : (isSprinting ? 10.5 : 6.2);
  let actualSpeed = 0;

  if (examWalkState.active) {
    // 正在自動走路去隔壁教室坐下寫考卷，或考完走回學習中心教學區
    if (examWalkState.phase === 'walking') {
      const wps = examWalkState.waypoints || EXAM_WALK_WAYPOINTS;
      const target = wps[examWalkState.wpIdx];
      const dx = target.x - playerPos.x;
      const dz = target.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      const walkSpd = 4.2;
      if (dist < 0.22) {
        playerPos.x = target.x;
        playerPos.z = target.z;
        examWalkState.wpIdx++;
        if (examWalkState.wpIdx >= wps.length) {
          if (examWalkState.mode === 'to-learning-center') {
            examWalkState.phase = 'arrived-turn';
            examWalkState.sitTimer = 0;
          } else {
            examWalkState.phase = 'sitting';
            examWalkState.sitTimer = 0;
          }
        }
      } else {
        const nx = dx / dist;
        const nz = dz / dist;
        playerPos.x += nx * Math.min(dist, walkSpd * dt);
        playerPos.z += nz * Math.min(dist, walkSpd * dt);
        actualSpeed = walkSpd;
        const desiredYaw = Math.atan2(-nx, -nz);
        let diff = desiredYaw - playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerYaw += diff * Math.min(1, dt * 10);
        cameraYaw += diff * Math.min(1, dt * 5);
      }
      isCrouching = false;
    } else if (examWalkState.phase === 'sitting') {
      // 面向六角討論桌並緩緩坐下！
      const targetYaw = -Math.PI / 2;
      let diff = targetYaw - playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerYaw += diff * Math.min(1, dt * 10);
      cameraYaw += diff * Math.min(1, dt * 6);
      isCrouching = true;
      isSeatedForExam = true;
      examWalkState.sitTimer += dt;
      if (examWalkState.sitTimer >= 0.65) {
        examWalkState.active = false;
        examWalkState.phase = 'idle';
        openModal('exam');
      }
    } else if (examWalkState.phase === 'arrived-turn') {
      // 抵達學習中心後方（西側）教學區後，面向 U 型桌與問號盒子方向並交還控制權
      const targetYaw = Math.atan2(5.62 - 3.2, 34.86 - 33.6);
      let diff = targetYaw - playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerYaw += diff * Math.min(1, dt * 10);
      cameraYaw += diff * Math.min(1, dt * 6);
      examWalkState.sitTimer += dt;
      if (examWalkState.sitTimer >= 0.55) {
        examWalkState.active = false;
        examWalkState.phase = 'idle';
        showToast('🔍 到隔壁後方教學區囉！快在 U 型桌附近找找「問號盒子」吧！', 4200);
      }
    }
  } else if (Math.abs(moveForward) > 0.01 || Math.abs(moveRight) > 0.01) {
    if (isSeatedForExam) {
      isSeatedForExam = false;
      isCrouching = false;
    }
    const fwdX = -Math.sin(cameraYaw);
    const fwdZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    let dx = fwdX * moveForward + rightX * moveRight;
    let dz = fwdZ * moveForward + rightZ * moveRight;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;

    playerPos.x += dx * moveSpeed * dt;
    playerPos.z += dz * moveSpeed * dt;
    resolveCollisions(playerPos);
    actualSpeed = moveSpeed;

    // 人物平滑轉向移動方向（角色模型以 -Z 為正面）
    const desiredYaw = Math.atan2(-dx, -dz);
    let diff = desiredYaw - playerYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    playerYaw += diff * Math.min(1, dt * 12);
  } else if (navAuto && navAuto.action === 'elevator') {
    startAutoElevatorRide(navAuto.toFloor);
  } else if (navAuto && navAuto.autoWalk) {
    const wp = navAuto.waypoint;
    // 自動帶我走前往 5F 學習中心時，若尚未輸入通關密語，停在門外並彈出密語輸入視窗，驗證通過後自動繼續走進室內！
    if (
      !learningCenterUnlocked &&
      playerFloor === 5 &&
      wp &&
      (wp.id === 'zj-5f-door-in' || wp.id === 'learning-center')
    ) {
      resumeAutoWalkAfterUnlock = true;
      wasNearResDoor = true;
      nav.stopAutoWalk();
      autoWalkGuard.reset();
      openPassphraseModal();
    } else {
      if (wp && autoWalkGuard.lastWpId !== wp.id) {
        autoWalkGuard.lastWpId = wp.id;
        autoWalkGuard.stuckSec = 0;
      }
      const autoSpeed = (wp?.tight || activeStairState) ? 4.8 : 6.8;
      const prevX = playerPos.x;
      const prevZ = playerPos.z;
      let stepDirX = navAuto.dirX;
      let stepDirZ = navAuto.dirZ;

      // 防卡關：若遇到起點附近的車子、長椅或牆角暫時受阻，先側向滑繞，超過 0.85 秒則平順貼近路徑中線！
      if (autoWalkGuard.stuckSec > 0.35 && autoWalkGuard.stuckSec <= 0.85) {
        const side = autoWalkGuard.steerSide;
        stepDirX = navAuto.dirX * 0.45 - navAuto.dirZ * 0.88 * side;
        stepDirZ = navAuto.dirZ * 0.45 + navAuto.dirX * 0.88 * side;
        const sl = Math.hypot(stepDirX, stepDirZ) || 1;
        stepDirX /= sl;
        stepDirZ /= sl;
      }

      playerPos.x += stepDirX * autoSpeed * dt;
      playerPos.z += stepDirZ * autoSpeed * dt;
      resolveCollisions(playerPos);

      const moved = Math.hypot(playerPos.x - prevX, playerPos.z - prevZ);
      if (dt > 0.001 && moved < autoSpeed * dt * 0.25) {
        autoWalkGuard.stuckSec += dt;
        if (autoWalkGuard.stuckSec > 0.85 && wp) {
          const glideStep = Math.min(autoSpeed * dt, Math.hypot(wp.x - playerPos.x, wp.z - playerPos.z));
          playerPos.x += navAuto.dirX * glideStep;
          playerPos.z += navAuto.dirZ * glideStep;
          if (autoWalkGuard.stuckSec > 1.4) {
            autoWalkGuard.steerSide *= -1;
            autoWalkGuard.stuckSec = 0.4;
          }
        }
      } else {
        autoWalkGuard.stuckSec = Math.max(0, autoWalkGuard.stuckSec - dt * 2.5);
      }

      actualSpeed = autoSpeed;
      const desiredYaw = Math.atan2(-navAuto.dirX, -navAuto.dirZ);
      let diff = desiredYaw - playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerYaw += diff * Math.min(1, dt * 8);
      cameraYaw += diff * Math.min(1, dt * 3);
    }
  }

  // 即時更新所在地面高度（優先套用真實樓梯間／2F 連通樓梯連續踏階高度；其餘依樓層地形計算！）
  if (activeStairState) {
    floorBaseY = activeStairState.y;
  } else {
    floorBaseY = playerFloor === 1
      ? getGroundHeight(playerPos.x, playerPos.z)
      : (playerFloor === 2
        ? getFloor2Elevation(playerPos.x, playerPos.z)
        : (playerFloor === 5
          ? getFloor5Elevation(playerPos.x, playerPos.z)
          : (playerFloor === SPED_ROOFTOP_DECK.floorId ? SPED_ROOFTOP_DECK.y : (ELEVATOR_CONFIG.floorHeights[playerFloor] ?? 0))));
  }

  // 5F 多功能討論室白門＋資源班教室（學習中心）東西雙門自動開合動畫（學習中心須先解鎖通關密語才會開門！）
  const animateDoor = (pivot, doorX, doorZ, unlocked = true) => {
    if (!pivot) return;
    const dist = playerFloor === 5 ? Math.hypot(playerPos.x - doorX, playerPos.z - doorZ) : 99;
    const targetRot = (unlocked && dist < 2.6) ? 1.48 : 0; // 朝室內(-Z)順暢向內推開
    pivot.rotation.y += (targetRot - pivot.rotation.y) * Math.min(1, dt * 8);
  };
  animateDoor(campus.discussionDoorPivot, FLOOR5_DISCUSSION_ROOM.doorX, FLOOR5_DISCUSSION_ROOM.doorZ, true);
  animateDoor(campus.resourceWestDoorPivot, FLOOR5_RESOURCE_ROOM.westDoorX, FLOOR5_RESOURCE_ROOM.doorZ, learningCenterUnlocked);
  animateDoor(campus.resourceEastDoorPivot, FLOOR5_RESOURCE_ROOM.eastDoorX, FLOOR5_RESOURCE_ROOM.doorZ, learningCenterUnlocked);

  // 和室雙開滑門解鎖後平滑收進西側牆內口袋（絕不凸出穿進隔壁多功能討論室！）
  if (campus.washiDoorLPivot && campus.washiDoorRPivot) {
    const targetLX = puzzleState.washiUnlocked ? 5.76 : 6.58;
    const targetRX = puzzleState.washiUnlocked ? 5.84 : 7.46;
    const targetRZ = puzzleState.washiUnlocked ? -34.59 : -34.52;
    campus.washiDoorLPivot.position.x += (targetLX - campus.washiDoorLPivot.position.x) * Math.min(1, dt * 5.5);
    campus.washiDoorRPivot.position.x += (targetRX - campus.washiDoorRPivot.position.x) * Math.min(1, dt * 5.5);
    campus.washiDoorRPivot.position.z += (targetRZ - campus.washiDoorRPivot.position.z) * Math.min(1, dt * 5.5);
  }
  if (elFwCtrlHud) {
    elFwCtrlHud.classList.toggle('hidden', !puzzleState.fireworkControlUnlocked);
  }

  // 重力與跳躍（依目前地形／樓層高度 floorBaseY 平滑落地與上下階梯／斜坡）
  if (!isGrounded || playerPos.y > floorBaseY + 0.22) {
    velY -= 21 * dt;
    playerPos.y += velY * dt;
    if (playerPos.y <= floorBaseY) {
      playerPos.y = floorBaseY;
      velY = 0;
      isGrounded = true;
    }
  } else {
    playerPos.y = floorBaseY;
    velY = 0;
    isGrounded = true;
  }

  // 更新角色模型與動畫
  playerChar.root.position.copy(playerPos);
  playerChar.root.rotation.y = playerYaw;
  playerChar.updateAnimation(dt, actualSpeed, isCrouching, isGrounded, false);
  fpHands.update(dt, actualSpeed);

  // 4. 更新相機（第一人稱 / 第三人稱）
  if (gameState.viewMode === 'first') {
    const eyeY = playerPos.y + (isCrouching ? 1.15 : 1.56);
    camera.position.set(playerPos.x, eyeY, playerPos.z);
    const lookX = playerPos.x - Math.sin(cameraYaw) * Math.cos(cameraPitch) * 10;
    const lookY = eyeY + Math.sin(cameraPitch) * 10;
    const lookZ = playerPos.z - Math.cos(cameraYaw) * Math.cos(cameraPitch) * 10;
    camera.lookAt(lookX, lookY, lookZ);
    playerYaw = cameraYaw;
  } else {
    const targetY = playerPos.y + 1.55;
    const isRooftop = playerFloor === SPED_ROOFTOP_DECK.floorId;
    const isUpperCorridor = playerFloor >= 2 && !isRooftop && !activeStairState;
    const effDist = activeStairState
      ? Math.min(cameraDist, activeStairState.type === 'zq-1f' ? 3.8 : (activeStairState.type === 'zj' ? 2.35 : 2.55))
      : (isUpperCorridor ? Math.min(cameraDist, 3.8) : cameraDist);
    const horiz = Math.cos(-cameraPitch) * effDist;
    const vert = Math.sin(-cameraPitch) * effDist;
    let camX = playerPos.x + Math.sin(cameraYaw) * horiz;
    let camZ = playerPos.z + Math.cos(cameraYaw) * horiz;
    const yLift = activeStairState ? 0.38 : (isUpperCorridor ? 0.52 : 1.15);
    let camY = Math.max(floorBaseY + 0.72, targetY + vert + yLift);

    // 1. 偵測頭頂是否有樓板／穿堂遮蔽（僅針對玩家周圍 22m 內建築快取清單，效能提升 30 倍！）
    const activeOccluders = getNearbyCameraOccluders(playerPos);
    _camPivot.set(playerPos.x, targetY, playerPos.z);
    let maxAllowedCamY = activeStairState
      ? floorBaseY + 2.85
      : (isUpperCorridor ? floorBaseY + 3.05 : Infinity);
    if (activeOccluders.length > 0) {
      camRaycaster.set(_camPivot, _camUp);
      camRaycaster.near = 0.05;
      camRaycaster.far = 3.2;
      const ceilHits = camRaycaster.intersectObjects(activeOccluders, false);
      if (ceilHits.length > 0) {
        maxAllowedCamY = Math.min(maxAllowedCamY, ceilHits[0].point.y - 0.35);
      }
    }
    camY = Math.min(camY, maxAllowedCamY);

    // 2. 樓梯間、2F 連通樓梯、莊敬樓陽台走廊與 5F 兩間室內教室邊界防穿牆保底
    const in5FRoom = !activeStairState && playerFloor === 5 && playerPos.z < -28.15 && playerPos.x >= -8.0 && playerPos.x <= 16.7;
    if (activeStairState && activeStairState.type === 'zj') {
      const swx = activeStairState.stair.x;
      camX = Math.max(swx - 1.35, Math.min(swx + 1.35, camX));
      camZ = Math.max(-37.35, Math.min(-27.6, camZ));
    } else if (activeStairState && activeStairState.type === 'elev-conn') {
      camX = Math.max(-31.45, Math.min(-28.35, camX));
      camZ = Math.max(-27.45, Math.min(-18.1, camZ));
    } else if (activeStairState && activeStairState.type === 'zq-1f') {
      if (!activeStairState.onStair) {
        camX = Math.max(-27.75, camX);
      }
    } else if (activeStairState && activeStairState.type === 'jy-stair') {
      if (activeStairState.id === 'center') {
        camX = Math.max(0.25, Math.min(2.35, camX));
      } else {
        camX = Math.max(29.85, Math.min(33.65, camX));
      }
      camZ = Math.max(24.35, Math.min(33.4, camZ));
    } else if (in5FRoom) {
      if (playerPos.x >= 8.0) {
        camX = Math.max(8.35, Math.min(16.35, camX));
      } else {
        camX = Math.max(-7.65, Math.min(7.65, camX));
      }
      camZ = Math.max(-37.45, Math.min(-28.15, camZ));
      camY = Math.min(camY, FLOOR5_DISCUSSION_ROOM.baseY + 3.1);
    } else if (isUpperCorridor && playerPos.z < -24.0) {
      camZ = Math.max(camZ, -27.65);
      camX = Math.max(camX, playerFloor === 2 ? -31.55 : -27.65);
      if (playerFloor >= 3 && camX < -24.1 && camZ > -24.75) {
        camZ = -24.75;
      }
    } else if (isUpperCorridor && playerFloor === 2 && playerPos.x <= -25.8 && playerPos.z >= -21.0 && playerPos.z <= 24.4) {
      // 自強樓 2F 東側走廊：防止相機往西穿透進教室牆面
      camX = Math.max(-27.75, camX);
    }

    // 3. 三射線防穿牆與防遮蔽檢測（中央＋左右偏移，遇到任何建築牆體或樓板立刻拉近，絕不穿透也不遮擋人物！）
    _camDesired.set(camX, camY, camZ);
    _camDir.subVectors(_camDesired, _camPivot);
    const desiredLen = _camDir.length();
    let targetSafeDist = desiredLen;

    if (desiredLen > 0.1 && activeOccluders.length > 0) {
      _camDir.divideScalar(desiredLen);
      _camRight.crossVectors(_camDir, _camUp);
      if (_camRight.lengthSq() > 0.0001) _camRight.normalize();
      else _camRight.set(1, 0, 0);

      let closestHit = desiredLen + 0.5;
      const offsets = isLite ? [0] : [0, -0.26, 0.26];
      for (const off of offsets) {
        _camOrigin.copy(_camPivot).addScaledVector(_camRight, off);
        camRaycaster.set(_camOrigin, _camDir);
        camRaycaster.near = 0.08;
        camRaycaster.far = desiredLen + 0.35;
        const hits = camRaycaster.intersectObjects(activeOccluders, false);
        if (hits.length > 0 && hits[0].distance < closestHit) {
          closestHit = hits[0].distance;
        }
      }
      if (closestHit < desiredLen + 0.32) {
        targetSafeDist = Math.max(1.05, closestHit - 0.42);
      }
    }

    // 遇到障礙物立刻拉近至安全距離（絕不穿牆或穿樓層），離開障礙物後再平滑回彈
    if (targetSafeDist < currentCamDist) {
      currentCamDist = targetSafeDist;
    } else {
      currentCamDist += (targetSafeDist - currentCamDist) * Math.min(1, dt * 7.5);
    }

    _camSafePos.copy(_camPivot).addScaledVector(_camDir, currentCamDist);
    _camSafePos.y = Math.max(floorBaseY + 0.55, Math.min(_camSafePos.y, maxAllowedCamY));
    if (targetSafeDist < desiredLen - 0.08) {
      camera.position.copy(_camSafePos);
    } else {
      camera.position.lerp(_camSafePos, Math.min(1, dt * 14));
    }
    camera.lookAt(playerPos.x, targetY + (currentCamDist < 1.8 ? 0.08 : 0), playerPos.z);
  }

  // 5. 偵測附近最近的電梯、NPC 或景點，顯示互動提示與目前區域名稱
  let foundTarget = null;

  // 5a. 莊敬・自強連通電梯互動偵測：必須走到電梯門前方「地上發光圓圈」內才會詢問是否搭乘！
  const distElevPad = Math.hypot(playerPos.x - ELEVATOR_CONFIG.padX, playerPos.z - ELEVATOR_CONFIG.padZ);
  if (distElevPad > ELEVATOR_CONFIG.padRadius + 0.45) {
    elevRide.wasNearElevator = false;
  }
  if (
    distElevPad <= ELEVATOR_CONFIG.padRadius &&
    !elevRide.wasNearElevator &&
    !gameState.activeModal &&
    !gameState.activeNpc &&
    !elevRide.closingFloor &&
    !nav.isAutoWalking()
  ) {
    openElevatorPanel();
  }
  if (distElevPad <= ELEVATOR_CONFIG.padRadius + 0.55) {
    foundTarget = { type: 'elevator', data: { floor: playerFloor } };
  }

  // 5b. 莊敬樓各樓層（1F~5F）西／東樓梯間互動偵測（位於走廊外側時仍保留 E 快捷選樓；直接走入左側敞開鐵門即可真實步行上下 1F~5F！）
  if (!foundTarget && !activeStairState && playerPos.z >= -27.85 && playerPos.z <= -24.5) {
    for (const sw of ZHUANGJING_STAIRWELLS) {
      if (Math.hypot(playerPos.x - sw.x, playerPos.z - sw.z) <= sw.radius) {
        foundTarget = { type: 'zj-stair', data: sw };
        break;
      }
    }
  }

  // 5b2. 自強樓南側 1F ↔ 2F 連通樓梯管道入口偵測
  if (!foundTarget && playerFloor === 1) {
    const p1 = SKYBRIDGE_STAIR_ACCESS.pad1F;
    if (Math.hypot(playerPos.x - p1.x, playerPos.z - p1.z) <= p1.radius) {
      foundTarget = { type: 'skybridge-up' };
    }
  } else if (!foundTarget && playerFloor === 2) {
    const p2 = SKYBRIDGE_STAIR_ACCESS.pad2F;
    if (Math.hypot(playerPos.x - p2.x, playerPos.z - p2.z) <= p2.radius) {
      foundTarget = { type: 'skybridge-down' };
    }
  }

  // 5b3. 莊敬樓 5F 學習中心（資源班）前後門口通關密語偵測：未解鎖前走近門口自動請玩家輸入春聯通關密語！
  if (playerFloor === 5 && !learningCenterUnlocked && !activeStairState) {
    const dEast = Math.hypot(playerPos.x - FLOOR5_RESOURCE_ROOM.eastDoorX, playerPos.z - (-27.15));
    const dWest = Math.hypot(playerPos.x - FLOOR5_RESOURCE_ROOM.westDoorX, playerPos.z - (-27.15));
    const minDoorDist = Math.min(dEast, dWest);
    if (minDoorDist > 1.85) {
      wasNearResDoor = false;
    }
    if (
      minDoorDist <= 1.15 &&
      !wasNearResDoor &&
      !gameState.activeModal &&
      !gameState.activeNpc &&
      !elevRide.active &&
      !nav.isAutoWalking()
    ) {
      wasNearResDoor = true;
      openPassphraseModal();
    }
    if (!foundTarget && minDoorDist <= 1.75) {
      foundTarget = { type: 'res-door-locked' };
    }
  } else {
    wasNearResDoor = false;
  }

  // 5b4. 和室門口 3 位數密碼鎖偵測：未解鎖前經過和室門時，詢問要不要解鎖或繼續逛逛！
  if (playerFloor === 5 && learningCenterUnlocked && !puzzleState.washiUnlocked && playerPos.z < -28.0) {
    const dWashi = Math.hypot(playerPos.x - FLOOR5_RESOURCE_ROOM.tatamiDoorX, playerPos.z - FLOOR5_RESOURCE_ROOM.tatamiDoorZ);
    if (dWashi > 2.3) {
      wasNearWashi = false;
    }
    if (
      dWashi <= 1.55 &&
      !wasNearWashi &&
      !gameState.activeModal &&
      !gameState.activeNpc &&
      !elevRide.active
    ) {
      wasNearWashi = true;
      openModal('washiAsk');
    }
    if (!foundTarget && dWashi <= 2.2) {
      foundTarget = { type: 'washi-lock' };
    }
  } else {
    wasNearWashi = false;
  }

  // 5c. 偵測同樓層 NPC（1F 戶外 NPC 與 5F 學習中心三位女老師皆可按 E 對話；室內老師需走進室內才觸發，避免在走廊隔牆誤觸！）
  if (!foundTarget) {
    let closestNpcDist = playerFloor === 5 ? 3.2 : 4.6;
    for (const ent of npcEntities) {
      if ((ent.data.floor || 1) !== playerFloor) continue;
      if (ent.data.indoor && !playerIn5FRoom) continue;
      const d = Math.hypot(playerPos.x - ent.data.x, playerPos.z - ent.data.z);
      if (d < closestNpcDist) {
        closestNpcDist = d;
        foundTarget = { type: 'npc', data: ent };
      }
    }
  }

  // 5d. 高樓層與真實樓梯間顯示對應位置；地面層偵測景點
  if (activeStairState && activeStairState.type === 'zj') {
    const sw = activeStairState.stair;
    elHudLocation.textContent = `目前位置：莊敬樓 ${sw.label}（目前約 ${playerFloor}F・可直接步行上下 1F~5F 各層檯面）`;
  } else if (activeStairState && activeStairState.type === 'elev-conn') {
    elHudLocation.textContent = floorBaseY < 2.6
      ? '目前位置：莊敬 1F ↔ 自強 1F 室內連通樓梯（往南上樓→自強 1F 平台・往北下樓→莊敬 1F 電梯）'
      : '目前位置：莊敬 2F 室內連通樓梯（往東上樓→架高自強 2F・往西下樓→自強 1F 架高平台）';
  } else if (activeStairState && activeStairState.type === 'zq-1f') {
    elHudLocation.textContent = activeStairState.onStair
      ? (playerPos.z < 0
        ? '目前位置：自強樓 1F 中庭樓梯（往西上自強 1F 架高走廊・往東下梅花廣場）'
        : '目前位置：自強樓 1F 南側樓梯（往西上自強 1F 架高走廊・往東下中庭地面）')
      : '目前位置：自強樓 1F 架高連續走廊（北端進室內樓梯上莊敬 2F・中庭與南側皆有樓梯下地面）';
  } else if (activeStairState && activeStairState.type === 'jy-stair') {
    elHudLocation.textContent = `目前位置：${activeStairState.label}（可步行上下敬業樓 1F ↔ 2F）`;
  } else if (playerFloor === SPED_ROOFTOP_DECK.floorId) {
    elHudLocation.textContent = '目前位置：特教大樓頂樓・祕密觀景台（擁有煙火控制權・可自由施放沒牙／史瑞克／侏羅紀煙火！）';
    // 觀景台視野開闊，避免被上方走廊上限夾住
  } else if (playerFloor >= 2) {
    if (playerFloor === 2 && playerPos.z > -24.5) {
      if (playerPos.x >= -26.6 && playerPos.z >= 24.4) {
        elHudLocation.textContent = '目前位置：敬業樓 2F 北側（靠籃球場）陽台走廊（可走中央／東端折返樓梯下 1F，或往西經空橋前往自強樓 2F・圖書館 3F）';
      } else if (playerPos.z >= 30.2) {
        elHudLocation.textContent = '目前位置：海洋圖書館 3F 入口（由自強樓 2F 連通樓梯抵達）';
      } else if (playerPos.z > 24.8 && playerPos.x <= -31.8) {
        elHudLocation.textContent = '目前位置：自強樓 2F ↗ 海洋圖書館 3F 連通樓梯管道';
      } else if (playerPos.z >= 22.0) {
        elHudLocation.textContent = '目前位置：自強樓 2F ↔ 敬業樓 2F 連通管道樞紐';
      } else {
        elHudLocation.textContent = '目前位置：自強樓 2F 東側走廊（往南通往敬業樓 2F・圖書館 3F）';
      }
    } else if (playerFloor === 5 && playerPos.z < -27.95) {
      elHudLocation.textContent = playerPos.x >= 8.0
        ? '目前位置：莊敬樓 5F 多功能討論室（往南門可自由走出返回 5F 走廊）'
        : '目前位置：莊敬樓 5F 學習中心／資源班教室（前後雙門皆可進出・可與老師按 E 對話）';
    } else {
      elHudLocation.textContent = playerFloor === 5
        ? '目前位置：莊敬樓 5F 高空觀海走廊（可走入「學習中心／資源班教室」與「多功能討論室」參觀）'
        : `目前位置：莊敬樓 ${playerFloor}F 陽台走廊（西側電梯${playerFloor === 2 ? '左轉連通樓梯通自強 1F／2F' : ''}・樓梯間可直接步行上下 1F~5F）`;
    }
  } else {
    let nearestLm = LANDMARKS[0];
    let nearestLmDist = Infinity;
    for (const lm of LANDMARKS) {
      const d = Math.hypot(playerPos.x - lm.x, playerPos.z - lm.z);
      if (d < nearestLmDist) {
        nearestLmDist = d;
        nearestLm = lm;
      }
    }
    elHudLocation.textContent = `目前附近：${nearestLm.name}`;

    if (!foundTarget && nearestLmDist < nearestLm.radius) {
      foundTarget = { type: 'landmark', data: nearestLm };
    }
  }
  nearbyTarget = foundTarget;

  if (nearbyTarget && !gameState.activeModal && !gameState.activeNpc) {
    if (nearbyTarget.type === 'elevator') {
      elInteractText.textContent = playerFloor === 1
        ? '搭乘莊敬樓電梯（可直上 5F！）'
        : `搭乘莊敬樓電梯（目前 ${playerFloor}F）`;
    } else if (nearbyTarget.type === 'zj-stair') {
      const sw = nearbyTarget.data;
      elInteractText.textContent = `走莊敬樓「${sw.label}（${sw.shortTag}${playerFloor}）」上下樓層（1F~5F）`;
    } else if (nearbyTarget.type === 'skybridge-up') {
      elInteractText.textContent = '走上樓梯前往 自強樓 2F（通往敬業樓 2F・圖書館 3F）';
    } else if (nearbyTarget.type === 'skybridge-down') {
      elInteractText.textContent = '走下樓梯返回自強樓 1F 地面';
    } else if (nearbyTarget.type === 'res-door-locked') {
      elInteractText.textContent = '🔐 輸入學習中心通關密語開門';
    } else if (nearbyTarget.type === 'washi-lock') {
      elInteractText.textContent = '🔒 點擊或按 E 解開和室三位數密碼鎖';
    } else if (nearbyTarget.type === 'npc') {
      elInteractText.textContent = `與「${nearbyTarget.data.data.name}」對話`;
    } else {
      elInteractText.textContent = `觀看「${nearbyTarget.data.name}」景點介紹`;
    }
    elInteractPrompt.classList.remove('hidden');
  } else {
    elInteractPrompt.classList.add('hidden');
  }

  // 6. 更新環境音效與小地圖
  audio.update(elapsed, playerPos, weather.state);

  minimapTick += dt;
  if (minimapTick > (isLite ? 0.18 : 0.08)) {
    minimapTick = 0;
    minimap.renderMinimap(playerPos, cameraYaw, gameState.visitedLandmarks, nav.getPath());
  }

  renderer.render(scene, camera);
}

animate();
