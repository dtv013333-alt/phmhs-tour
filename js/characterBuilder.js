import * as THREE from 'three';
import { createUniformFrontTexture } from './textures.js';

let cachedUniformFrontTex = null;
function getUniformFrontTex() {
  if (!cachedUniformFrontTex) {
    cachedUniformFrontTex = createUniformFrontTexture();
  }
  return cachedUniformFrontTex;
}

// 繪製可愛的方塊人臉貼圖（瀏海顏色同步角色髮色）
function createFaceTexture(isFemale = false, hairColor = '#262123') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  // 溫暖自然膚色
  ctx.fillStyle = '#efc8a5';
  ctx.fillRect(0, 0, 128, 128);

  // 瀏海陰影
  ctx.fillStyle = hairColor || '#262123';
  if (isFemale) {
    ctx.fillRect(0, 0, 128, 30);
    ctx.fillRect(0, 26, 20, 48);
    ctx.fillRect(108, 26, 20, 48);
  } else {
    ctx.fillRect(0, 0, 128, 24);
    ctx.fillRect(18, 22, 22, 8);
    ctx.fillRect(58, 22, 26, 9);
  }

  // 眼睛（可愛方塊像素風）
  ctx.fillStyle = '#1e1b18';
  ctx.fillRect(30, 52, 16, 18);
  ctx.fillRect(82, 52, 16, 18);
  // 眼神高光
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(33, 55, 5, 5);
  ctx.fillRect(85, 55, 5, 5);

  // 腮紅
  ctx.fillStyle = 'rgba(244, 114, 132, 0.35)';
  ctx.fillRect(18, 72, 16, 8);
  ctx.fillRect(94, 72, 16, 8);

  // 微笑嘴巴
  ctx.strokeStyle = '#9a4a3c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 82, 12, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 建立雨傘（下雨天自動直立舉於頭頂上方）
export function createUmbrella(color = '#38bdf8') {
  const group = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 })
  );
  pole.position.y = 0.65;
  group.add(pole);

  // 傘面（半透明海藍色）
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.76, 0.28, 8),
    new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      roughness: 0.25,
      side: THREE.DoubleSide
    })
  );
  canopy.position.y = 1.28;
  canopy.castShadow = true;
  group.add(canopy);

  // 傘邊白框
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.02, 6, 16),
    new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.4 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.15;
  group.add(rim);

  group.visible = false;
  return group;
}

/**
 * 建立方塊積木風學生／NPC 角色
 * 預設穿上使用者上傳照片的「澎水薰衣草紫上衣（左胸倒三角校徽）＋深橄欖灰短褲＋白鞋」
 */
export function createVoxelCharacter({
  gender = 'female',
  isStudent = true,
  shirtColor = '#bfa0da',
  pantsColor = '#484c3d',
  hairColor = '#241f21',
  hairStyle = 'default',
  isSkirt = false,
  umbrellaColor = '#38bdf8'
} = {}) {
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#efc8a5', roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const shirtSideMat = new THREE.MeshStandardMaterial({ color: isStudent ? '#bfa0da' : shirtColor, roughness: 0.75 });
  const shirtFrontMat = isStudent
    ? new THREE.MeshStandardMaterial({ map: getUniformFrontTex(), roughness: 0.75 })
    : shirtSideMat;
  const shortsMat = new THREE.MeshStandardMaterial({ color: isStudent ? '#484c3d' : pantsColor, roughness: 0.8 });
  const sockMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.6 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.8 });

  // 1. 頭部（面向 -Z 為前進方向，因此 -Z 面放臉部貼圖）
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.48;
  bodyRoot.add(headGroup);

  const faceMat = new THREE.MeshStandardMaterial({ map: createFaceTexture(gender === 'female', hairColor), roughness: 0.7 });
  const headMats = [
    skinMat, // +X
    skinMat, // -X
    hairMat, // +Y 頭頂
    skinMat, // -Y
    hairMat, // +Z 後腦杓
    faceMat  // -Z 臉部朝前
  ];
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), headMats);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // 髮型細節（支援學生馬尾、女老師黑直長髮、棕色長捲髮、及肩深棕髮！）
  if (gender === 'female') {
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), hairMat);
    hairTop.position.set(0, 0.2, 0.01);
    headGroup.add(hairTop);

    if (hairStyle === 'straightLong') {
      // 黑直長髮：俐落直順覆蓋雙側與長及背腰
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.78, 0.12), hairMat);
      hairBack.position.set(0, -0.22, 0.24);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.24), hairMat);
      sideL.position.set(-0.24, -0.18, 0.05);
      const sideR = sideL.clone(); sideR.position.x = 0.24;
      headGroup.add(hairBack, sideL, sideR);
    } else if (hairStyle === 'curlyLong') {
      // 棕色長捲髮：豐盈波浪捲層次長髮垂落肩背兩側
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.15), hairMat);
      hairBack.position.set(0, -0.2, 0.25);
      headGroup.add(hairBack);
      for (const sx of [-0.25, 0.25]) {
        for (let ci = 0; ci < 3; ci++) {
          const curl = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.2), hairMat);
          curl.position.set(sx + (ci % 2 === 0 ? 0.01 : -0.01) * Math.sign(sx), -0.06 - ci * 0.2, 0.08 + ci * 0.03);
          curl.rotation.z = (ci % 2 === 0 ? 0.14 : -0.14) * Math.sign(sx);
          headGroup.add(curl);
        }
      }
      for (const bx of [-0.15, 0, 0.15]) {
        const backWave = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.14), hairMat);
        backWave.position.set(bx, -0.52, 0.28);
        backWave.rotation.x = 0.12;
        headGroup.add(backWave);
      }
    } else if (hairStyle === 'shoulderLength') {
      // 及肩深棕髮：俐落溫柔垂至肩線
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.12), hairMat);
      hairBack.position.set(0, -0.08, 0.24);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.26), hairMat);
      sideL.position.set(-0.24, -0.07, 0.05);
      const sideR = sideL.clone(); sideR.position.x = 0.24;
      headGroup.add(hairBack, sideL, sideR);
    } else {
      // 預設：兩側垂髮與可愛馬尾（在 +Z 後側）
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.12), hairMat);
      hairBack.position.set(0, -0.02, 0.24);
      headGroup.add(hairBack);

      const ponytail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.14), hairMat);
      ponytail.position.set(0, -0.06, 0.34);
      ponytail.rotation.x = 0.22;
      headGroup.add(ponytail);

      // 髮圈
      const tie = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.06, 0.08),
        new THREE.MeshStandardMaterial({ color: '#9333ea', roughness: 0.5 })
      );
      tie.position.set(0, 0.08, 0.3);
      headGroup.add(tie);
    }
  } else {
    // 男生俐落短髮
    const hairCap = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.15, 0.49), hairMat);
    hairCap.position.set(0, 0.19, 0.01);
    headGroup.add(hairCap);
  }

  // 2. 軀幹（上衣：澎水薰衣草紫 T-shirt，前面印倒三角校徽）
  const torsoMats = [
    shirtSideMat,  // +X
    shirtSideMat,  // -X
    shirtSideMat,  // +Y
    shirtSideMat,  // -Y
    shirtSideMat,  // +Z 背面
    shirtFrontMat  // -Z 正面（有左胸倒三角校徽）
  ];
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.28), torsoMats);
  torso.position.y = 0.96;
  torso.castShadow = true;
  bodyRoot.add(torso);

  // 腰部（短褲／長褲／A 字及膝裙）
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.29), shortsMat);
  hips.position.y = 0.62;
  hips.castShadow = true;
  bodyRoot.add(hips);

  if (isSkirt) {
    // 氣質及膝 A 字裙（米色裙子等）
    const skirtMid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.33), shortsMat);
    skirtMid.position.y = 0.46;
    skirtMid.castShadow = true;
    const skirtHem = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.36), shortsMat);
    skirtHem.position.y = 0.31;
    skirtHem.castShadow = true;
    bodyRoot.add(skirtMid, skirtHem);
  }

  // 3. 左右手臂（樞紐在肩膀，短袖＋前臂膚色）
  function buildArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 1.2, 0);

    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.2), shirtSideMat);
    sleeve.position.y = -0.1;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 0.16), skinMat);
    forearm.position.y = -0.37;
    forearm.castShadow = true;
    pivot.add(forearm);

    bodyRoot.add(pivot);
    return pivot;
  }
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // 雨傘綁在右手上
  const umbrella = createUmbrella(umbrellaColor);
  umbrella.position.set(0, -0.45, -0.08);
  rightArm.add(umbrella);

  // 4. 左右腿（深橄欖灰短褲褲管 + 膚色小腿 + 白襪 + 白運動鞋）
  function buildLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.58, 0);

    if (isStudent) {
      // 短褲褲管
      const shortLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.24), shortsMat);
      shortLeg.position.y = -0.12;
      shortLeg.castShadow = true;
      pivot.add(shortLeg);

      // 小腿
      const calf = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.18, 0.18), skinMat);
      calf.position.y = -0.32;
      calf.castShadow = true;
      pivot.add(calf);

      // 白襪
      const sock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.19), sockMat);
      sock.position.y = -0.45;
      pivot.add(sock);
    } else if (isSkirt) {
      // 裙裝下擺露出的小腿
      const calf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.17), skinMat);
      calf.position.y = -0.34;
      calf.castShadow = true;
      pivot.add(calf);
    } else {
      // NPC 長褲
      const longLeg = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.46, 0.22), shortsMat);
      longLeg.position.y = -0.24;
      longLeg.castShadow = true;
      pivot.add(longLeg);
    }

    // 運動鞋
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.28), shoeMat);
    shoe.position.set(0, -0.52, -0.04);
    shoe.castShadow = true;
    pivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.03, 0.29), soleMat);
    sole.position.set(0, -0.57, -0.04);
    pivot.add(sole);

    bodyRoot.add(pivot);
    return pivot;
  }
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // 動畫控制方法
  let walkPhase = 0;
  let umbrellaOpen = false;

  function setUmbrella(open) {
    umbrellaOpen = open;
    umbrella.visible = open;
  }

  function updateAnimation(dt, speed, isCrouching = false, isGrounded = true, waveMode = false) {
    const targetY = isCrouching ? -0.26 : 0;
    bodyRoot.position.y += (targetY - bodyRoot.position.y) * Math.min(1, dt * 12);

    if (waveMode) {
      walkPhase += dt * 4.2;
      if (umbrellaOpen) {
        // 下雨時右手撐傘、左手揮手致意！
        rightArm.rotation.x = -0.85;
        rightArm.rotation.z = 0;
        leftArm.rotation.x = -2.35;
        leftArm.rotation.z = 0.35 + Math.sin(walkPhase) * 0.25;
      } else {
        rightArm.rotation.x = -2.4;
        rightArm.rotation.z = -0.35 + Math.sin(walkPhase) * 0.25;
        leftArm.rotation.x = Math.sin(walkPhase * 0.5) * 0.08;
        leftArm.rotation.z = 0;
      }
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      umbrella.rotation.x = -rightArm.rotation.x;
      umbrella.rotation.z = -rightArm.rotation.z;
      return;
    }

    if (speed > 0.25 && isGrounded) {
      walkPhase += dt * (speed > 7 ? 12 : 8.5);
      const swing = Math.sin(walkPhase) * (speed > 7 ? 0.72 : 0.48);
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.8;
      leftArm.rotation.z = 0;
      rightArm.rotation.x = umbrellaOpen ? -0.85 : swing * 0.8;
      rightArm.rotation.z = 0;
      bodyRoot.position.y = (isCrouching ? -0.26 : 0) + Math.abs(Math.cos(walkPhase)) * 0.045;
    } else {
      // 待機自然呼吸
      walkPhase += dt * 2.0;
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
      leftArm.rotation.x = Math.sin(walkPhase) * 0.04;
      leftArm.rotation.z = 0;
      rightArm.rotation.x = umbrellaOpen ? -0.85 : -Math.sin(walkPhase) * 0.04;
      rightArm.rotation.z = 0;
    }

    // 抵銷手臂前舉角度，讓雨傘始終垂直向上遮在頭頂！
    umbrella.rotation.x = -rightArm.rotation.x;
    umbrella.rotation.z = -rightArm.rotation.z;
  }

  return {
    root,
    bodyRoot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    setUmbrella,
    updateAnimation
  };
}

// 第一人稱雙手視角模組（看得到澎水紫色短袖衣袖！）
export function createFirstPersonHands() {
  const group = new THREE.Group();
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#bfa0da', roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#efc8a5', roughness: 0.75 });

  function makeHand(side) {
    const h = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.22), sleeveMat);
    sleeve.position.set(0, 0, 0.12);
    h.add(sleeve);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.26), skinMat);
    arm.position.set(0, -0.01, -0.1);
    h.add(arm);
    h.position.set(side * 0.34, -0.32, -0.45);
    h.rotation.x = 0.22;
    return h;
  }

  const left = makeHand(-1);
  const right = makeHand(1);
  group.add(left, right);

  let phase = 0;
  function update(dt, speed) {
    if (speed > 0.25) {
      phase += dt * (speed > 7 ? 11 : 7.5);
      left.position.y = -0.32 + Math.sin(phase) * 0.025;
      right.position.y = -0.32 - Math.sin(phase) * 0.025;
    } else {
      phase += dt * 1.8;
      left.position.y = -0.32 + Math.sin(phase) * 0.006;
      right.position.y = -0.32 + Math.sin(phase) * 0.006;
    }
  }

  return { group, update };
}

// 建立頭頂浮動名牌（NPC 用）
export function createNameplateSprite(name, role) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 96;
  const ctx = c.getContext('2d');

  // 圓角半透明深色膠囊
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.beginPath();
  ctx.roundRect(12, 10, 296, 76, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(191, 160, 218, 0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, 160, 44);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 18px "Noto Sans TC", sans-serif';
  ctx.fillText(role, 160, 72);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.3, 0.7, 1);
  sprite.position.y = 2.25;
  return sprite;
}
