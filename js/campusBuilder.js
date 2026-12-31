import * as THREE from 'three';
import {
  createSolarPanelTexture,
  createBuildingFacadeTextures,
  createPlumPlazaTexture,
  createTrackTexture,
  createPoolWaterTexture,
  createSignTexture,
  createMedallionTexture,
  createPebbleMosaicTexture,
  createRoadTexture,
  createSingleLaneRoadTexture,
  createCourtTexture,
  createDoubleBasketballCourtTexture,
  createJingyeFacadeTextures,
  createSpiritWallTexture,
  createRainbowReflectionTexture,
  createROCFlagTexture,
  createWhiteTileGridTexture,
  createCorridorFloorTileTexture,
  createCheckerTileTexture,
  createGlassBlockTexture,
  createWoodFloorTexture,
  createMosaicWallpaperTexture,
  createAcousticCeilingTexture,
  createBlackGridCeilingTexture,
  createBrickAccentTexture
} from './textures.js';
import { LANDMARKS, ELEVATOR_CONFIG, SKYBRIDGE_STAIR_ACCESS, FLOOR5_DISCUSSION_ROOM, FLOOR5_RESOURCE_ROOM, SPED_ROOFTOP_DECK, getGroundHeight } from './campusData.js';

export function buildCampus(scene) {
  const campusGroup = new THREE.Group();
  scene.add(campusGroup);

  const nightMaterials = [];
  const nightLampMaterials = [];
  const rainbowBridgeMats = [];
  const animatedObjects = [];
  const landmarkBeacons = new Map();
  const hiddenGifts = [];

  // 全校所有一樓／地面物體實體碰撞清單（洗手槽、汽機車、球架、樹幹、燈柱、水池、雕塑、長椅、柱子等，防止人物穿過任何物體！）
  const propColliders = [];
  const propCircleColliders = [];
  function addPropBox(cx, cz, w, d) {
    propColliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
  }
  function addPropCircle(cx, cz, r) {
    propCircleColliders.push({ cx, cz, r });
  }

  // 共用材質
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#d6d8d4', roughness: 0.9 });
  const redBrickPavingMat = new THREE.MeshStandardMaterial({ color: '#a56b5a', roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });
  const darkRoofMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 });
  const grassMat = new THREE.MeshStandardMaterial({ color: '#64974b', roughness: 0.95 });
  const sandMat = new THREE.MeshStandardMaterial({ color: '#e5cfa3', roughness: 0.95 });
  const wallWhiteMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.8 });
  const redBrickWallMat = new THREE.MeshStandardMaterial({ color: '#9c4a3c', roughness: 0.85 });
  const brownTileMat = new THREE.MeshStandardMaterial({ color: '#7c4a32', roughness: 0.75 });
  const solarTex = createSolarPanelTexture(4, 2);
  const solarMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    roughness: 0.25,
    metalness: 0.45
  });

  // 輔助：建立帶太陽能板與夜間亮窗的建築（支援 baseY 配合下層實習工廠平台高度）
  function addBuilding({
    x, z, w, d, h,
    baseY = 0,
    floors = 4, cols = 8,
    wallColor = '#eceee9',
    trimColor = '#2b6cb0',
    windowColor = '#2c586e',
    style = 'classroom',
    solarPanels = true,
    parapet = true,
    roofColor = '#cbd5e1',
    label = ''
  }) {
    const { dayTex, nightTex } = createBuildingFacadeTextures({
      wallColor, trimColor, windowColor, floors, cols, style
    });
    const facadeMat = new THREE.MeshStandardMaterial({
      map: dayTex,
      emissive: new THREE.Color('#ffbe55'),
      emissiveMap: nightTex,
      emissiveIntensity: 0,
      roughness: 0.75
    });
    nightMaterials.push(facadeMat);

    const sideMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 });
    const topMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.85 });

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      [facadeMat, facadeMat, topMat, topMat, facadeMat, facadeMat]
    );
    mesh.position.set(x, baseY + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    campusGroup.add(mesh);

    // 女兒牆（屋頂矮邊；中間樓層不加女兒牆，避免凸出穿過樓上教室門檻！）
    if (parapet) {
      const parapetH = 0.55;
      const pMat = sideMat;
      const pN = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, parapetH, 0.28), pMat);
      pN.position.set(x, baseY + h + parapetH / 2, z - d / 2);
      const pS = pN.clone(); pS.position.z = z + d / 2;
      const pW = new THREE.Mesh(new THREE.BoxGeometry(0.28, parapetH, d), pMat);
      pW.position.set(x - w / 2, baseY + h + parapetH / 2, z);
      const pE = pW.clone(); pE.position.x = x + w / 2;
      campusGroup.add(pN, pS, pW, pE);
    }

    // 屋頂太陽能光電板陣列（澎水空拍最大特徵之一）
    if (solarPanels) {
      const sW = w * 0.82;
      const sD = d * 0.72;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(sW, 0.16, sD), solarMat);
      panel.position.set(x, baseY + h + 0.75, z);
      panel.rotation.x = 0.08;
      panel.castShadow = true;
      campusGroup.add(panel);

      // 支撐腳架
      const legMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.5 });
      const legOffsets = [[-sW * 0.4, -sD * 0.35], [sW * 0.4, -sD * 0.35], [-sW * 0.4, sD * 0.35], [sW * 0.4, sD * 0.35]];
      for (const [lx, lz] of legOffsets) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.16), legMat);
        leg.position.set(x + lx, baseY + h + 0.38, z + lz);
        campusGroup.add(leg);
      }
    }

    // 屋頂樓名立牌（方便遠距離辨識校舍）
    if (label) {
      const signTex = createSignTexture(label, {
        width: 384, height: 96,
        bgColor: 'rgba(15, 23, 42, 0.88)',
        textColor: '#f8fafc',
        borderColor: '#38bdf8',
        fontSize: 42
      });
      const signMesh = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(w * 0.55, 11), 2.1, 0.25),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
      );
      signMesh.position.set(x, baseY + h + 1.55, z + d / 2 + 0.15);
      campusGroup.add(signMesh);
    }

    return mesh;
  }

  // 輔助：建立低多邊形榕樹（含防風樹冠造型）
  function addBanyanTree(x, z, scale = 1, gnarled = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4f3a', roughness: 0.92 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: '#3f7d3a', roughness: 0.88 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#4f9144', roughness: 0.88 });

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28 * scale, 0.42 * scale, 2.6 * scale, 7),
      trunkMat
    );
    trunk.position.y = 1.3 * scale;
    if (gnarled) trunk.rotation.z = 0.18;
    trunk.castShadow = true;
    g.add(trunk);

    const crowns = [
      [0, 3.3, 0, 2.0, leafMat1],
      [1.1, 2.9, 0.6, 1.35, leafMat2],
      [-1.0, 2.85, -0.5, 1.4, leafMat2],
      [0.3, 3.9, -0.4, 1.25, leafMat1]
    ];
    for (const [cx, cy, cz, r, mat] of crowns) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
      puff.position.set(cx * scale, cy * scale, cz * scale);
      puff.scale.y = 0.72;
      puff.castShadow = true;
      puff.receiveShadow = true;
      g.add(puff);
    }
    campusGroup.add(g);
    addPropCircle(x, z, 0.48 * scale);
  }

  // 輔助：建立小葉南洋杉（澎湖海堤與泳池旁代表性防風樹，自動貼合地形高度）
  function addNorfolkPine(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, getGroundHeight(x, z), z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 3.2 * scale, 6),
      new THREE.MeshStandardMaterial({ color: '#5d4635', roughness: 0.9 })
    );
    trunk.position.y = 1.6 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const pineMat = new THREE.MeshStandardMaterial({ color: '#2b5e36', roughness: 0.88 });
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((1.55 - i * 0.28) * scale, 2.1 * scale, 7),
        pineMat
      );
      cone.position.y = (2.6 + i * 1.35) * scale;
      cone.castShadow = true;
      g.add(cone);
    }
    campusGroup.add(g);
    addPropCircle(x, z, 0.35 * scale);
  }

  // 輔助：路燈（夜晚自動亮暖黃燈光）
  function addStreetLamp(x, z, faceDir = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = faceDir;
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5, roughness: 0.5 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 7), poleMat);
    pole.position.y = 2.6;
    pole.castShadow = true;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.2), poleMat);
    arm.position.set(0, 5.15, 0.55);
    g.add(arm);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: new THREE.Color('#fde047'),
      emissiveIntensity: 0.05
    });
    nightLampMaterials.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.35), bulbMat);
    bulb.position.set(0, 5.05, 1.05);
    g.add(bulb);
    campusGroup.add(g);
    addPropCircle(x, z, 0.2);
  }

  // =========================================================================
  // 1. 地面基地、海堤與蔚藍澎湖海灣
  // =========================================================================
  // 校園主陸地（上層校區 y=0；自強樓止於 z=-24.5，西側戶外斜坡與樓梯位於建築物外！）
  const mainLandSouth = new THREE.Mesh(new THREE.BoxGeometry(185.5, 3.0, 154.5), concreteMat);
  mainLandSouth.position.set(56.25, -1.5, 52.75); // x ∈ [-36.5, 149], z ∈ [-24.5, 130], top y=0
  mainLandSouth.receiveShadow = true;
  const mainLandZJCorridor = new THREE.Mesh(new THREE.BoxGeometry(180.8, 3.0, 3.5), concreteMat);
  mainLandZJCorridor.position.set(58.6, -1.5, -26.25); // x ∈ [-31.8, 149], z ∈ [-28.0, -24.5], top y=0
  mainLandZJCorridor.receiveShadow = true;
  const mainLandZJ = new THREE.Mesh(new THREE.BoxGeometry(177, 3.0, 10), concreteMat);
  mainLandZJ.position.set(60.5, -1.5, -33); // x ∈ [-28.0, 149], z ∈ [-38, -28], top y=0
  mainLandZJ.receiveShadow = true;
  // 東側民族路北段陸地維持上層 y=0（x ∈ [76, 149], z ∈ [-101, -38]）
  const eastRoadLandNorth = new THREE.Mesh(new THREE.BoxGeometry(73, 3.0, 63), concreteMat);
  eastRoadLandNorth.position.set(112.5, -1.5, -69.5);
  eastRoadLandNorth.receiveShadow = true;
  campusGroup.add(mainLandSouth, mainLandZJCorridor, mainLandZJ, eastRoadLandNorth);

  // 北側操場區域「三角形斜邊」下層臨海陸地（頂面精準對齊 y=-1.2m，西側延伸至 z=-24.5 與工廠下層平台無縫同高！）
  const northCoastShape = new THREE.Shape();
  northCoastShape.moveTo(-52, 24.5);
  northCoastShape.lineTo(-52, 55);
  northCoastShape.lineTo(26, 101);
  northCoastShape.lineTo(76, 101);
  northCoastShape.lineTo(76, 38.0);
  northCoastShape.lineTo(-28.0, 38.0);
  northCoastShape.lineTo(-28.0, 24.5);
  northCoastShape.closePath();
  const northLandGeo = new THREE.ExtrudeGeometry(northCoastShape, { depth: 2.2, bevelEnabled: false });
  const mainLandNorth = new THREE.Mesh(northLandGeo, concreteMat);
  mainLandNorth.rotation.x = -Math.PI / 2;
  mainLandNorth.position.y = -3.4; // 頂面精準對齊 y=-1.2m
  mainLandNorth.receiveShadow = true;
  campusGroup.add(mainLandNorth);

  // 莊敬樓東側至民族路隔斷水泥圍牆（封閉莊敬樓與新行政大樓間通道，不可由此穿入操場！）與民族路西緣擋土牆
  const eastTrackDivider = new THREE.Mesh(new THREE.BoxGeometry(34.4, 3.6, 0.55), concreteMat);
  eastTrackDivider.position.set(59.0, 0.6, -38.0);
  eastTrackDivider.castShadow = true;
  eastTrackDivider.receiveShadow = true;
  const eastDividerCap = new THREE.Mesh(new THREE.BoxGeometry(34.6, 0.2, 0.72), wallWhiteMat);
  eastDividerCap.position.set(59.0, 2.45, -38.0);
  const zjAdminBridgeWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 0.65), wallWhiteMat);
  zjAdminBridgeWall.position.set(45.0, 1.8, -28.0);
  zjAdminBridgeWall.castShadow = true;
  zjAdminBridgeWall.receiveShadow = true;
  const eastRetainingWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.5, 63.5), concreteMat);
  eastRetainingWall.position.set(76.0, -0.55, -69.5);
  eastRetainingWall.receiveShadow = true;
  // 莊敬樓北側基礎擋土護基（銜接 y=0 樓體與 y=-1.2 下層操場平台）
  const zjNorthPlinth = new THREE.Mesh(new THREE.BoxGeometry(70.2, 1.3, 0.6), concreteMat);
  zjNorthPlinth.position.set(7.0, -0.65, -37.9);
  zjNorthPlinth.receiveShadow = true;
  campusGroup.add(eastTrackDivider, eastDividerCap, zjAdminBridgeWall, eastRetainingWall, zjNorthPlinth);

  // 自強樓下方南北兩側基座（嚴格對齊自強樓西牆 x=-39.0，絕不向西凸出導致人物陷入水泥！）
  const midStripN = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.0, 19.5), concreteMat);
  midStripN.position.set(-37.75, -1.5, -14.75); // x ∈ [-39.0, -36.5], z ∈ [-24.5, -5.0]
  midStripN.receiveShadow = true;
  const midStripS = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.0, 21.0), concreteMat);
  midStripS.position.set(-37.75, -1.5, 11.5);   // x ∈ [-39.0, -36.5], z ∈ [+1.0, +22.0]
  midStripS.receiveShadow = true;
  // 海洋圖書館與南側廣場基座（x ∈ [-45.0, -36.5], z ∈ [32.0, 50.0]，頂面 y=0 與治平路無縫齊平！）
  const midStripLib = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.0, 18.0), concreteMat);
  midStripLib.position.set(-40.75, -1.5, 41.0);
  midStripLib.receiveShadow = true;
  // 自強樓南段與海洋圖書館之間（z ∈ [22.0, 32.0], x ∈ [-41.5, -36.5]）平滑連通斜坡（0 → -1.2m，與 getGroundHeight 100% 貼合！）
  const libGapRampLen = Math.hypot(5.0, 1.2);
  const libGapRampAng = Math.atan2(1.2, 5.0);
  const libGapRamp = new THREE.Mesh(new THREE.BoxGeometry(libGapRampLen, 0.32, 10.0), concreteMat);
  libGapRamp.position.set(-39.0, -0.76, 27.0);
  libGapRamp.rotation.z = libGapRampAng; // 東高(-36.5, y=0) → 西低(-41.5, y=-1.2)
  libGapRamp.receiveShadow = true;
  const libGapSupport = new THREE.Mesh(new THREE.BoxGeometry(4.9, 1.2, 10.0), concreteMat);
  libGapSupport.position.set(-39.0, -1.8, 27.0);
  // 圖書館西南側高低差護緣矮牆（x=-45.0, z ∈ [45.0, 49.6]）
  const libWestCurb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.45, 4.6), concreteMat);
  libWestCurb.position.set(-45.0, -0.52, 47.3);
  campusGroup.add(midStripN, midStripS, midStripLib, libGapRamp, libGapSupport, libWestCurb);

  // 西南側（治平路與泳池西側）上層陸地（y=0，北起 z=50.0 不再掩埋南端斜坡 z ∈ [46, 50]！）
  const swLand = new THREE.Mesh(new THREE.BoxGeometry(60.5, 3.0, 80), concreteMat);
  swLand.position.set(-66.75, -1.5, 90); // x ∈ [-97.0, -36.5], z ∈ [50.0, 130.0]
  swLand.receiveShadow = true;
  campusGroup.add(swLand);

  // 西側實習工廠下層平台（輪機、航海、水食、養殖、體育館、宿舍區，y=-1.2m，東緣緊貼自強樓西牆 x=-39.0 無縫銜接！）
  const lowerFactoryMat = new THREE.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.9 });
  const lowerFactoryLand = new THREE.Mesh(new THREE.BoxGeometry(59.0, 2.2, 102), lowerFactoryMat);
  lowerFactoryLand.position.set(-68.0, -2.3, -3); // x ∈ [-97.5, -38.5], z ∈ [-54, +48]
  lowerFactoryLand.receiveShadow = true;
  campusGroup.add(lowerFactoryLand);

  // 南端平滑銜接斜坡（連接下層工廠區 z=46, y=-1.2 與治平路 z=50, y=0，x ∈ [-97.0, -45.0] 完整露出無掩埋！）
  const slopeAngle = Math.atan2(1.2, 4.0);
  const southRamp = new THREE.Mesh(new THREE.BoxGeometry(52.0, 0.3, 4.3), lowerFactoryMat);
  southRamp.position.set(-71.0, -0.75, 48);
  southRamp.rotation.x = -slopeAngle;
  southRamp.receiveShadow = true;
  campusGroup.add(southRamp);

  // 校園北側操場三角形斜邊自然草地區（貼合下層操場平台 y=-1.18m！）
  const northGrassShape = new THREE.Shape();
  northGrassShape.moveTo(-48, 44.0);
  northGrassShape.lineTo(-48, 54);
  northGrassShape.lineTo(25, 99.5);
  northGrassShape.lineTo(75.4, 99.5);
  northGrassShape.lineTo(75.4, 44.0);
  northGrassShape.closePath();
  const northGrass = new THREE.Mesh(new THREE.ShapeGeometry(northGrassShape), grassMat);
  northGrass.rotation.x = -Math.PI / 2;
  northGrass.position.y = -1.18;
  northGrass.receiveShadow = true;
  campusGroup.add(northGrass);

  // 澎湖遼闊海面（延伸至北側與西側海平線，低於下層工廠平台；採 32x32 網格兼顧浪紋與舊平板流暢度）
  const oceanGeo = new THREE.PlaneGeometry(1100, 1100, 32, 32);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: '#0e7490',
    roughness: 0.22,
    metalness: 0.28,
    flatShading: true
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(-140, -3.1, -140);
  oceanMesh.receiveShadow = true;
  campusGroup.add(oceanMesh);

  // 記錄海面原始頂點供即時波浪動畫使用
  const oceanPosAttr = oceanGeo.attributes.position;
  const oceanBaseZ = new Float32Array(oceanPosAttr.count);
  for (let i = 0; i < oceanPosAttr.count; i++) {
    oceanBaseZ[i] = oceanPosAttr.getZ(i);
  }

  // 石砌海堤圍牆：西側海堤 (x=-97, z ∈ [-54, +122]) ＋ 操場西北三角形斜邊海堤 ((-52, -55) → (+26, -101)) ＋ 東北段海堤！
  const seawallMat = new THREE.MeshStandardMaterial({ color: '#9c9a92', roughness: 0.9 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.7 });
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 176), seawallMat);
  westWall.position.set(-97, -1.9, 34);
  const westRail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.95, 176), railMat);
  westRail.position.set(-96.6, -0.55, 34);
  const gymNorthWall = new THREE.Mesh(new THREE.BoxGeometry(46, 4.6, 1.4), seawallMat);
  gymNorthWall.position.set(-74, -1.9, -54.5);
  campusGroup.add(westWall, westRail, gymNorthWall);

  // 操場西北斜邊混凝土圍牆（實拍照片裡緊鄰跑道與小葉南洋杉的斜向海堤圍牆，貼合 y=-1.2m 平台！）
  const diagLen = Math.hypot(78, 46);
  const diagAngle = Math.atan2(46, 78); // ~30.5°
  const diagWall = new THREE.Mesh(new THREE.BoxGeometry(diagLen + 1.5, 4.8, 0.9), seawallMat);
  diagWall.position.set(-13, -1.9, -78);
  diagWall.rotation.y = diagAngle;
  diagWall.castShadow = true;
  const northEastWall = new THREE.Mesh(new THREE.BoxGeometry(52, 4.6, 1.2), seawallMat);
  northEastWall.position.set(51, -2.2, -101.2);
  const northEastRoadWall = new THREE.Mesh(new THREE.BoxGeometry(74, 4.6, 1.2), seawallMat);
  northEastRoadWall.position.set(113, -1.0, -101.2);
  campusGroup.add(diagWall, northEastWall, northEastRoadWall);

  // 遠方北側海灣對岸「重光半島」與「澎湖媽祖銅像」（面對汽車教學實習大樓約 11 點鐘方向，神像面向 3 點鐘方向！）
  const mazuGroup = new THREE.Group();
  // 低平延伸的對岸綠地半島與堤防（實拍照片 1 左上方遠景海岸線）
  const peninsula = new THREE.Mesh(
    new THREE.BoxGeometry(240, 4.2, 42),
    new THREE.MeshStandardMaterial({ color: '#58694e', roughness: 0.95 })
  );
  peninsula.position.set(-38, -1.4, -245);
  const penWall = new THREE.Mesh(new THREE.BoxGeometry(245, 2.2, 3), seawallMat);
  penWall.position.set(-38, -2.0, -224);
  mazuGroup.add(peninsula, penWall);

  // 澎湖媽祖神像（立於 x=+18, z=-238，從莊敬樓／操場望向汽車大樓時正好落在約 11 點鐘方向！）
  const statue = new THREE.Group();
  statue.position.set(18, 0.7, -238);
  // 神像正面設為本地 +Z，旋轉至面向東南方（3 點鐘方向：從視角向右側看去呈優雅側面剪影！）
  statue.rotation.y = 1.05;

  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#6b5344', metalness: 0.45, roughness: 0.55 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#a8844c', metalness: 0.55, roughness: 0.45 });
  const pedStoneMat = new THREE.MeshStandardMaterial({ color: '#94989c', roughness: 0.85 });

  // 階梯狀基座
  const ped1 = new THREE.Mesh(new THREE.BoxGeometry(12, 4.5, 12), pedStoneMat);
  ped1.position.y = 2.25;
  const ped2 = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.0, 8.5), pedStoneMat);
  ped2.position.y = 6.5;
  // 媽祖飄逸銅袍身軀（下寬上收的莊嚴立像比例）
  const robeLower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.4, 14, 12), bronzeMat);
  robeLower.position.y = 15.5;
  const robeUpper = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.8, 7.5, 12), bronzeMat);
  robeUpper.position.y = 26.0;
  // 雙手捧如意朝前（+Z 方向，清楚呈現面朝 3 點鐘的優雅側面輪廓！）
  const hands = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 2.6), bronzeMat);
  hands.position.set(0, 25.0, 1.9);
  const ruyi = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.6, 0.8), goldTrimMat);
  ruyi.position.set(0, 27.2, 2.8);
  ruyi.rotation.x = 0.25;
  // 頭部與鳳冠冕旒
  const mHead = new THREE.Mesh(new THREE.SphereGeometry(1.85, 12, 12), bronzeMat);
  mHead.position.y = 31.4;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.7, 2.2, 10), goldTrimMat);
  crown.position.y = 33.4;
  const crownTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 3.4), goldTrimMat);
  crownTop.position.set(0, 34.7, 0.35);
  statue.add(ped1, ped2, robeLower, robeUpper, hands, ruyi, mHead, crown, crownTop);
  mazuGroup.add(statue);
  campusGroup.add(mazuGroup);

  // 粉灰地磚濱海步道（西側海堤）
  const coastalWalkMat = new THREE.MeshStandardMaterial({ color: '#cbb7b5', roughness: 0.85 });
  const coastalWalkW = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 100), coastalWalkMat);
  coastalWalkW.rotation.x = -Math.PI / 2;
  coastalWalkW.position.set(-94.2, -1.16, -4);
  campusGroup.add(coastalWalkW);

  // =========================================================================
  // 1.5 澎湖觀音亭「西瀛虹橋」（依實拍照片打造：優雅單一大弧鋼構拱橋＋雙橋墩＋鋼骨桁架＋七彩霓虹與海面彩虹倒影！）
  // =========================================================================
  const rainbowBridgeGroup = new THREE.Group();
  rainbowBridgeGroup.position.set(-185, -3.0, 148);
  rainbowBridgeGroup.rotation.y = -1.02; // 移至西南方觀音亭海面，從莊敬樓 5F 往西南望去正好優雅橫跨於自強樓、水食工廠與輪機工廠後方海面！
  rainbowBridgeGroup.scale.set(1.0, 1.42, 1.0);

  const bridgeHalfSpan = 96; // 總跨距 192m
  const pierX = 44;          // 兩座主要水中橋墩位置（中央大跨度 88m，兩側邊跨各 52m）
  const deckY = (x) => {
    // 優雅單一大拋物弧形橋面：兩端 y=3.6，中央最高點 y=17.2
    const u = x / bridgeHalfSpan;
    return 3.6 + 13.6 * (1 - u * u);
  };
  const lowerArchY = (x) => {
    // 三跨下弦鋼構拱肋（實拍照片最迷人的三孔弧形結構！）
    const ax = Math.abs(x);
    if (ax <= pierX) {
      const u = x / pierX; // 中央主拱：由橋墩處 y=4.2 優雅拱升至中央 y=15.0
      return 4.2 + 10.8 * (1 - u * u);
    } else {
      const mid = (pierX + bridgeHalfSpan) / 2;
      const half = (bridgeHalfSpan - pierX) / 2;
      const u = (ax - mid) / half; // 兩側邊拱：由岸邊與橋墩處 y=3.0 拱升至 y=9.4
      return 3.0 + 6.4 * (1 - u * u);
    }
  };

  const steelDarkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.45 });
  const deckConcreteMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 });
  const pierStoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });

  // 兩座水中混凝土橋墩與兩端石砌堤岸引道
  for (const sx of [-pierX, pierX]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4.2, deckY(sx) + 1.0, 6.2), pierStoneMat);
    pier.position.set(sx, (deckY(sx) + 1.0) / 2, 0);
    rainbowBridgeGroup.add(pier);
  }
  for (const sx of [-bridgeHalfSpan - 18, bridgeHalfSpan + 18]) {
    const jetty = new THREE.Mesh(new THREE.BoxGeometry(38, 4.6, 12), pierStoneMat);
    jetty.position.set(sx, 1.5, 0);
    rainbowBridgeGroup.add(jetty);
  }

  // 拋物弧形主橋面、兩側護欄、下弦拱肋與直立鋼骨桁架（以細緻分段打造流暢曲線！）
  const bridgeSegs = 42;
  const rainbowPalette = ['#c026d3', '#38bdf8', '#2563eb', '#22c55e', '#facc15', '#f97316', '#ef4444'];
  const rainbowNeonMats = rainbowPalette.map(col => {
    const m = new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(col),
      emissiveIntensity: 0.65,
      roughness: 0.25
    });
    rainbowBridgeMats.push(m);
    return m;
  });

  for (let i = 0; i < bridgeSegs; i++) {
    const x1 = -bridgeHalfSpan + (i / bridgeSegs) * (bridgeHalfSpan * 2);
    const x2 = -bridgeHalfSpan + ((i + 1) / bridgeSegs) * (bridgeHalfSpan * 2);
    const xm = (x1 + x2) / 2;
    const y1 = deckY(x1);
    const y2 = deckY(x2);
    const ym = (y1 + y2) / 2;
    const segLen = Math.hypot(x2 - x1, y2 - y1);
    const segAngle = Math.atan2(y2 - y1, x2 - x1);

    // 弧形橋面
    const deckSeg = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.15, 0.85, 5.2), deckConcreteMat);
    deckSeg.position.set(xm, ym, 0);
    deckSeg.rotation.z = segAngle;
    rainbowBridgeGroup.add(deckSeg);

    // 沿整座大弧橋身的七彩 LED 霓虹光條（紫→藍→綠→黃→橘→紅）
    const colorIdx = Math.min(rainbowNeonMats.length - 1, Math.floor((i / bridgeSegs) * rainbowNeonMats.length));
    const neonMat = rainbowNeonMats[colorIdx];
    for (const rz of [-2.65, 2.65]) {
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.12, 0.62, 0.28), neonMat);
      ledStrip.position.set(xm, ym + 0.85, rz);
      ledStrip.rotation.z = segAngle;
      rainbowBridgeGroup.add(ledStrip);
    }

    // 下弦鋼構拱肋（兩側雙肋）
    const ly1 = lowerArchY(x1);
    const ly2 = lowerArchY(x2);
    const lym = (ly1 + ly2) / 2;
    const archLen = Math.hypot(x2 - x1, ly2 - ly1);
    const archAngle = Math.atan2(ly2 - ly1, x2 - x1);
    for (const az of [-2.2, 2.2]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(archLen + 0.2, 0.65, 0.42), steelDarkMat);
      rib.position.set(xm, lym, az);
      rib.rotation.z = archAngle;
      rainbowBridgeGroup.add(rib);
    }

    // 連接拱肋與橋面的垂直鋼骨桁架（重現實拍照片經典剪影！）
    const strutH = ym - lym;
    if (strutH > 0.7) {
      for (const az of [-2.2, 2.2]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.32, strutH, 0.32), steelDarkMat);
        strut.position.set(xm, lym + strutH / 2, az);
        rainbowBridgeGroup.add(strut);
      }
    }
  }

  // 海面七彩彩虹倒影光帶（傍晚與夜晚綻放炫目水面倒影！）
  const rainbowReflectMat = new THREE.MeshBasicMaterial({
    map: createRainbowReflectionTexture(),
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const rainbowReflectPlane = new THREE.Mesh(new THREE.PlaneGeometry(195, 58), rainbowReflectMat);
  rainbowReflectPlane.rotation.x = -Math.PI / 2;
  rainbowReflectPlane.position.set(0, 0.35, 14);
  rainbowBridgeGroup.add(rainbowReflectPlane);
  campusGroup.add(rainbowBridgeGroup);

  // =========================================================================
  // 2. 兩條主要柏油馬路：民族路（東側南北向）& 治平路（南側東西向）
  // =========================================================================
  const minzuRoadTex = createRoadTexture(true);
  minzuRoadTex.repeat.set(1, 14);
  const minzuRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 215),
    new THREE.MeshStandardMaterial({ map: minzuRoadTex, roughness: 0.9 })
  );
  minzuRoad.rotation.x = -Math.PI / 2;
  minzuRoad.position.set(86, 0.04, 8);
  minzuRoad.receiveShadow = true;
  campusGroup.add(minzuRoad);

  // 警衛室外的治平路：單車道純柏油路（寬 5.6m，無白線、無斑馬線！）
  const zhipingRoadTex = createSingleLaneRoadTexture();
  const zhipingRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 175),
    new THREE.MeshStandardMaterial({ map: zhipingRoadTex, roughness: 0.92 })
  );
  zhipingRoad.rotation.x = -Math.PI / 2;
  zhipingRoad.rotation.z = Math.PI / 2;
  zhipingRoad.position.set(-7.5, 0.045, 54.5);
  zhipingRoad.receiveShadow = true;
  campusGroup.add(zhipingRoad);

  // 民族路幹道斑馬線（治平路單車道不劃設斑馬線）
  const zebraMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
  function addCrosswalk(cx, cz, vertical = true) {
    for (let i = -3; i <= 3; i++) {
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(vertical ? 0.6 : 4.2, vertical ? 4.2 : 0.6),
        zebraMat
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(cx + (vertical ? i * 1.15 : 0), 0.06, cz + (vertical ? 0 : i * 1.15));
      campusGroup.add(stripe);
    }
  }
  addCrosswalk(86, 48, true);

  // 民族路・治平路口路牌與紅綠燈
  const streetSign1 = createSignTexture('治平路 Zhiping Rd.', {
    width: 320, height: 80, bgColor: '#15803d', textColor: '#ffffff', borderColor: '#f8fafc', fontSize: 28
  });
  const streetSign2 = createSignTexture('← 觀音亭・西瀛虹橋', {
    width: 320, height: 80, bgColor: '#78350f', textColor: '#fef3c7', borderColor: '#fde68a', fontSize: 26
  });
  const signPoleMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.4 });
  function addRoadSign(x, z, tex, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.6, 6), signPoleMat);
    p.position.y = 1.8;
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.62, 0.08),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 })
    );
    b.position.y = 3.35;
    g.add(p, b);
    campusGroup.add(g);
    addPropCircle(x, z, 0.2);
  }
  addRoadSign(75, 49.5, streetSign1, 0);
  addRoadSign(75, 61.5, streetSign2, 0);

  // 治平路與民族路街燈（避開校門正前方 z=-4，讓民族路正門前視野完全暢通！）
  for (let x = -70; x <= 70; x += 28) {
    addStreetLamp(x, 49.6, 0);
    addStreetLamp(x + 12, 60.6, Math.PI);
  }
  for (let z = -60; z <= 80; z += 28) {
    if (Math.abs(z + 4) < 14) continue; // 移除校門口正前方路燈 (78.5, -4)
    addStreetLamp(78.5, z, Math.PI / 2);
  }

  // 民族路對面景觀（澎湖縣政府意象矮牆與建築剪影，讓東側視野真實豐富）
  const countyGov = new THREE.Mesh(
    new THREE.BoxGeometry(28, 12, 68),
    new THREE.MeshStandardMaterial({ color: '#dfd3be', roughness: 0.85 })
  );
  countyGov.position.set(116, 6, -4);
  campusGroup.add(countyGov);

  // 馬公市區東南方遠景地標：「麥當勞高聳金黃 M 字招牌」（從莊敬樓 5F 走廊往東南望去，正好矗立於新行政大樓與學生活動中心之間的天際線上！）
  const mcdGroup = new THREE.Group();
  mcdGroup.position.set(128, 0, 68);
  mcdGroup.rotation.y = Math.atan2(-150, -94.2); // 正對莊敬樓 5F 觀景視角！
  const mcdBaseBldg = new THREE.Mesh(
    new THREE.BoxGeometry(16, 10, 14),
    new THREE.MeshStandardMaterial({ color: '#d6cfc2', roughness: 0.85 })
  );
  mcdBaseBldg.position.set(0, 5, -3);
  const mcdPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.56, 30.5, 10),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65, metalness: 0.35 })
  );
  mcdPole.position.set(0, 15.25, 0);
  const mcdRedBox = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.0, 1.0),
    new THREE.MeshStandardMaterial({ color: '#da291c', roughness: 0.45 })
  );
  mcdRedBox.position.set(0, 29.8, 0);
  const mcdGoldMat = new THREE.MeshStandardMaterial({
    color: '#ffc72c',
    emissive: new THREE.Color('#ffb703'),
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.15
  });
  nightLampMaterials.push(mcdGoldMat);
  const leftArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.8, 30.2, 0),
    new THREE.Vector3(-3.25, 35.6, 0),
    new THREE.Vector3(-1.95, 38.0, 0),
    new THREE.Vector3(-0.65, 35.4, 0),
    new THREE.Vector3(0, 31.2, 0)
  ]);
  const rightArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 31.2, 0),
    new THREE.Vector3(0.65, 35.4, 0),
    new THREE.Vector3(1.95, 38.0, 0),
    new THREE.Vector3(3.25, 35.6, 0),
    new THREE.Vector3(3.8, 30.2, 0)
  ]);
  const mcdArchL = new THREE.Mesh(new THREE.TubeGeometry(leftArchCurve, 20, 0.58, 10, false), mcdGoldMat);
  const mcdArchR = new THREE.Mesh(new THREE.TubeGeometry(rightArchCurve, 20, 0.58, 10, false), mcdGoldMat);
  mcdGroup.add(mcdBaseBldg, mcdPole, mcdRedBox, mcdArchL, mcdArchR);
  campusGroup.add(mcdGroup);

  // =========================================================================
  // 3. 中庭大梅花廣場、司令台與彩繪球場
  // =========================================================================
  const plazaMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 48),
    new THREE.MeshStandardMaterial({ map: createPlumPlazaTexture(), roughness: 0.88 })
  );
  plazaMesh.rotation.x = -Math.PI / 2;
  plazaMesh.position.set(8, 0.05, 0);
  plazaMesh.receiveShadow = true;
  campusGroup.add(plazaMesh);

  // 貼著敬業樓北側：整排相連的三個標準籃球場（x ∈ [-26, +34], z ∈ [12.6, 23.8]）＋ 6 座亮藍色籃球架（依實拍照片！）
  const courtMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 11.2),
    new THREE.MeshStandardMaterial({ map: createDoubleBasketballCourtTexture(), roughness: 0.85 })
  );
  courtMesh.rotation.x = -Math.PI / 2;
  courtMesh.position.set(4, 0.07, 18.2);
  courtMesh.receiveShadow = true;
  campusGroup.add(courtMesh);

  // 6 座亮藍色標準籃球架（透明壓克力籃板＋橘紅籃框，依實拍照片！）
  const hoopPoleMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.35, roughness: 0.4 });
  const hoopBoardMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.15,
    transparent: true,
    opacity: 0.72
  });
  const hoopBorderMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const hoopRimMat = new THREE.MeshStandardMaterial({ color: '#ea580c', metalness: 0.4, roughness: 0.4 });
  function addBasketballHoop(hx, hz, faceDir) {
    // faceDir: +1 朝東(+X)，-1 朝西(-X)
    const g = new THREE.Group();
    g.position.set(hx, 0, hz);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), hoopPoleMat);
    pole.position.y = 1.8;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.16), hoopPoleMat);
    arm.position.set(faceDir * 0.45, 3.35, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.12, 1.8), hoopBoardMat);
    board.position.set(faceDir * 0.9, 3.42, 0);
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 1.84), hoopBorderMat);
    frameTop.position.set(faceDir * 0.9, 3.98, 0);
    const frameBot = frameTop.clone();
    frameBot.position.y = 2.86;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 6, 16), hoopRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(faceDir * 1.2, 3.05, 0);
    const net = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.14, 0.42, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: '#f8fafc', wireframe: true })
    );
    net.position.set(faceDir * 1.2, 2.82, 0);
    g.add(pole, arm, board, frameTop, frameBot, rim, net);
    campusGroup.add(g);
    addPropBox(hx, hz, 0.42, 0.42);
  }
  // 西球場（x ∈ [-26, -6]）
  addBasketballHoop(-25.1, 18.2, 1);
  addBasketballHoop(-6.7, 18.2, -1);
  // 中球場（x ∈ [-6, +14]）
  addBasketballHoop(-5.3, 18.2, 1);
  addBasketballHoop(13.3, 18.2, -1);
  // 東球場（x ∈ [+14, +34]）
  addBasketballHoop(14.7, 18.2, 1);
  addBasketballHoop(33.1, 18.2, -1);

  // 東側中庭傳統黑瓦屋頂精神照壁（「氣成河山」，依實拍照片 2！）
  const spiritGroup = new THREE.Group();
  spiritGroup.position.set(42.2, 0, 11.5);
  spiritGroup.rotation.y = -Math.PI / 2; // 面向西側中庭停車區
  const spiritBase = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.72, 1.15),
    new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.6 })
  );
  spiritBase.position.y = 0.36;
  const spiritBody = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 2.65, 0.68),
    new THREE.MeshStandardMaterial({ map: createSpiritWallTexture(), roughness: 0.65 })
  );
  spiritBody.position.y = 2.02;
  spiritBody.castShadow = true;
  const spiritRoof = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.48, 1.65),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 })
  );
  spiritRoof.position.y = 3.55;
  spiritRoof.castShadow = true;
  spiritGroup.add(spiritBase, spiritBody, spiritRoof);
  campusGroup.add(spiritGroup);

  // 東側白線汽車停車格內停放的教職員汽車（精準對齊梅花廣場貼圖兩排白色停車格 x=24.0 / x=31.6, z ∈ [-16, +3.7]，完全避開還我河山照壁前！）
  const parkedCars = [
    { x: 24.0, z: -13.22, col: '#b91c1c' },
    { x: 31.6, z: -10.41, col: '#d6cfc4' },
    { x: 31.6, z: -4.78, col: '#f8fafc' },
    { x: 24.0, z: -1.97, col: '#334155' }
  ];
  parkedCars.forEach(({ x: cx, z: cz, col }) => {
    const car = new THREE.Group();
    car.position.set(cx, 0, cz);
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.75, 1.75),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.25 })
    );
    chassis.position.y = 0.6;
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.62, 1.55),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.2 })
    );
    cabin.position.set(-0.2, 1.22, 0);
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });
    for (const wx of [-1.25, 1.25]) {
      for (const wz of [-0.85, 0.85]) {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), wheelMat);
        wMesh.rotation.x = Math.PI / 2;
        wMesh.position.set(wx, 0.3, wz);
        car.add(wMesh);
      }
    }
    car.add(chassis, cabin);
    campusGroup.add(car);
    addPropBox(cx, cz, 4.15, 1.82);
  });

  // 司令台（中庭北側，附現代白色雨遮與國旗／校旗升旗台）
  const stageBase = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 4.5), wallWhiteMat);
  stageBase.position.set(6, 0.55, -22.2);
  stageBase.castShadow = true;
  stageBase.receiveShadow = true;
  campusGroup.add(stageBase);

  const stageCanopy = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.55, 5.4), wallWhiteMat);
  stageCanopy.position.set(6, 4.1, -22.2);
  stageCanopy.castShadow = true;
  campusGroup.add(stageCanopy);

  for (const px of [-1.2, 6, 13.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.1, 0.45), new THREE.MeshStandardMaterial({ color: '#94a3b8' }));
    col.position.set(px, 2.55, -23.8);
    campusGroup.add(col);
  }
  // 升旗桿與隨澎湖海風飄揚的中華民國國旗（3:2 標準比例，旗桿高 18.6m 直達莊敬樓 5F 視野高度，從 5F 走廊即可清楚看見國旗迎風飄揚！）
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.13, 18.6, 8),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.6 })
  );
  flagPole.position.set(6, 9.3, -18.8);
  campusGroup.add(flagPole);
  addPropCircle(6, -18.8, 0.25);

  const flagFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.7, roughness: 0.3 })
  );
  flagFinial.position.set(6, 18.68, -18.8);
  campusGroup.add(flagFinial);

  const flagGeo = new THREE.PlaneGeometry(2.7, 1.8, 12, 4);
  flagGeo.translate(1.35, 0, 0); // 左側旗桿邊固定在 x=0，讓青天白日緊貼旗桿
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({
      map: createROCFlagTexture(),
      side: THREE.DoubleSide,
      roughness: 0.55
    })
  );
  flagMesh.position.set(6.08, 17.52, -18.8);
  flagMesh.castShadow = true;
  campusGroup.add(flagMesh);
  animatedObjects.push({ type: 'flag', mesh: flagMesh, geo: flagGeo });

  // =========================================================================
  // 4. 三大主教學行政大樓（莊敬樓 5F、自強樓 3F、敬業樓 4F）
  // =========================================================================
  // 莊敬樓（北棟 5F：於西樓梯間 x ∈ [-11.4, -8.0] 與東樓梯間 x ∈ [+16.7, +20.1] 1F~5F 全高鏤空建置真實可步行樓梯間！5F 中段另鏤空建置 16m 學習中心與 8.7m 多功能討論室！）
  // 1F~4F 三段主體（避開西／東兩座全高鏤空樓梯間）
  addBuilding({
    x: -19.7, z: -33, w: 16.6, d: 10, h: 14.8, baseY: 0,
    floors: 4, cols: 3,
    wallColor: '#ecefe9', trimColor: null,
    solarPanels: false, parapet: false
  });
  addBuilding({
    x: 4.35, z: -33, w: 24.7, d: 10, h: 14.8, baseY: 0,
    floors: 4, cols: 5,
    wallColor: '#ecefe9', trimColor: null,
    solarPanels: false, parapet: false
  });
  addBuilding({
    x: 31.05, z: -33, w: 21.9, d: 10, h: 14.8, baseY: 0,
    floors: 4, cols: 4,
    wallColor: '#ecefe9', trimColor: null,
    solarPanels: false, parapet: false
  });
  // 5F 西翼（x ∈ [-28.0, -11.4]）與 5F 東翼（x ∈ [+20.1, +42.0]），中段留空給西／東樓梯間、16m 學習中心與多功能討論室！
  addBuilding({
    x: -19.7, z: -33, w: 16.6, d: 10, h: 3.7, baseY: 14.8,
    floors: 1, cols: 3,
    wallColor: '#ecefe9', trimColor: '#1d4ed8',
    solarPanels: true
  });
  addBuilding({
    x: 31.05, z: -33, w: 21.9, d: 10, h: 3.7, baseY: 14.8,
    floors: 1, cols: 4,
    wallColor: '#ecefe9', trimColor: '#1d4ed8',
    solarPanels: true
  });
  // 莊敬樓屋頂正中央招牌（維持原本高度與位置）
  const zjRoofLabel = new THREE.Mesh(
    new THREE.BoxGeometry(11, 2.1, 0.25),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('莊敬樓', {
        width: 384, height: 96, bgColor: 'rgba(15, 23, 42, 0.88)', textColor: '#f8fafc', borderColor: '#38bdf8', fontSize: 42
      }),
      roughness: 0.45
    })
  );
  zjRoofLabel.position.set(7, 20.05, -27.85);
  campusGroup.add(zjRoofLabel);

  // 莊敬樓 1F~4F 走廊最左側「男女廁所」（正對電梯，與 1F 配置完全一致；5F 同位置則為網路控制室！）
  const leftToiletWallMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.78 });
  const leftMenFrameMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.5 });
  const leftMenDoorMat = new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.6 });
  const leftWomenFrameMat = new THREE.MeshStandardMaterial({ color: '#db2777', roughness: 0.5 });
  const leftWomenDoorMat = new THREE.MeshStandardMaterial({ color: '#fce7f3', roughness: 0.6 });
  function addLeftCorridorRestroom(floor, baseY) {
    const g = new THREE.Group();
    const wallPanel = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.55, 0.14), leftToiletWallMat);
    wallPanel.position.set(-25.6, baseY + 1.78, -27.95);
    const menFrame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.35, 0.18), leftMenFrameMat);
    menFrame.position.set(-26.85, baseY + 1.18, -27.92);
    const menDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.22), leftMenDoorMat);
    menDoor.position.set(-26.85, baseY + 1.08, -27.91);
    const womenFrame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.35, 0.18), leftWomenFrameMat);
    womenFrame.position.set(-24.45, baseY + 1.18, -27.92);
    const womenDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.22), leftWomenDoorMat);
    womenDoor.position.set(-24.45, baseY + 1.08, -27.91);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.62, 0.14),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(`🚻 ${floor}F 男女廁所（🚹 男廁 ｜ 🚺 女廁）`, {
          width: 440, height: 64, bgColor: '#1e293b', textColor: '#f8fafc', borderColor: '#94a3b8', fontSize: 25
        })
      })
    );
    sign.position.set(-25.65, baseY + 3.05, -27.86);
    g.add(wallPanel, menFrame, menDoor, womenFrame, womenDoor, sign);
    if (floor === 1) {
      const gfLeftArrowSign = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.5, 0.12),
        new THREE.MeshStandardMaterial({
          map: createSignTexture('← 左轉到底右轉往操場', {
            width: 300, height: 56, bgColor: '#0f766e', textColor: '#fef08a', borderColor: '#99f6e4', fontSize: 24
          })
        })
      );
      gfLeftArrowSign.position.set(-26.5, 2.52, -27.82);
      g.add(gfLeftArrowSign);
    }
    campusGroup.add(g);
  }
  addLeftCorridorRestroom(1, 0);

  // === 依手繪平面圖：電梯出來左轉出建築物外（x ∈ [-31.8, -28.0]）一右轉即為戶外「往下斜坡（z: -28→-38）」＋「右彎 60° 弧形往下樓梯」直通操場！===
  const tunnelGroup = new THREE.Group();
  const tunnelFloorMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });
  const tunnelWallMat = new THREE.MeshStandardMaterial({ color: '#dbe1e8', roughness: 0.82 });
  const tunnelNosingMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 });
  const tunnelRailMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.75, roughness: 0.25 });

  // 1. 戶外轉角入口平台 (x ∈ [-31.8, -28.0], z ∈ [-28.0, -24.5], y=0) 與西側安全護牆
  const tunCornerFlat = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.6), tunnelFloorMat);
  tunCornerFlat.rotation.x = -Math.PI / 2;
  tunCornerFlat.position.set(-29.9, 0.04, -26.25);
  tunCornerFlat.receiveShadow = true;
  const cornerWestWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 3.6), tunnelWallMat);
  cornerWestWall.position.set(-31.72, -0.1, -26.25);
  cornerWestWall.castShadow = true;
  const tunEntrySign = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.6, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('↓ 往操場斜坡・弧形樓梯', {
        width: 380, height: 64, bgColor: '#0369a1', textColor: '#ffffff', borderColor: '#bae6fd', fontSize: 27
      })
    })
  );
  tunEntrySign.position.set(-29.9, 2.6, -27.95);
  tunnelGroup.add(tunCornerFlat, cornerWestWall, tunEntrySign);

  // 2. 戶外緊貼莊敬樓西牆「由上往下」混凝土斜坡 (x=-29.9, z: -28.0 → -38.0, y: 0.0 → -0.60)
  const trRampLen = Math.hypot(10.0, 0.60);
  const trRampAng = Math.atan2(0.60, 10.0);
  const trRamp = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.30, trRampLen + 0.08), tunnelFloorMat);
  trRamp.position.set(-29.9, -0.45, -33.0);
  trRamp.rotation.x = -trRampAng; // 南高(z=-28.0, y=0) → 北低(z=-38.0, y=-0.60) 戶外斜坡一路往下！
  trRamp.castShadow = true;
  trRamp.receiveShadow = true;
  // 斜坡實心下托混凝土牆（頂面低於 -0.72 絕不穿出斜坡表面）
  const trRampSupport = new THREE.Mesh(new THREE.BoxGeometry(3.76, 0.72, 10.0), tunnelWallMat);
  trRampSupport.position.set(-29.9, -1.08, -33.0);
  tunnelGroup.add(trRamp, trRampSupport);

  // 斜坡西側低護牆與左右兩側連續往下不鏽鋼扶手
  const rampWestWall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.55, trRampLen + 0.1), tunnelWallMat);
  rampWestWall.position.set(-31.72, -0.68, -33.0);
  rampWestWall.rotation.x = -trRampAng;
  rampWestWall.castShadow = true;
  tunnelGroup.add(rampWestWall);
  for (const rx of [-31.70, -28.14]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, trRampLen, 8), tunnelRailMat);
    bar.rotation.x = Math.PI / 2 - trRampAng;
    bar.position.set(rx, 0.62, -33.0);
    tunnelGroup.add(bar);
    for (const [pz, py] of [[-28.1, 0.0], [-33.0, -0.30], [-37.9, -0.60]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 6), tunnelRailMat);
      post.position.set(rx, py + 0.46, pz);
      tunnelGroup.add(post);
    }
  }

  // 3. 接續斜坡北端（z=-38.0）：6 階「向右（東北）微彎 60° 弧形往下混凝土樓梯」(y: -0.60 → -1.20) 直通操場！
  const arcCx = -24.2;
  const arcCz = -38.0;
  const arcRIn = 3.8;   // 貼合莊敬樓西北角 x=-28.0
  const arcROut = 7.6;  // 貼合斜坡西緣 x=-31.8
  const arcSweep = Math.PI / 3; // 60° 優雅弧彎面向紅土操場！
  const arcSteps = 6;
  const arcSegs = 6;
  for (let s = 0; s < arcSteps; s++) {
    const a0 = (s / arcSteps) * arcSweep;
    const a1 = ((s + 1) / arcSteps) * arcSweep;
    const topY = -0.60 - ((s + 1) / (arcSteps + 1)) * 0.60; // -0.686 → -1.114，踏下即達 -1.20
    const blockH = Math.max(0.22, topY + 1.32);

    const wedge = new THREE.Shape();
    for (let k = 0; k <= arcSegs; k++) {
      const a = a0 + (a1 - a0) * (k / arcSegs);
      const sx = arcCx - arcROut * Math.cos(a);
      const sy = -arcCz + arcROut * Math.sin(a);
      if (k === 0) wedge.moveTo(sx, sy);
      else wedge.lineTo(sx, sy);
    }
    for (let k = arcSegs; k >= 0; k--) {
      const a = a0 + (a1 - a0) * (k / arcSegs);
      const sx = arcCx - arcRIn * Math.cos(a);
      const sy = -arcCz + arcRIn * Math.sin(a);
      wedge.lineTo(sx, sy);
    }
    wedge.closePath();

    const stepMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(wedge, { depth: blockH, bevelEnabled: false }),
      tunnelFloorMat
    );
    stepMesh.rotation.x = -Math.PI / 2;
    stepMesh.position.y = topY - blockH;
    stepMesh.castShadow = true;
    stepMesh.receiveShadow = true;
    tunnelGroup.add(stepMesh);

    // 每階前緣（a1 處）止滑條
    const nx0 = arcCx - (arcRIn + 0.1) * Math.cos(a1);
    const nz0 = arcCz - (arcRIn + 0.1) * Math.sin(a1);
    const nx1 = arcCx - (arcROut - 0.1) * Math.cos(a1);
    const nz1 = arcCz - (arcROut - 0.1) * Math.sin(a1);
    const nLen = Math.hypot(nx1 - nx0, nz1 - nz0);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(nLen, 0.03, 0.08), tunnelNosingMat);
    nose.position.set((nx0 + nx1) / 2, topY + 0.015, (nz0 + nz1) / 2);
    nose.rotation.y = -a1;
    tunnelGroup.add(nose);
  }

  // 弧形樓梯內外側連續弧形不鏽鋼扶手與低矮側護緣
  for (const rRail of [arcRIn + 0.14, arcROut - 0.14]) {
    const railPts = [];
    const curbPts = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const a = t * arcSweep;
      const rx = arcCx - rRail * Math.cos(a);
      const rz = arcCz - rRail * Math.sin(a);
      const fy = -0.60 - 0.60 * t;
      railPts.push(new THREE.Vector3(rx, fy + 0.92, rz));
      curbPts.push(new THREE.Vector3(rx, fy + 0.18, rz));
      if (k === 4 || k === 8 || k === 12) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 6), tunnelRailMat);
        post.position.set(rx, fy + 0.46, rz);
        tunnelGroup.add(post);
      }
    }
    const railTube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 16, 0.042, 8, false),
      tunnelRailMat
    );
    const curbTube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curbPts), 16, 0.12, 6, false),
      tunnelWallMat
    );
    tunnelGroup.add(railTube, curbTube);
  }
  campusGroup.add(tunnelGroup);

  // 莊敬樓 1F 員生社小招牌（頂緣 3.41m < 2F 樓板底 3.56m，絕不穿出至二樓地板！）
  const coopSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.72, 0.16),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('員生社・合作社', { width: 320, height: 68, bgColor: '#0f766e', fontSize: 32 })
    })
  );
  coopSign.position.set(0, 3.05, -27.9);
  campusGroup.add(coopSign);

  // 自強樓（西棟 3F：依實拍照片 1 一樓下方架高 +2.4m，讓連成一條的 1F 走廊跨過中央穿堂仍具 2.18m 充裕通行淨高！）
  // 自強 1F 平台=2.4m、自強 2F=5.6m、自強 3F=8.8m（屋頂 12.0m）；北段東北側內部藏有連通自強 1F 平台與 2F 之室內樓梯，外牆完全封閉！
  const zqRaise = 2.4;
  addBuilding({
    x: -35.4, z: -14.75, w: 7.2, d: 19.5, h: 9.6, baseY: zqRaise,
    floors: 3, cols: 4, wallColor: '#eff2ed', trimColor: '#0284c7', solarPanels: false
  });
  addBuilding({
    x: -29.9, z: -10.0, w: 3.8, d: 10.0, h: 9.6, baseY: zqRaise,
    floors: 3, cols: 2, wallColor: '#eff2ed', trimColor: '#0284c7', solarPanels: false
  });
  addBuilding({
    x: -29.9, z: -19.75, w: 3.8, d: 9.5, h: 3.2, baseY: 8.8,
    floors: 1, cols: 2, wallColor: '#eff2ed', trimColor: '#0284c7', solarPanels: false
  });
  addBuilding({
    x: -34, z: 11.5, w: 10, d: 21, h: 9.6, baseY: zqRaise,
    floors: 3, cols: 6, wallColor: '#eff2ed', trimColor: '#0284c7', solarPanels: false
  });
  // 自強樓一樓下方架空層基座（y: 0 → 2.4m）：退縮深灰基牆＋支撐柱＋實拍青綠色托樑＋停放機車＋中央穿堂白磁磚翼牆！
  const zqUnderG = new THREE.Group();
  const zqUnderDarkMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
  const zqTealBeamMat = new THREE.MeshStandardMaterial({ color: '#14b8a6', roughness: 0.55 });
  const zqTileBalMat = new THREE.MeshStandardMaterial({ map: createWhiteTileGridTexture(22, 2), roughness: 0.65 });
  const zqStairNoseMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 });
  const zqRailMetalMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', metalness: 0.75, roughness: 0.3 });
  // 南北兩段退縮架空基牆（東緣退縮至 x=-30.1，營造真實架空陰影停機車空間！）
  const underBaseN = new THREE.Mesh(new THREE.BoxGeometry(8.9, zqRaise, 10.0), zqUnderDarkMat);
  underBaseN.position.set(-34.55, zqRaise / 2, -10.0);
  const underBaseS = new THREE.Mesh(new THREE.BoxGeometry(8.9, zqRaise, 21.0), zqUnderDarkMat);
  underBaseS.position.set(-34.55, zqRaise / 2, 11.5);
  const underBaseNW = new THREE.Mesh(new THREE.BoxGeometry(7.2, zqRaise, 9.5), zqUnderDarkMat);
  underBaseNW.position.set(-35.4, zqRaise / 2, -19.75);
  zqUnderG.add(underBaseN, underBaseS, underBaseNW);
  // 支撐柱與標誌性青綠色懸挑托樑（對齊照片 1！）
  for (const cz of [-13.5, -8.8, -5.2, 1.2, 6.2, 11.5, 16.8, 21.4]) {
    const uCol = new THREE.Mesh(new THREE.BoxGeometry(0.42, zqRaise, 0.42), concreteMat);
    uCol.position.set(-28.7, zqRaise / 2, cz);
    const tealBeam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 0.36), zqTealBeamMat);
    tealBeam.position.set(-28.1, zqRaise - 0.14, cz);
    zqUnderG.add(uCol, tealBeam);
  }
  // 中央往工廠穿堂兩側白磁磚階梯翼牆（對齊照片 1 右下角！）
  for (const wz of [-5.0, 1.0]) {
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.15, 0.28), zqTileBalMat);
    wingWall.position.set(-27.4, 0.58, wz);
    zqUnderG.add(wingWall);
  }
  // 架空凹槽內停放 4 台低多邊形機車（對齊照片 1！）
  const zqScooterMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45 });
  for (const sz of [3.2, 4.6, 13.5, 14.9]) {
    const sc = new THREE.Group();
    sc.position.set(-28.9, 0, sz);
    sc.rotation.y = Math.PI / 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 1.3), zqScooterMat);
    b.position.y = 0.52;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.1), zqScooterMat);
    h.position.set(0, 0.96, -0.4);
    sc.add(b, h);
    zqUnderG.add(sc);
  }
  // 自強樓 1F 架高「全線連通」白磁磚懸挑陽台走廊（y=2.4m，下緣淨高 2.18m 直接跨過下方往輪機／航海工廠通道！）
  // 東側護欄於中庭樓梯口（z∈[-11.5, -9.5]，正面朝向梅花廣場！）與南側樓梯口（z∈[22.2, 23.8]）留出寬敞入口銜接兩座 12 階地面樓梯！
  const zq1FBalSlab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 45.0), concreteMat);
  zq1FBalSlab.position.set(-27.2, zqRaise - 0.11, 1.7);
  zq1FBalSlab.castShadow = true;
  zq1FBalSlab.receiveShadow = true;
  const zq1FBalParaN = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 8.9), zqTileBalMat);
  zq1FBalParaN.position.set(-25.72, zqRaise + 0.48, -15.95); // z ∈ [-20.4, -11.5]
  const zq1FBalRailN = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 8.9), zqRailMetalMat);
  zq1FBalRailN.position.set(-25.72, zqRaise + 1.04, -15.95);
  const zq1FBalParaMain = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 31.7), zqTileBalMat);
  zq1FBalParaMain.position.set(-25.72, zqRaise + 0.48, 6.35); // z ∈ [-9.5, +22.2] 全線連成一條！
  const zq1FBalRailMain = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 31.7), zqRailMetalMat);
  zq1FBalRailMain.position.set(-25.72, zqRaise + 1.04, 6.35);
  const zq1FBalParaSouthCap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.96, 0.22), zqTileBalMat);
  zq1FBalParaSouthCap.position.set(-27.2, zqRaise + 0.48, 24.08);
  // 3F 白磁磚陽台護欄（y=8.8m）
  const zq3FBalPara = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 45.2), zqTileBalMat);
  zq3FBalPara.position.set(-25.72, 8.8 + 0.48, 1.7);
  zqUnderG.add(zq1FBalSlab, zq1FBalParaN, zq1FBalRailN, zq1FBalParaMain, zq1FBalRailMain, zq1FBalParaSouthCap, zq3FBalPara);

  // 自強樓 1F 中庭地面樓梯（正面朝東面向梅花廣場！z ∈ [-11.5, -9.5], x: -21.6 → -25.8 爬升 12 階直通 1F 架高連續走廊！）
  const zq1FNStairs = 12;
  const zq1FNRunX = 4.2;
  const zq1FNStepW = zq1FNRunX / zq1FNStairs;
  const zq1FNStepH = zqRaise / zq1FNStairs;
  for (let i = 0; i < zq1FNStairs; i++) {
    const sx = -25.8 + (i + 0.5) * zq1FNStepW;
    const topY = zqRaise - (i + 1) * zq1FNStepH;
    const bh = Math.max(0.22, topY + 0.06);
    const st = new THREE.Mesh(new THREE.BoxGeometry(zq1FNStepW + 0.04, bh, 2.0), concreteMat);
    st.position.set(sx, topY - bh / 2, -10.5);
    st.castShadow = true;
    st.receiveShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 1.96), zqStairNoseMat);
    nose.position.set(sx + zq1FNStepW * 0.44, topY + 0.01, -10.5);
    zqUnderG.add(st, nose);
  }
  // 雙側斜向不鏽鋼扶手（西高東低 → rotation.z = Math.PI/2 - tilt！）＋ 立柱穩固銜接階梯！
  const zq1FNRailLen = Math.hypot(zq1FNRunX, zqRaise);
  const zq1FNRailTilt = Math.atan2(zqRaise, zq1FNRunX);
  for (const rz of [-11.42, -9.58]) {
    const rBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, zq1FNRailLen, 6), zqRailMetalMat);
    rBar.rotation.z = Math.PI / 2 - zq1FNRailTilt;
    rBar.position.set(-23.7, zqRaise / 2 + 0.88, rz);
    zqUnderG.add(rBar);
    for (const [px, py] of [[-21.68, 0], [-23.7, zqRaise / 2], [-25.72, zqRaise]]) {
      const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.88, 6), zqRailMetalMat);
      rp.position.set(px, py + 0.44, rz);
      zqUnderG.add(rp);
    }
  }

  // 自強樓 1F 南側架高平台 ↔ 中庭地面 12 階實體樓梯（z ∈ [22.2, 23.8], x: -26.2 → -22.2, y: 2.4m → 0.0m，對齊照片 1 左側階梯！）
  const zq1FStairs = 12;
  const zq1FRunX = 4.0;
  const zq1FStepW = zq1FRunX / zq1FStairs;
  const zq1FStepH = zqRaise / zq1FStairs;
  for (let i = 0; i < zq1FStairs; i++) {
    const sx = -26.2 + (i + 0.5) * zq1FStepW;
    const topY = zqRaise - (i + 1) * zq1FStepH;
    const bh = Math.max(0.22, topY + 0.06);
    const st = new THREE.Mesh(new THREE.BoxGeometry(zq1FStepW + 0.04, bh, 1.6), concreteMat);
    st.position.set(sx, topY - bh / 2, 23.0);
    st.castShadow = true;
    st.receiveShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 1.56), zqStairNoseMat);
    nose.position.set(sx + zq1FStepW * 0.44, topY + 0.01, 23.0);
    zqUnderG.add(st, nose);
  }
  const zq1FRailLen = Math.hypot(zq1FRunX, zqRaise);
  const zq1FRailTilt = Math.atan2(zqRaise, zq1FRunX);
  for (const rz of [22.26, 23.74]) {
    const rBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, zq1FRailLen, 6), zqRailMetalMat);
    rBar.rotation.z = Math.PI / 2 - zq1FRailTilt;
    rBar.position.set(-24.2, zqRaise / 2 + 0.88, rz);
    zqUnderG.add(rBar);
    for (const [px, py] of [[-22.28, 0], [-24.2, zqRaise / 2], [-26.12, zqRaise]]) {
      const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.88, 6), zqRailMetalMat);
      rp.position.set(px, py + 0.44, rz);
      zqUnderG.add(rp);
    }
  }
  campusGroup.add(zqUnderG);

  // 自強樓中段（z ∈ [-5.0, +1.0]）由一樓平台 2.4m 起整棟皆為辦公室與教室（完全封實不鏤空看到下方樓梯！下方 0~2.4m 維持寬敞通道往輪機／航海工廠）
  addBuilding({
    x: -33.5, z: -2.0, w: 11.0, d: 6.0, h: 9.6, baseY: zqRaise,
    floors: 3, cols: 2, wallColor: '#eff2ed', trimColor: '#0284c7', solarPanels: false
  });

  // 自強樓通往輪機／航海實習工廠的「往下樓梯」（8 階混凝土階梯＋止滑條＋不鏽鋼扶手，從 y=0 降至 y=-1.2）
  const stairGroup = new THREE.Group();
  const stairStepMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });
  const stairNosingMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 });
  const stairRailMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.75, roughness: 0.25 });
  const numSteps = 8;
  const stepWidthX = 5.0 / numSteps; // 0.625m per step (x: -36.5 → -41.5)
  const stepDropY = 1.2 / numSteps;  // 0.15m per step (y: 0 → -1.2)
  for (let i = 0; i < numSteps; i++) {
    const sx = -36.5 - (i + 0.5) * stepWidthX;
    const topY = -(i + 1) * stepDropY;
    const blockH = 1.3 + topY; // 延伸到底部避免懸空
    const stepMesh = new THREE.Mesh(
      new THREE.BoxGeometry(stepWidthX + 0.04, Math.max(0.25, blockH), 5.8),
      stairStepMat
    );
    stepMesh.position.set(sx, topY - Math.max(0.25, blockH) / 2, -2);
    stepMesh.receiveShadow = true;
    stepMesh.castShadow = true;
    stairGroup.add(stepMesh);

    // 每階前緣深灰止滑條
    const nosing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 5.78), stairNosingMat);
    nosing.position.set(sx + stepWidthX * 0.45, topY + 0.01, -2);
    stairGroup.add(nosing);
  }
  // 左、中、右三道斜向不鏽鋼樓梯扶手
  const railLen = Math.hypot(5.0, 1.2);
  const railTilt = Math.atan2(1.2, 5.0);
  for (const rz of [-4.75, -2.0, 0.75]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, railLen, 8), stairRailMat);
    bar.rotation.z = Math.PI / 2 + railTilt; // 東高(-36.5, y=+0.95) → 西低(-41.5, y=-0.25) 平行階梯下降！
    bar.position.set(-39.0, 0.35, rz);
    stairGroup.add(bar);
    for (const [px, py] of [[-36.7, 0], [-39.0, -0.6], [-41.3, -1.2]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6), stairRailMat);
      post.position.set(px, py + 0.47, rz);
      stairGroup.add(post);
    }
  }
  // 自強樓穿堂入口處指示牌（朝東面向中庭）
  const stairSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.72, 4.6),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('↓ 往下樓梯・輪機／航海實習工廠', {
        width: 420, height: 68, bgColor: '#0369a1', textColor: '#ffffff', borderColor: '#bae6fd', fontSize: 28
      })
    })
  );
  stairSign.position.set(-25.52, 2.95, -2);
  stairGroup.add(stairSign);
  campusGroup.add(stairGroup);

  // =========================================================================
  // 4.5 莊敬樓與自強樓相連處「建築內嵌實體電梯井（1F~5F）」＋ 莊敬樓 2F~5F 走廊
  // =========================================================================
  const elevX = ELEVATOR_CONFIG.shaftX; // -26.5
  const elevZ = ELEVATOR_CONFIG.shaftZ; // -22.7
  const shaftW = 4.0;
  const shaftD = 3.6;
  const shaftH = 19.2;
  const elevatorGroup = new THREE.Group();
  elevatorGroup.position.set(elevX, 0, elevZ);

  // 實心建築牆面（與自強樓、莊敬樓同色瓷磚混凝土一體成形，非獨立透明玻璃塔！）
  const shaftFrameMat = new THREE.MeshStandardMaterial({ color: '#edf0eb', roughness: 0.8 });
  const shaftBlueTrimMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.58 });
  const metalDoorMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.65, roughness: 0.3 });

  // 電梯井實心三面建築外牆（西、南、東三面皆為實體建築牆，與校舍融為一體）
  const shaftWestWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, shaftH, shaftD), shaftFrameMat);
  shaftWestWall.position.set(-shaftW / 2 + 0.16, shaftH / 2, 0);
  const shaftSouthWall = new THREE.Mesh(new THREE.BoxGeometry(shaftW, shaftH, 0.32), shaftFrameMat);
  shaftSouthWall.position.set(0, shaftH / 2, shaftD / 2 - 0.16);
  shaftSouthWall.castShadow = true;
  shaftSouthWall.receiveShadow = true;
  const shaftEastWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, shaftH, shaftD), shaftFrameMat);
  shaftEastWall.position.set(shaftW / 2 - 0.16, shaftH / 2, 0);
  shaftEastWall.castShadow = true;
  shaftEastWall.receiveShadow = true;
  elevatorGroup.add(shaftWestWall, shaftSouthWall, shaftEastWall);

  // 北側門洞兩側實心牆柱與樓層橫樑（藏在建築內部的標準電梯門框）
  for (const sx of [-shaftW / 2 + 0.45, shaftW / 2 - 0.45]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.9, shaftH, 0.28), shaftFrameMat);
    jamb.position.set(sx, shaftH / 2, -shaftD / 2 + 0.14);
    elevatorGroup.add(jamb);
  }
  for (let f = 1; f <= 5; f++) {
    const fy = ELEVATOR_CONFIG.floorHeights[f];
    const header = new THREE.Mesh(new THREE.BoxGeometry(shaftW, 1.15, 0.28), shaftFrameMat);
    header.position.set(0, fy + 3.12, -shaftD / 2 + 0.14);
    elevatorGroup.add(header);
  }

  // 電梯頂部與校舍屋頂齊平之機房女兒牆與藍色飾邊
  const shaftCap = new THREE.Mesh(new THREE.BoxGeometry(shaftW + 0.16, 0.65, shaftD + 0.16), shaftFrameMat);
  shaftCap.position.set(0, shaftH + 0.32, 0);
  const shaftTrim = new THREE.Mesh(new THREE.BoxGeometry(shaftW + 0.2, 0.35, shaftD + 0.2), shaftBlueTrimMat);
  shaftTrim.position.set(0, shaftH - 0.15, 0);
  elevatorGroup.add(shaftCap, shaftTrim);

  // 全樓層（1F~5F）北側電梯門與門口地上「搭乘感應圓圈」：踏進圓圈才詢問是否搭乘電梯！
  const elevRingMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const elevPadMat = new THREE.MeshBasicMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.22, side: THREE.DoubleSide });
  const floorDoors = {};
  for (let f = 1; f <= 5; f++) {
    const fy = ELEVATOR_CONFIG.floorHeights[f];
    // 該樓層電梯門前方地上發光圓圈（半徑 0.98m，位置對齊 ELEVATOR_CONFIG.padZ = -25.75）
    const padOffsetZ = ELEVATOR_CONFIG.padZ - elevZ;
    const fRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.98, 28), elevRingMat);
    fRing.rotation.x = -Math.PI / 2;
    fRing.position.set(0, fy + 0.08, padOffsetZ);
    const fPad = new THREE.Mesh(new THREE.CircleGeometry(0.68, 28), elevPadMat);
    fPad.rotation.x = -Math.PI / 2;
    fPad.position.set(0, fy + 0.075, padOffsetZ);
    elevatorGroup.add(fRing, fPad);

    // 北側電梯雙開不鏽鋼滑門
    const dL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.55, 0.12), metalDoorMat);
    dL.position.set(-0.56, fy + 1.28, -shaftD / 2 + 0.12);
    const dR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.55, 0.12), metalDoorMat);
    dR.position.set(0.56, fy + 1.28, -shaftD / 2 + 0.12);
    elevatorGroup.add(dL, dR);
    floorDoors[f] = { left: dL, right: dR };

    // 該樓層電梯門上方樓層指示牌（朝北面向莊敬樓走廊）
    const fSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.52, 0.1),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(f === 1 ? '🛗 1F 電梯 (往 5F)' : `🛗 ${f}F 電梯`, {
          width: 280, height: 60, bgColor: '#0f172a', textColor: '#facc15', borderColor: '#38bdf8', fontSize: 28
        })
      })
    );
    fSign.position.set(0, fy + 2.95, -shaftD / 2 - 0.05);
    elevatorGroup.add(fSign);
  }

  // 室內密閉型電梯車廂（暖色頂燈、不鏽鋼與米白內牆、扶手，出口朝北直面莊敬樓與網路控制室）
  const elevatorCabin = new THREE.Group();
  const cabWallMat = new THREE.MeshStandardMaterial({ color: '#d6d3cb', roughness: 0.65 });
  const cabinFloor = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW - 0.7, 0.18, shaftD - 0.7),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 })
  );
  cabinFloor.position.y = 0.09;
  const cabinCeil = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW - 0.7, 0.16, shaftD - 0.7),
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 0.9
    })
  );
  cabinCeil.position.y = 2.85;
  const cabinBack = new THREE.Mesh(new THREE.BoxGeometry(shaftW - 0.72, 2.75, 0.1), cabWallMat);
  cabinBack.position.set(0, 1.45, (shaftD - 0.75) / 2);
  const cabinLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, shaftD - 0.72), cabWallMat);
  cabinLeft.position.set(-(shaftW - 0.75) / 2, 1.45, 0);
  const cabinRight = cabinLeft.clone();
  cabinRight.position.x = (shaftW - 0.75) / 2;
  const cabinRail = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW - 1.0, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.8, roughness: 0.2 })
  );
  cabinRail.position.set(0, 1.05, (shaftD - 0.95) / 2);
  elevatorCabin.add(cabinFloor, cabinCeil, cabinBack, cabinLeft, cabinRight, cabinRail);
  elevatorGroup.add(elevatorCabin);

  campusGroup.add(elevatorGroup);

  // =========================================================================
  // 4.6 莊敬樓 1F~5F 走廊：靠外整排相連洗手槽 ＋ 走廊盡頭「男廁 → 最底部女廁」
  // =========================================================================
  const corridorFloorMat = new THREE.MeshStandardMaterial({ color: '#dbe1e8', roughness: 0.82 });
  const railingWallMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.75 });
  const handrailMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.6, roughness: 0.35 });
  const sinkTileMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 });
  const sinkTrimMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.4 });
  const sinkBasinMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.18 });
  const menBlueMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.5 });
  const womenPinkMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.5 });
  const darkEntryMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });

  const menSignTex = createSignTexture('🚹 男廁', {
    width: 220, height: 84, bgColor: '#1d4ed8', textColor: '#ffffff', borderColor: '#bfdbfe', fontSize: 40
  });
  const womenSignTex = createSignTexture('🚺 女廁', {
    width: 220, height: 84, bgColor: '#be123c', textColor: '#ffffff', borderColor: '#fecdd3', fontSize: 40
  });
  const menSignMat = new THREE.MeshStandardMaterial({ map: menSignTex, roughness: 0.4 });
  const womenSignMat = new THREE.MeshStandardMaterial({ map: womenSignTex, roughness: 0.4 });

  // 輔助：沿走廊靠外側（南側）建立一整排相連的瓷磚洗手槽＋以 InstancedMesh 批次繪製水龍頭（高效能！）
  const faucetPositions = [];
  function addConnectedWashbasins(startX, endX, baseY) {
    const len = endX - startX;
    const midX = (startX + endX) / 2;
    const sinkZ = -25.02; // 緊貼南側護欄內緣（靠外側）

    // 連續相連瓷磚底座
    const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.72, 0.56), sinkTileMat);
    base.position.set(midX, baseY + 0.36, sinkZ);
    base.castShadow = true;
    base.receiveShadow = true;
    campusGroup.add(base);

    // 淡藍馬賽克腰帶飾條
    const trim = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.14, 0.58), sinkTrimMat);
    trim.position.set(midX, baseY + 0.66, sinkZ);
    campusGroup.add(trim);

    // 頂部連續相連白色陶瓷洗手槽凹槽
    const trough = new THREE.Mesh(new THREE.BoxGeometry(len - 0.16, 0.12, 0.4), sinkBasinMat);
    trough.position.set(midX, baseY + 0.74, sinkZ);
    campusGroup.add(trough);

    // 1F 洗手槽加入實體碰撞，人物絕不可穿過水槽！
    if (baseY === 0) {
      addPropBox(midX, sinkZ, len, 0.62);
    }

    // 記錄水龍頭座標，最後統一以 2 次 Draw Call 繪製全部水龍頭
    const spacing = 2.6;
    for (let fx = startX + 1.0; fx <= endX - 0.8; fx += spacing) {
      faucetPositions.push([fx, baseY, sinkZ]);
    }
  }

  function flushWashbasinFaucets() {
    if (faucetPositions.length === 0) return;
    const neckGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.24, 6);
    const spoutGeo = new THREE.BoxGeometry(0.05, 0.05, 0.18);
    const neckInst = new THREE.InstancedMesh(neckGeo, chromeMat, faucetPositions.length);
    const spoutInst = new THREE.InstancedMesh(spoutGeo, chromeMat, faucetPositions.length);
    const dummy = new THREE.Object3D();
    faucetPositions.forEach(([fx, baseY, sinkZ], idx) => {
      dummy.position.set(fx, baseY + 0.86, sinkZ + 0.2);
      dummy.updateMatrix();
      neckInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(fx, baseY + 0.96, sinkZ + 0.12);
      dummy.updateMatrix();
      spoutInst.setMatrixAt(idx, dummy.matrix);
    });
    neckInst.instanceMatrix.needsUpdate = true;
    spoutInst.instanceMatrix.needsUpdate = true;
    campusGroup.add(neckInst, spoutInst);
  }

  // 輔助：莊敬樓 2F~4F 走廊東西兩端封閉牆／安全矮牆（2F 電梯左側保留暢通接「往自強樓 1F／2F 連通樓梯」，3F~4F 西端封實；1F~4F 右轉東端無廁所！）
  function addUpperCorridorEndWalls(baseY, sealWest = true) {
    if (sealWest) {
      // 3F~4F 電梯出來左側（西端 x=-27.92, z ∈ [-28.0, -24.5]）整面實心白磁磚牆封閉！
      const westSealWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.7, 3.56), whiteTileWallMat);
      westSealWall.position.set(-27.92, baseY + 1.85, -26.25);
      westSealWall.castShadow = true;
      westSealWall.receiveShadow = true;
      campusGroup.add(westSealWall);
    }

    // 走廊最東端（x=41.9）安全矮牆護欄＋扶手（無廁所）
    const endParapet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 3.5), whiteTileWallMat);
    endParapet.position.set(41.9, baseY + 0.48, -26.25);
    const endRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 3.5), handrailMat);
    endRail.position.set(41.9, baseY + 1.05, -26.25);
    campusGroup.add(endParapet, endRail);
  }

  const corridorLen = 70.0; // x ∈ [-28.0, +42.0]（西端直接銜接電梯門口與網路控制室）
  const corridorCenterX = 7.0;
  const corridorZ = -26.25; // z ∈ [-28.0, -24.5]
  const parapetLen = 66.5;  // 南側護欄 x ∈ [-24.5, +42.0]，留出西側電梯開口
  const parapetCenterX = 8.75;

  const floorRoomLabels = {
    2: [[-18, '2F 數字中心・輪二甲／輪二乙'], [6, '2F 輪一甲／輪一乙'], [28, '2F 電一・資一']],
    3: [[-18, '3F 特學教室・食二甲／食二乙'], [6, '3F 食一甲／食一乙'], [28, '3F 電二・資二']],
    4: [[-18, '4F 養三・餐二甲／餐二乙'], [6, '4F 餐一甲／餐一乙'], [28, '4F 電三・資三']],
    5: [[-14, '5F 專科教室・物理教室'], [5, '5F 學習中心・觀海景觀台'], [27, '5F 多功能視聽室・電腦教室']]
  };

  // 電梯正對面空間：1F~4F 走廊最左側統一為「男女廁所」，5F 正對電梯則為「5F 網路控制室」（細節由 build5FRealFullCorridor 依實拍影片建置）！
  function addOppositeElevatorRoom(floor, baseY) {
    if (floor <= 4) {
      addLeftCorridorRestroom(floor, baseY);
      return;
    }
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.56, 0.12),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('5F 網路控制室', {
          width: 340, height: 64,
          bgColor: '#0f172a',
          textColor: '#38bdf8',
          borderColor: '#38bdf8',
          fontSize: 32
        })
      })
    );
    sign.position.set(-25.8, baseY + 2.95, -27.84);
    campusGroup.add(sign);
  }

  // 實景磁磚與地磚材質（依 5F 實拍影片：灰褐方格磨石地磚＋白色方格瓷磚護欄／立柱＋淺藍腰帶飾柱＋紅色消防管線！）
  const corridorTileFloorMat = new THREE.MeshStandardMaterial({
    map: createCorridorFloorTileTexture(28, 2),
    roughness: 0.78
  });
  const whiteTileLongMat = new THREE.MeshStandardMaterial({
    map: createWhiteTileGridTexture(24, 2),
    roughness: 0.65
  });
  const whiteTileColMat = new THREE.MeshStandardMaterial({
    map: createWhiteTileGridTexture(1, 16),
    roughness: 0.65
  });
  const whiteTileWallMat = new THREE.MeshStandardMaterial({
    map: createWhiteTileGridTexture(6, 4),
    roughness: 0.65
  });
  const colBlueBandMat = new THREE.MeshStandardMaterial({ color: '#60a5fa', roughness: 0.5 });
  const fireRedMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.42, metalness: 0.2 });
  const cableTrayMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.55 });
  const louverMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.7 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: '#ebe6dc', roughness: 0.8 });
  const brownStripeMat = new THREE.MeshStandardMaterial({ color: '#7c4a32', roughness: 0.7 });
  const woodDoorMat = new THREE.MeshStandardMaterial({ color: '#9a7152', roughness: 0.65 });
  const woodSlatMat = new THREE.MeshStandardMaterial({ color: '#5c3a28', roughness: 0.75 });
  const glassBlockMat = new THREE.MeshStandardMaterial({
    map: createGlassBlockTexture(),
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88
  });
  const menCheckerMat = new THREE.MeshStandardMaterial({
    map: createCheckerTileTexture('#8b9b8e', '#ece7dc', 4, 2),
    roughness: 0.72
  });
  const womenCheckerMat = new THREE.MeshStandardMaterial({
    map: createCheckerTileTexture('#c2877e', '#efe6da', 4, 2),
    roughness: 0.72
  });
  const steelBarMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', metalness: 0.78, roughness: 0.3 });

  // 5F 兩間可參觀教室自動開合門轉軸參照（回傳供 main.js 靠近時平順推門！）
  let discussionDoorPivot = null;
  let resourceWestDoorPivot = null;
  let resourceEastDoorPivot = null;
  let washiDoorLPivot = null;
  let washiDoorRPivot = null;
  let washiPadlockGroup = null;
  const washiLockMeshes = [];

  // 輔助：依兩段 5F 實拍影片完整建置「莊敬樓 5F 全長走廊隔間」＋ 第三段影片「可走入參觀之 5F 多功能討論室完整室內」！
  // 西端鐵柵門／電梯／網路控制室 → 專科教室 → 物理教室（科學家肖像）→ 西樓梯間 → 學習中心（黑門＋冷氣室外機）→ 多功能討論室 → 多功能視聽室 → 東樓梯間 → 電腦教室（白色鞋櫃）→ 男廁 → 無障礙廁所 → 女廁！
  function build5FRealFullCorridor(fy) {
    const g = new THREE.Group();
    const winFrameWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
    const winPaneMat = new THREE.MeshStandardMaterial({ color: '#7ea1b5', roughness: 0.2, metalness: 0.2 });
    const curtainMat = new THREE.MeshStandardMaterial({ color: '#d8e4ec', roughness: 0.85 });
    const whiteDoorMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.55 });
    const blackDoorMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.45 });
    const acBodyMat = new THREE.MeshStandardMaterial({ color: '#ebe7dc', roughness: 0.72 });
    const acRustMat = new THREE.MeshStandardMaterial({ color: '#9a5833', roughness: 0.88 });
    const acFanMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65 });
    const elecBoxMat = new THREE.MeshStandardMaterial({ color: '#dcd7c9', roughness: 0.75 });

    // 共用小物輔助：冷氣室外機（含微鏽頂緣與圓形風扇網，還原影片 00:19–00:28 與 00:54！）
    function addACUnit(ax) {
      const ac = new THREE.Group();
      ac.position.set(ax, fy, -27.68);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.74, 0.36), acBodyMat);
      box.position.y = 0.42;
      const rustTop = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.37), acRustMat);
      rustTop.position.y = 0.78;
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), acFanMat);
      fan.rotation.x = Math.PI / 2;
      fan.position.set(-0.14, 0.42, 0.19);
      const feet = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.38), concreteMat);
      feet.position.y = 0.03;
      ac.add(box, rustTop, fan, feet);
      g.add(ac);
    }

    // 共用小物輔助：垂直突出於走廊的白底黑字教室門牌（還原影片各教室門牌！）
    function addRoomBladeSign(sx, title, sub = '') {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.34, 0.82),
        new THREE.MeshStandardMaterial({
          map: createSignTexture(title, {
            width: 240, height: 92,
            bgColor: '#f8fafc', textColor: '#0f172a', borderColor: '#cbd5e1',
            fontSize: title.length > 4 ? 32 : 40, subText: sub
          })
        })
      );
      sign.position.set(sx, fy + 2.42, -27.45);
      g.add(sign);
    }

    // 共用小物輔助：帶半透玻璃與氣窗的教室門
    function addRoomDoor(dx, dark = false) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.32, 0.16), dark ? blackDoorMat : whiteDoorMat);
      frame.position.set(dx, fy + 1.16, -27.88);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.15, 0.2), winPaneMat);
      glass.position.set(dx, fy + 1.56, -27.87);
      const transom = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.65, 0.16), winPaneMat);
      transom.position.set(dx, fy + 2.68, -27.88);
      g.add(frame, glass, transom);
    }

    // 共用小物輔助：白框多格窗（可選加裝物理教室「科學家黑白肖像」！）
    function addWindowBay(wx, ww, withPortraits = false) {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.62, 0.14), winFrameWhiteMat);
      wf.position.set(wx, fy + 1.88, -27.88);
      const wg = new THREE.Mesh(new THREE.BoxGeometry(ww - 0.18, 1.42, 0.17), winPaneMat);
      wg.position.set(wx, fy + 1.88, -27.87);
      const curt = new THREE.Mesh(new THREE.BoxGeometry(ww - 0.3, 1.32, 0.14), curtainMat);
      curt.position.set(wx, fy + 1.88, -27.9);
      g.add(wf, wg, curt);
      // 垂直窗格白細條
      const panes = Math.max(2, Math.round(ww / 0.95));
      for (let i = 1; i < panes; i++) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.56, 0.19), winFrameWhiteMat);
        mullion.position.set(wx - ww / 2 + (ww * i) / panes, fy + 1.88, -27.86);
        g.add(mullion);
      }
      if (withPortraits) {
        const paperMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.7 });
        const headMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 });
        for (let i = 0; i < panes; i++) {
          const px = wx - ww / 2 + (ww * (i + 0.5)) / panes;
          const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.03), paperMat);
          sheet.position.set(px, fy + 1.56, -27.77);
          const portrait = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.04), headMat);
          portrait.position.set(px, fy + 1.62, -27.76);
          g.add(sheet, portrait);
        }
      }
    }

    // 0. 整條 5F 走廊北側天花板下方的「紅色消防水管」與「白色電纜線槽」＋ 南側整排白色百葉與不鏽鋼扶手＋圓拱外柱！
    const firePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, corridorLen - 1.5, 8), fireRedMat);
    firePipe.rotation.z = Math.PI / 2;
    firePipe.position.set(corridorCenterX, fy + 3.16, -27.45);
    const cableTray = new THREE.Mesh(new THREE.BoxGeometry(corridorLen - 3, 0.08, 0.36), cableTrayMat);
    cableTray.position.set(corridorCenterX, fy + 3.04, -27.18);
    g.add(firePipe, cableTray);

    // 南側不鏽鋼上欄杆（外側整排已改為連通洗手台，不再放置重疊百葉門！）
    const outerRail5F = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, parapetLen, 8), steelBarMat);
    outerRail5F.rotation.z = Math.PI / 2;
    outerRail5F.position.set(parapetCenterX, fy + 1.24, -24.6);
    g.add(outerRail5F);

    // 走廊外側柱間「圓弧拱門飾樑」（影片 00:08 與 01:08 招牌弧拱窗景！）
    for (let ax = -14; ax <= 34; ax += 12) {
      const archL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.36), whiteTileWallMat);
      archL.position.set(ax - 4.4, fy + 3.18, -24.65);
      archL.rotation.z = 0.22;
      const archR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.36), whiteTileWallMat);
      archR.position.set(ax + 4.4, fy + 3.18, -24.65);
      archR.rotation.z = -0.22;
      g.add(archL, archR);
    }

    // 北側白色方格磁磚基底牆（西翼 x ∈ [-28, -11.4] 與 東翼 x ∈ [20.1, 31.0]，西／東樓梯間與中段兩間教室皆留空可實際走入！）
    const northTileWest = new THREE.Mesh(new THREE.BoxGeometry(16.6, 3.45, 0.1), whiteTileWallMat);
    northTileWest.position.set(-19.7, fy + 1.72, -27.96);
    const northTileEast = new THREE.Mesh(new THREE.BoxGeometry(10.9, 3.45, 0.1), whiteTileWallMat);
    northTileEast.position.set(25.55, fy + 1.72, -27.96);
    g.add(northTileWest, northTileEast);

    // === A. 西端鐵柵門（x=-27.85）＋ 電梯前「請勿將水潑進電梯」小告示 ＋ 網路控制室（x ∈ [-27.8, -23.4]）===
    for (let gz = -27.7; gz <= -24.8; gz += 0.24) {
      const wBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.25, 6), steelBarMat);
      wBar.position.set(-27.85, fy + 1.62, gz);
      g.add(wBar);
    }
    for (const gy of [0.8, 1.8, 2.8]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.1), steelBarMat);
      hBar.position.set(-27.85, fy + gy, -26.25);
      g.add(hBar);
    }
    const elevNotice = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.36, 0.06),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('請勿將水潑進電梯', { width: 180, height: 140, bgColor: '#f8fafc', textColor: '#1e293b', borderColor: '#94a3b8', fontSize: 24 })
      })
    );
    elevNotice.position.set(-25.1, fy + 1.65, -24.42);
    g.add(elevNotice);
    // 網路控制室外兩台並排冷氣室外機＋東側白門
    addACUnit(-26.9);
    addACUnit(-25.65);
    addWindowBay(-26.25, 2.5, false);
    addRoomDoor(-24.2, false);

    // === B. 專科教室（x ∈ [-23.4, -17.4]：雙門＋白框多格窗＋門牌）===
    addRoomDoor(-22.6, false);
    addWindowBay(-20.4, 2.8, false);
    addRoomDoor(-18.2, false);
    addRoomBladeSign(-22.5, '專科教室');

    // === C. 物理教室（x ∈ [-17.4, -11.4]：雙門＋窗內張貼科學家黑白肖像＋門牌！）===
    addRoomDoor(-16.6, false);
    addWindowBay(-14.4, 2.9, true);
    addRoomDoor(-12.2, false);
    addRoomBladeSign(-16.5, '物理教室');

    // === D. 西樓梯間入口（x ∈ [-11.4, -8.0]，後方即為真實鏤空 5 層步行樓梯間！左側敞開直接走入下樓！）===
    const wExt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.56, 10), fireRedMat);
    wExt.position.set(-8.35, fy + 0.28, -27.78);
    g.add(wExt);
    // 右半側固定不鏽鋼鐵柵；左半側鐵門向內大幅敞開（直接走進去下樓！）
    for (let gx = -9.65; gx <= -8.25; gx += 0.22) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.05, 6), steelBarMat);
      bar.position.set(gx, fy + 1.52, -27.76);
      g.add(bar);
    }
    const wOpenLeaf = new THREE.Group();
    wOpenLeaf.position.set(-11.2, fy, -27.76);
    wOpenLeaf.rotation.y = 1.38;
    for (const ly of [0.1, 1.15, 2.35]) {
      const hbar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.06), steelBarMat);
      hbar.position.set(0.72, ly, 0);
      wOpenLeaf.add(hbar);
    }
    for (let bx = 0.08; bx <= 1.42; bx += 0.22) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.35, 6), steelBarMat);
      b.position.set(bx, 1.18, 0);
      wOpenLeaf.add(b);
    }
    const wGateTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), steelBarMat);
    wGateTop.position.set(-9.7, fy + 3.05, -27.76);
    const w5Sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.44, 0.08),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('🪜 西5F 樓梯間（可走下樓）', {
          width: 300, height: 56, bgColor: '#0f172a', textColor: '#f8fafc', borderColor: '#38bdf8', fontSize: 22
        })
      })
    );
    w5Sign.position.set(-9.7, fy + 3.12, -27.72);
    g.add(wOpenLeaf, wGateTop, w5Sign);

    // === E. 2.5 間教室寬敞尺度「5F 學習中心／資源班教室」完整 3D 室內（x ∈ [-8.0, +8.0], 寬 16.0m × 深 9.8m, y=14.8）===
    // （依手繪平面圖與 5 張實景照擴大為真實 2~3 間教室尺度：西側教學區 U 型上課桌／白板／臺灣百岳書櫃／後門／陽台門／電腦桌；中段寬敞黑框玻璃茶水間＋南北討論長桌＋L 型灰沙發與雙隔間書架掛白板；東側拉出寬敞辦公區容納三位女老師 NPC（前門左手邊紅衣黑褲女老師＋和室與木櫃中間走道側黑衣灰褲捲髮女老師與窗側棕衣米裙及肩髮女老師）、東北角和室（三紅春聯壁龕＋架高淺木雙開門）與東側莫蘭迪灰藍牆飲水機／鐵櫃！）
    addRoomBladeSign(-7.05, '學習中心', 'Learning Center');
    // 窗外兩台微鏽冷氣室外機（整齊收於窗下，遠離前門 x=7.34 與後門 x=-7.09！）
    addACUnit(-3.8);
    addACUnit(4.2);

    const woodFloorMat = new THREE.MeshStandardMaterial({ map: createWoodFloorTexture(), roughness: 0.62 });
    const clearWinMat = new THREE.MeshStandardMaterial({ color: '#d8f0ff', roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
    const oakTableMat = new THREE.MeshStandardMaterial({ color: '#d4be98', roughness: 0.55 });
    const oakLegMat = new THREE.MeshStandardMaterial({ color: '#8a5a38', roughness: 0.65 });
    const baseDarkMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.75 });
    const cleanWhiteboardMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.16, metalness: 0.04 });

    const resGroup = new THREE.Group();
    const resCeilMat = new THREE.MeshStandardMaterial({
      map: createBlackGridCeilingTexture(),
      roughness: 0.58,
      emissive: new THREE.Color('#fff7ed'),
      emissiveIntensity: 0.16
    });
    const resWhiteWallMat = new THREE.MeshStandardMaterial({ color: '#f3f2ee', roughness: 0.82 });
    const resSlateBlueMat = new THREE.MeshStandardMaterial({ color: '#618496', roughness: 0.84 }); // 實景照 3 東側莫蘭迪灰藍牆！
    const resCurtainMat = new THREE.MeshStandardMaterial({ color: '#d8ceb8', roughness: 0.88 });
    const resSofaMat = new THREE.MeshStandardMaterial({ color: '#787d84', roughness: 0.86 });
    const resCushionMat = new THREE.MeshStandardMaterial({ color: '#ede7dc', roughness: 0.88 });
    const resMintMat = new THREE.MeshStandardMaterial({ color: '#b1d0be', roughness: 0.55 });
    const resDarkWoodMat = new THREE.MeshStandardMaterial({ color: '#4c3527', roughness: 0.7 });
    const resAshWoodMat = new THREE.MeshStandardMaterial({ color: '#cbb997', roughness: 0.6 });
    const resWarmShelfMat = new THREE.MeshStandardMaterial({ color: '#b47c48', roughness: 0.65 });
    const resSteelCabMat = new THREE.MeshStandardMaterial({ color: '#d6d2bc', roughness: 0.62 });
    const resBlackSteelMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.4, metalness: 0.5 });
    const resSpringRedMat = new THREE.MeshStandardMaterial({ color: '#c81e1e', roughness: 0.45 });
    const resFridgeMat = new THREE.MeshStandardMaterial({ color: '#f4f2ea', roughness: 0.3, metalness: 0.1 });
    const resWaterJugMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.15, transparent: true, opacity: 0.62 });

    // 1. 寬 16m × 深 9.8m 暖木地板（+0.05m 零 Z-fighting）、黑色開放格柵天花板＋白色吸頂循環扇、屋頂與太陽能板、雙暖光照明！
    const resFloor = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.16, 9.8), woodFloorMat);
    resFloor.position.set(0.0, fy - 0.03, -32.9);
    resFloor.receiveShadow = true;
    const resCeil = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 9.8), resCeilMat);
    resCeil.rotation.x = Math.PI / 2;
    resCeil.position.set(0.0, fy + 3.46, -32.9);
    const resRoof = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.24, 10.1), roofMat);
    resRoof.position.set(0.0, fy + 3.62, -33.0);
    const resSolar = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.16, 7.2), solarMat);
    resSolar.position.set(0.0, fy + 4.45, -33.0);
    resSolar.rotation.x = 0.08;
    const resTrimN = new THREE.Mesh(new THREE.BoxGeometry(16.1, 0.26, 0.24), shaftBlueTrimMat);
    resTrimN.position.set(0.0, fy + 3.55, -37.95);
    const resTrimS = resTrimN.clone(); resTrimS.position.z = -28.02;
    const resLightW = new THREE.PointLight(0xfff7ed, 0.95, 18);
    resLightW.position.set(-4.2, fy + 2.9, -32.9);
    const resLightE = new THREE.PointLight(0xfff7ed, 1.0, 18);
    resLightE.position.set(4.2, fy + 2.9, -32.9);
    resGroup.add(resFloor, resCeil, resRoof, resSolar, resTrimN, resTrimS, resLightW, resLightE);
    // 天花板內嵌白色循環扇（實景照 2、4、6）
    for (const [fx, fz] of [[-5.2, -33.1], [-0.4, -32.5], [4.4, -32.8]]) {
      const cFan = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), whiteDoorMat);
      cFan.position.set(fx, fy + 3.38, fz);
      resGroup.add(cFan);
    }

    // 2. 西牆（x=-7.96：素白牆＋寬大無字白板＋布幕盒＋雙黑喇叭＋掛鐘）與 東牆（x=+7.96：實景照 3 莫蘭迪灰藍牆！）
    const resWallW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.55, 9.8), resWhiteWallMat);
    resWallW.position.set(-7.96, fy + 1.75, -32.9);
    const resWallE = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.55, 9.8), resSlateBlueMat);
    resWallE.position.set(7.96, fy + 1.75, -32.9);
    resGroup.add(resWallW, resWallE);

    const resWbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 4.48), chromeMat);
    resWbFrame.position.set(-7.86, fy + 1.86, -33.3);
    const resWb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.24, 4.4), cleanWhiteboardMat);
    resWb.position.set(-7.84, fy + 1.86, -33.3);
    const resWbTray = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 4.4), chromeMat);
    resWbTray.position.set(-7.79, fy + 1.24, -33.3);
    const resProjScreen = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.4), whiteDoorMat);
    resProjScreen.position.set(-7.81, fy + 2.68, -33.3);
    const resClock = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16), whiteDoorMat);
    resClock.rotation.z = Math.PI / 2;
    resClock.position.set(-7.84, fy + 2.52, -30.5);
    resGroup.add(resWbFrame, resWb, resWbTray, resProjScreen, resClock);
    for (const sz of [-35.65, -30.95]) {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.36), resBlackSteelMat);
      spk.position.set(-7.76, fy + 2.96, sz);
      resGroup.add(spk);
    }

    // 3. 北牆（z=-37.85：西北角白框玻璃「陽台門」＋整排臨海大透明窗＋木紋牆腰板＋米色窗簾＋3 台分離式冷氣！）
    const resNorthLow = new THREE.Mesh(new THREE.BoxGeometry(14.55, 1.02, 0.22), resDarkWoodMat);
    resNorthLow.position.set(0.72, fy + 0.51, -37.85);
    const resNorthHigh = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.58, 0.22), resWhiteWallMat);
    resNorthHigh.position.set(0.0, fy + 3.22, -37.85);
    const resNorthGlass = new THREE.Mesh(new THREE.BoxGeometry(14.35, 1.92, 0.06), clearWinMat);
    resNorthGlass.position.set(0.72, fy + 1.98, -37.85);
    resGroup.add(resNorthLow, resNorthHigh, resNorthGlass);
    const balDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.34, 0.12), whiteDoorMat);
    balDoorFrame.position.set(-7.22, fy + 1.18, -37.82);
    const balDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.18, 0.14), clearWinMat);
    balDoorGlass.position.set(-7.22, fy + 1.62, -37.82);
    resGroup.add(balDoorFrame, balDoorGlass);
    for (let mx = -6.4; mx <= 7.4; mx += 1.38) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.95, 0.12), winFrameWhiteMat);
      bar.position.set(mx, fy + 1.98, -37.85);
      resGroup.add(bar);
    }
    for (const cx of [-6.45, -2.55, 0.65, 3.25, 6.25]) {
      const curt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.32, 0.14), resCurtainMat);
      curt.position.set(cx, fy + 2.0, -37.65);
      resGroup.add(curt);
    }
    for (const acx of [-4.4, -0.5, 4.2]) {
      const acIn = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.24), whiteDoorMat);
      acIn.position.set(acx, fy + 2.96, -37.6);
      resGroup.add(acIn);
    }

    // 4. 南牆（z=-27.95：西南「後門」黑框玻璃門 x=-7.09 ＋ 整排 13.3m 走廊大透明窗與米色窗簾 ＋ 東南「前門」白玻璃門 x=7.34！）
    const resSouthLow = new THREE.Mesh(new THREE.BoxGeometry(13.38, 1.02, 0.22), resWhiteWallMat);
    resSouthLow.position.set(0.13, fy + 0.51, -27.95);
    const resSouthLowExt = new THREE.Mesh(new THREE.BoxGeometry(13.38, 1.02, 0.06), whiteTileWallMat);
    resSouthLowExt.position.set(0.13, fy + 0.51, -27.82);
    const resSouthHigh = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.58, 0.22), resWhiteWallMat);
    resSouthHigh.position.set(0.0, fy + 3.22, -27.95);
    const resSouthGlass = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.92, 0.06), clearWinMat);
    resSouthGlass.position.set(0.13, fy + 1.98, -27.95);
    resGroup.add(resSouthLow, resSouthLowExt, resSouthHigh, resSouthGlass);
    for (let mx = -6.0; mx <= 6.2; mx += 1.35) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.95, 0.12), winFrameWhiteMat);
      bar.position.set(mx, fy + 1.98, -27.95);
      resGroup.add(bar);
    }
    for (const cx of [-6.25, -2.6, -0.35, 2.55, 6.45]) {
      const curt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.25, 0.14), resCurtainMat);
      curt.position.set(cx, fy + 2.0, -28.14);
      resGroup.add(curt);
    }
    // 4a. 西南「後門」深黑框玻璃門（resourceWestDoorPivot，x=-7.62，寬 1.06，向內 -Z 推開！）
    resourceWestDoorPivot = new THREE.Group();
    resourceWestDoorPivot.position.set(-7.62, fy, -27.92);
    const rwBot = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.92, 0.08), blackDoorMat);
    rwBot.position.set(0.53, 0.46, 0);
    const rwL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.34, 0.08), blackDoorMat);
    rwL.position.set(0.055, 1.17, 0);
    const rwR = rwL.clone(); rwR.position.x = 1.005;
    const rwTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.13, 0.08), blackDoorMat);
    rwTop.position.set(0.53, 2.28, 0);
    const rwGlass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.28, 0.04), clearWinMat);
    rwGlass.position.set(0.53, 1.56, 0);
    const rwHandleOut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), chromeMat);
    rwHandleOut.position.set(0.92, 1.08, 0.07);
    const rwHandleIn = rwHandleOut.clone(); rwHandleIn.position.z = -0.07;
    resourceWestDoorPivot.add(rwBot, rwL, rwR, rwTop, rwGlass, rwHandleOut, rwHandleIn);
    const rwTransom = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.55, 0.08), clearWinMat);
    rwTransom.position.set(-7.09, fy + 2.65, -27.92);
    resGroup.add(resourceWestDoorPivot, rwTransom);

    // 4b. 東南「前門」白色玻璃門（resourceEastDoorPivot，x=6.82，寬 1.04，向內 -Z 推開！附上方黑喇叭）
    resourceEastDoorPivot = new THREE.Group();
    resourceEastDoorPivot.position.set(6.82, fy, -27.92);
    const reBot = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.02, 0.08), whiteDoorMat);
    reBot.position.set(0.52, 0.51, 0);
    const reL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.34, 0.08), whiteDoorMat);
    reL.position.set(0.055, 1.17, 0);
    const reR = reL.clone(); reR.position.x = 0.985;
    const reTop = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.13, 0.08), whiteDoorMat);
    reTop.position.set(0.52, 2.28, 0);
    const reGlass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.18, 0.04), clearWinMat);
    reGlass.position.set(0.52, 1.62, 0);
    const reKnobOut = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), chromeMat);
    reKnobOut.position.set(0.9, 1.02, 0.08);
    const reKnobIn = reKnobOut.clone(); reKnobIn.position.z = -0.08;
    resourceEastDoorPivot.add(reBot, reL, reR, reTop, reGlass, reKnobOut, reKnobIn);
    const reTransom = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.55, 0.08), clearWinMat);
    reTransom.position.set(7.34, fy + 2.65, -27.92);
    const eDoorSpk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.18), resBlackSteelMat);
    eDoorSpk.position.set(7.6, fy + 3.02, -28.15);
    resGroup.add(resourceEastDoorPivot, reTransom, eDoorSpk);

    // 輔助：快速建立簡約現代座椅
    function addSimpleChair(cx, cz, ry, seatMat = resMintMat, legMat = oakLegMat) {
      const ch = new THREE.Group();
      ch.position.set(cx, fy + 0.05, cz);
      ch.rotation.y = ry;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.38), seatMat);
      seat.position.y = 0.43;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.35, 0.04), seatMat);
      back.position.set(0, 0.64, -0.17);
      for (const [lx, lz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.43, 5), legMat);
        leg.position.set(lx, 0.215, lz);
        ch.add(leg);
      }
      ch.add(seat, back);
      resGroup.add(ch);
    }

    // 5. 【西側寬敞教學區（x ∈ [-8.0, -2.6]）】後門北側「臺灣百岳書櫃」＋「U 型開口朝西上課桌」＋「西北雙螢幕電腦桌」（實景照 6！）
    const swBookcase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.92, 0.42), resDarkWoodMat);
    swBookcase.position.set(-6.96, fy + 1.01, -29.82);

    // 5-mystery. 【隱藏神秘問號盒 ❓】藏於後門旁深棕書櫃頂部西側（紅圈位置），未找到前蓋著，點選後打開並彈出恭喜驚喜！
    {
      const qCanvas = document.createElement('canvas');
      qCanvas.width = 256;
      qCanvas.height = 256;
      const qCtx = qCanvas.getContext('2d');
      const grad = qCtx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.55, '#facc15');
      grad.addColorStop(1, '#f59e0b');
      qCtx.fillStyle = grad;
      qCtx.fillRect(0, 0, 256, 256);
      // 柔和立體邊框
      qCtx.strokeStyle = '#d97706';
      qCtx.lineWidth = 14;
      qCtx.strokeRect(7, 7, 242, 242);
      qCtx.strokeStyle = '#fef08a';
      qCtx.lineWidth = 6;
      qCtx.strokeRect(18, 18, 220, 220);
      // 四角經典圓形鉚釘凹點
      for (const [rx, ry] of [[42, 42], [214, 42], [42, 214], [214, 214]]) {
        qCtx.beginPath();
        qCtx.arc(rx, ry, 11, 0, Math.PI * 2);
        qCtx.fillStyle = '#d97706';
        qCtx.fill();
        qCtx.beginPath();
        qCtx.arc(rx + 2, ry + 2, 7, 0, Math.PI * 2);
        qCtx.fillStyle = '#f59e0b';
        qCtx.fill();
      }
      // 中央立體白色問號（附微陰影）
      qCtx.font = '900 170px "Arial Rounded MT Bold", "Noto Sans TC", sans-serif';
      qCtx.textAlign = 'center';
      qCtx.textBaseline = 'middle';
      qCtx.fillStyle = 'rgba(180, 83, 9, 0.35)';
      qCtx.fillText('?', 133, 140);
      qCtx.fillStyle = '#ffffff';
      qCtx.fillText('?', 128, 134);

      const qTex = new THREE.CanvasTexture(qCanvas);
      qTex.colorSpace = THREE.SRGBColorSpace;
      const qFaceMat = new THREE.MeshStandardMaterial({
        map: qTex,
        emissive: '#f59e0b',
        emissiveIntensity: 0.04,
        roughness: 0.42,
        metalness: 0.05
      });
      const qYellowMat = new THREE.MeshStandardMaterial({
        color: '#eab308',
        emissive: '#f59e0b',
        emissiveIntensity: 0.03,
        roughness: 0.42,
        metalness: 0.05
      });
      const qLidTopMat = new THREE.MeshStandardMaterial({
        color: '#eab308',
        emissive: '#f59e0b',
        emissiveIntensity: 0.04,
        roughness: 0.38,
        metalness: 0.06
      });
      const qInnerGlowMat = new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#fbbf24',
        emissiveIntensity: 0.95,
        roughness: 0.2
      });

      const qGroup = new THREE.Group();
      const qX = -5.62;
      const qBaseY = fy + 0.51; // 緊貼 U 型桌北翼下層抽屜隔板頂面（fy + 0.05 + 0.44 + 0.02）
      const qZ = -34.86;
      qGroup.position.set(qX, qBaseY, qZ);
      qGroup.rotation.y = 0.08;
      qGroup.scale.setScalar(0.52); // 精巧尺寸（約 17cm），恰巧藏進 U 型桌下層隔板內不穿桌！

      // 問號盒本體（四面印有立體白問號與四角鉚釘）
      const qBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.26, 0.32),
        [qFaceMat, qFaceMat, qYellowMat, qYellowMat, qFaceMat, qFaceMat]
      );
      qBody.position.y = 0.13;
      // 打開後才露出的內部金光與旋轉小金星
      const qInnerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.25), qInnerGlowMat);
      qInnerGlow.position.y = 0.24;
      qInnerGlow.visible = false;
      const qInnerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), qInnerGlowMat);
      qInnerStar.position.set(0, 0.25, 0);
      qInnerStar.visible = false;
      qGroup.add(qBody, qInnerGlow, qInnerStar);

      // 可掀開的黃色盒蓋樞紐（未點選前緊閉蓋著，點選後往後掀開）
      const qLidPivot = new THREE.Group();
      qLidPivot.position.set(0, 0.26, -0.17);
      const qLid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.065, 0.34), qLidTopMat);
      qLid.position.set(0, 0.0325, 0.17);
      // 盒蓋四邊微凸飾緣
      const qLidRim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.26), qYellowMat);
      qLidRim.position.set(0, 0.072, 0.17);
      qLidPivot.add(qLid, qLidRim);
      qGroup.add(qLidPivot);

      // 略微放大的透明點擊判定盒（縮放後仍維持順手好點）
      const qHitBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.58, 0.62),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      qHitBox.position.set(0, 0.2, 0);
      qGroup.add(qHitBox);

      const qEntry = {
        id: 'resource-room-mystery-box',
        kind: 'mystery-grid',
        icon: '❓',
        kicker: '✨ 學習中心神秘盲盒 ✨',
        titleFirst: '🎉 恭喜你找到神秘盲盒！',
        titleAgain: '❓ 打開神秘盲盒！',
        toastText: '❓ 恭喜你找到神秘盲盒！',
        title: '5F 學習中心神秘盲盒',
        locationLabel: '莊敬樓 5F 學習中心・U 型上課桌下層隔板',
        group: qGroup,
        lidPivot: qLidPivot,
        innerGlow: qInnerGlow,
        innerStar: qInnerStar,
        ribbonMat: qFaceMat,
        closedEmissive: 0.03,
        openAngle: -0.52,
        starBaseY: 0.28,
        floor: 5,
        indoor: true,
        x: qX,
        y: qBaseY + 0.1,
        z: qZ,
        opened: false
      };
      qGroup.traverse((obj) => {
        if (obj.isMesh) obj.userData.giftId = qEntry.id;
      });
      resGroup.add(qGroup);
      hiddenGifts.push(qEntry);
    }
    const baiyueMap = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 1.58, 0.03),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('臺灣百岳', { width: 180, height: 340, bgColor: '#e2ecd8', textColor: '#166534', borderColor: '#4d7c0f', fontSize: 34, subText: '100 Peaks' }),
        roughness: 0.78
      })
    );
    baiyueMap.position.set(-6.85, fy + 1.08, -30.05);
    resGroup.add(swBookcase, baiyueMap);

    // 寬敞 U 型淺木上課桌（開口朝西面對白板，長脊 x=-4.45，雙翼朝西延伸至 x=-6.55，附開放書架與圓弧端板！）
    const uTableG = new THREE.Group();
    uTableG.position.set(0, fy + 0.05, 0);
    const uSpineTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.055, 3.85), resAshWoodMat);
    uSpineTop.position.set(-4.45, 0.72, -33.12);
    const uSpineShelf = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 3.7), resAshWoodMat);
    uSpineShelf.position.set(-4.45, 0.44, -33.12);
    for (const wz of [-34.88, -31.36]) {
      const wingTop = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.055, 0.6), resAshWoodMat);
      wingTop.position.set(-5.55, 0.72, wz);
      const wingShelf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.52), resAshWoodMat);
      wingShelf.position.set(-5.55, 0.44, wz);
      const endArc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.055, 16), resAshWoodMat);
      endArc.position.set(-6.45, 0.72, wz);
      const endArcBot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16), resAshWoodMat);
      endArcBot.position.set(-6.45, 0.06, wz);
      const endPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.52), resAshWoodMat);
      endPost.position.set(-6.34, 0.36, wz);
      uTableG.add(wingTop, wingShelf, endArc, endArcBot, endPost);
    }
    for (const pz of [-34.65, -33.6, -32.65, -31.6]) {
      const legP = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.05), resAshWoodMat);
      legP.position.set(-4.45, 0.36, pz);
      uTableG.add(legP);
    }
    const uInnerRound = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 16), resAshWoodMat);
    uInnerRound.position.set(-6.12, 0.72, -34.02);
    const uInnerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 8), oakLegMat);
    uInnerLeg.position.set(-6.12, 0.36, -34.02);
    uTableG.add(uSpineTop, uSpineShelf, uInnerRound, uInnerLeg);
    resGroup.add(uTableG);
    addSimpleChair(-3.95, -34.1, -Math.PI / 2, resMintMat);
    addSimpleChair(-3.95, -33.1, -Math.PI / 2, resMintMat);
    addSimpleChair(-3.95, -32.1, -Math.PI / 2, resMintMat);
    addSimpleChair(-5.55, -35.42, 0, resMintMat);
    addSimpleChair(-5.55, -30.82, Math.PI, resMintMat);

    // 西北靠窗寬敞雙螢幕「電腦桌」（x ∈ [-5.6, -3.2]）
    const nwDesk = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.06, 0.68), oakTableMat);
    nwDesk.position.set(-4.42, fy + 0.76, -37.32);
    for (const lx of [-5.52, -3.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.62), resBlackSteelMat);
      leg.position.set(lx, fy + 0.4, -37.32);
      resGroup.add(leg);
    }
    for (const mx of [-5.0, -3.85]) {
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.04), baseDarkMat);
      mon.position.set(mx, fy + 1.0, -37.5);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.08), baseDarkMat);
      st.position.set(mx, fy + 0.83, -37.5);
      resGroup.add(mon, st);
      addSimpleChair(mx, -36.75, Math.PI, baseDarkMat, resBlackSteelMat);
    }
    resGroup.add(nwDesk);

    // 6. 【北排中左：寬敞黑框玻璃茶水間（x ∈ [-2.2, +0.4], 寬 2.6m × 深 3.3m，實景照 5！）】
    const cpGroup = new THREE.Group();
    const cpWWall = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.98, 3.25), resWhiteWallMat);
    cpWWall.position.set(-2.18, fy + 1.54, -36.12);
    const cpSGlass = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.88, 0.05), clearWinMat);
    cpSGlass.position.set(-0.9, fy + 1.49, -34.48);
    const cpEGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.88, 3.25), clearWinMat);
    cpEGlass.position.set(0.38, fy + 1.49, -36.12);
    cpGroup.add(cpWWall, cpSGlass, cpEGlass);
    for (const [px, pz] of [[-2.18, -34.48], [-0.9, -34.48], [0.38, -34.48], [0.38, -36.12], [0.38, -37.65]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.98, 0.07), resBlackSteelMat);
      post.position.set(px, fy + 1.52, pz);
      cpGroup.add(post);
    }
    const cpBeamS = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.07, 0.07), resBlackSteelMat);
    cpBeamS.position.set(-0.9, fy + 2.96, -34.48);
    const cpBeamE = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 3.28), resBlackSteelMat);
    cpBeamE.position.set(0.38, fy + 2.96, -36.12);
    const cpWoodPlank = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 2.75), resWarmShelfMat);
    cpWoodPlank.position.set(-0.9, fy + 3.08, -36.05);
    cpGroup.add(cpBeamS, cpBeamE, cpWoodPlank);
    for (const [lz, coneR, coneH] of [[-35.3, 0.16, 0.15], [-36.05, 0.11, 0.24], [-36.75, 0.12, 0.14]]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.48, 6), resBlackSteelMat);
      cord.position.set(-0.9, fy + 2.82, lz);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(coneR, coneH, 10), resBlackSteelMat);
      shade.position.set(-0.9, fy + 2.56, lz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 0.75 }));
      bulb.position.set(-0.9, fy + 2.48, lz);
      cpGroup.add(cord, shade, bulb);
    }
    const cpMap = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 1.15, 1.75),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('WORLD MAP', { width: 256, height: 170, bgColor: '#bae6fd', textColor: '#0f766e', borderColor: '#f59e0b', fontSize: 30, subText: '探索藍海世界' }),
        roughness: 0.7
      })
    );
    cpMap.position.set(-2.22, fy + 1.68, -35.95);
    const cpEastWb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.12, 1.65), cleanWhiteboardMat);
    cpEastWb.position.set(0.42, fy + 1.68, -36.05);
    const cpHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.45, 6), chromeMat);
    cpHandle.position.set(0.35, fy + 1.15, -34.88);
    // 茶水間內部設備：白色雙門大冰箱＋除濕機＋大型影印機＋碎紙機＋淺木櫃（黑印表機＋裝訂機）
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.84, 0.68), resFridgeMat);
    fridge.position.set(-0.15, fy + 0.97, -37.15);
    const fridgeGap = new THREE.Mesh(new THREE.BoxGeometry(0.69, 0.025, 0.03), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
    fridgeGap.position.set(-0.15, fy + 1.32, -36.8);
    const dehum = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.28), whiteDoorMat);
    dehum.position.set(-0.78, fy + 0.33, -37.28);
    const copier = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.02, 0.64), whiteDoorMat);
    copier.position.set(-1.38, fy + 0.56, -37.18);
    const copierTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.6), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 }));
    copierTop.position.set(-1.38, fy + 1.1, -37.18);
    const shredder = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.58, 0.38), whiteDoorMat);
    shredder.position.set(-1.92, fy + 0.34, -36.55);
    const bindShelf = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.72, 1.25), resAshWoodMat);
    bindShelf.position.set(-1.88, fy + 0.41, -35.65);
    const blkPrinter = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.4), resBlackSteelMat);
    blkPrinter.position.set(-1.88, fy + 0.9, -35.98);
    const binderMach = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.38), chromeMat);
    binderMach.position.set(-1.88, fy + 0.88, -35.34);
    cpGroup.add(cpMap, cpEastWb, cpHandle, fridge, fridgeGap, dehum, copier, copierTop, shredder, bindShelf, blkPrinter, binderMach);
    resGroup.add(cpGroup);

    // 7. 【北排中右】南北向討論長桌（x=1.4，左右各 3 椅）＋ 開放原木書櫃（櫃子(木)，x=2.45）！
    const nTable = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 2.5), oakTableMat);
    nTable.position.set(1.4, fy + 0.74, -36.05);
    for (const lz of [-37.15, -34.95]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.06), resBlackSteelMat);
      leg.position.set(1.4, fy + 0.39, lz);
      resGroup.add(leg);
    }
    resGroup.add(nTable);
    for (const cz of [-36.85, -36.05, -35.25]) {
      addSimpleChair(0.82, cz, Math.PI / 2, resAshWoodMat);
      addSimpleChair(1.98, cz, -Math.PI / 2, resAshWoodMat);
    }
    const nWoodCab = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.82, 2.85), resWarmShelfMat);
    nWoodCab.position.set(2.45, fy + 0.96, -36.05);
    for (const sy of [0.42, 0.86, 1.3, 1.72]) {
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 2.8), resDarkWoodMat);
      groove.position.set(2.45, fy + sy, -36.05);
      resGroup.add(groove);
    }
    resGroup.add(nWoodCab);

    // 8. 【和室與木櫃中間：寬敞兩座獨立老師辦公桌（x ∈ [2.66, 5.34] = 2.68m 寬敞辦公區，容納兩位女老師 NPC！）】
    // 8a. 靠窗側辦公桌（x=4.85, z=-36.90，給「及肩深棕髮・棕衣米裙」女老師！）
    const winDesk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 1.24), resAshWoodMat);
    winDesk.position.set(4.86, fy + 0.75, -36.9);
    const winDeskLegN = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.06), resAshWoodMat);
    winDeskLegN.position.set(4.86, fy + 0.39, -37.48);
    const winDeskLegS = winDeskLegN.clone(); winDeskLegS.position.z = -36.32;
    const winMon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.46), baseDarkMat);
    winMon.position.set(5.06, fy + 0.98, -36.9);
    resGroup.add(winDesk, winDeskLegN, winDeskLegS, winMon);
    addSimpleChair(4.28, -36.9, -Math.PI / 2, baseDarkMat, resBlackSteelMat);

    // 8b. 靠走道側辦公桌（x=4.85, z=-35.22，附白色印表機，給「棕色長捲髮・黑衣灰褲」女老師！）
    const aisleDesk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 1.18), resAshWoodMat);
    aisleDesk.position.set(4.86, fy + 0.75, -35.22);
    const aisleDeskLegN = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.06), resAshWoodMat);
    aisleDeskLegN.position.set(4.86, fy + 0.39, -35.78);
    const aisleDeskLegS = aisleDeskLegN.clone(); aisleDeskLegS.position.z = -34.66;
    const aisleMon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.46), baseDarkMat);
    aisleMon.position.set(5.06, fy + 0.98, -35.42);
    const aislePrinter = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.34), whiteDoorMat);
    aislePrinter.position.set(4.82, fy + 0.9, -34.82);
    resGroup.add(aisleDesk, aisleDeskLegN, aisleDeskLegS, aisleMon, aislePrinter);
    addSimpleChair(4.28, -35.22, -Math.PI / 2, baseDarkMat, resBlackSteelMat);

    // 9. 【東北角：寬敞「和室」（x ∈ [5.35, 7.95], 寬 2.6m，實景照 2！）】維持原本三格紅菱形春聯壁龕＋架高榻榻米室內＋雙開滑門＋3D 金色密碼鎖＋隱藏紅禮物盒！
    const washiGroup = new THREE.Group();
    const washiSideW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.45, 3.32), resWhiteWallMat);
    washiSideW.position.set(5.38, fy + 1.75, -36.12);
    const washiPillar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 3.45, 0.18), resWhiteWallMat);
    washiPillar.position.set(5.76, fy + 1.75, -34.5);
    washiGroup.add(washiSideW, washiPillar);
    for (let ni = 0; ni < 3; ni++) {
      const ny = 1.15 + ni * 0.64;
      const recess = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.08), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 }));
      recess.position.set(5.76, fy + ny, -34.42);
      const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.19, 0.03), resSpringRedMat);
      diamond.rotation.z = Math.PI / 4;
      diamond.position.set(5.76, fy + ny, -34.37);
      washiGroup.add(recess, diamond);
      if (ni === 1) {
        for (const sx of [5.52, 6.0]) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.02), resSpringRedMat);
          strip.position.set(sx, fy + ny, -34.4);
          washiGroup.add(strip);
        }
      }
    }

    // 和室架高榻榻米室內地板（y = fy + 0.48m）與暖色木質牆面
    const tatamiMat = new THREE.MeshStandardMaterial({ color: '#c4b98d', roughness: 0.88 });
    const washiTatami = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.48, 3.22), tatamiMat);
    washiTatami.position.set(6.72, fy + 0.24, -36.12);
    washiTatami.receiveShadow = true;
    const washiTatamiTrim = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.02, 0.08), new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.7 }));
    washiTatamiTrim.position.set(6.72, fy + 0.485, -36.12);
    const washiBackWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.45, 0.14), resWarmShelfMat);
    washiBackWall.position.set(6.72, fy + 1.75, -37.72);
    const washiEastWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.45, 3.32), resWarmShelfMat);
    washiEastWall.position.set(7.92, fy + 1.75, -36.12);
    const washiLight = new THREE.PointLight(0xfffbeb, 0.75, 8);
    washiLight.position.set(6.95, fy + 2.85, -36.1);
    washiGroup.add(washiTatami, washiTatamiTrim, washiBackWall, washiEastWall, washiLight);

    const lightSw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), whiteDoorMat);
    lightSw.position.set(6.04, fy + 0.9, -34.4);
    const washiStep = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.44, 0.18), resWhiteWallMat);
    washiStep.position.set(7.02, fy + 0.27, -34.5);
    const washiSill = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 0.22), resWarmShelfMat);
    washiSill.position.set(7.02, fy + 0.51, -34.48);
    const washiTopBeam = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.56, 0.18), resWhiteWallMat);
    washiTopBeam.position.set(7.02, fy + 3.2, -34.5);

    // 可左右滑開之雙開木門樞紐（密碼解鎖後平滑滑開讓玩家走入和室！）
    washiDoorLPivot = new THREE.Group();
    washiDoorLPivot.position.set(6.58, fy + 1.74, -34.52);
    const washiDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.42, 0.07), resAshWoodMat);
    const hdlL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.025), chromeMat);
    hdlL.position.set(0.36, -0.18, 0.05);
    washiDoorLPivot.add(washiDoorL, hdlL);

    washiDoorRPivot = new THREE.Group();
    washiDoorRPivot.position.set(7.46, fy + 1.74, -34.52);
    const washiDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.42, 0.07), resAshWoodMat);
    const hdlR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.025), chromeMat);
    hdlR.position.set(-0.36, -0.18, 0.05);
    washiDoorRPivot.add(washiDoorR, hdlR);

    // 和室門上「3D 金色密碼掛鎖」（可點擊放大旋轉轉盤輸入 635！）
    washiPadlockGroup = new THREE.Group();
    washiPadlockGroup.position.set(7.02, fy + 1.48, -34.36);
    const lockBrassMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      emissive: '#f59e0b',
      emissiveIntensity: 0.25,
      metalness: 0.65,
      roughness: 0.28
    });
    const lockShackleMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.85,
      roughness: 0.2
    });
    const lockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 16, Math.PI), lockShackleMat);
    lockShackle.position.y = 0.09;
    const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.08), lockBrassMat);
    const lockDialBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.06, 0.02),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 })
    );
    lockDialBar.position.set(0, -0.02, 0.045);
    const lockHitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.56, 0.42),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    washiPadlockGroup.add(lockShackle, lockBody, lockDialBar, lockHitBox);
    washiPadlockGroup.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.puzzleId = 'washi-lock';
        washiLockMeshes.push(obj);
      }
    });

    washiGroup.add(lightSw, washiStep, washiSill, washiTopBeam, washiDoorLPivot, washiDoorRPivot, washiPadlockGroup);
    resGroup.add(washiGroup);

    // 9-gift. 【移動至和室內的紅禮物盒 🎁】打開和室密碼鎖後才看得到，點選獲得神秘考卷並帶去隔壁討論室坐下作答！
    {
      const giftGroup = new THREE.Group();
      const giftX = 7.02;
      const giftBaseY = fy + 0.49; // 穩穩置於和室榻榻米地板上
      const giftZ = -36.05;
      giftGroup.position.set(giftX, giftBaseY, giftZ);
      giftGroup.rotation.y = -0.18;

      const giftBoxMat = new THREE.MeshStandardMaterial({
        color: '#ef4444',
        roughness: 0.42,
        metalness: 0.08
      });
      const giftLidMat = new THREE.MeshStandardMaterial({
        color: '#dc2626',
        roughness: 0.38,
        metalness: 0.08
      });
      const giftRibbonMat = new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#f59e0b',
        emissiveIntensity: 0.3,
        roughness: 0.28,
        metalness: 0.25
      });
      const giftInnerGlowMat = new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#fbbf24',
        emissiveIntensity: 0.95,
        roughness: 0.2
      });

      const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.32), giftBoxMat);
      boxBody.position.y = 0.11;
      const ribX = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.222, 0.052), giftRibbonMat);
      ribX.position.y = 0.111;
      const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.222, 0.33), giftRibbonMat);
      ribZ.position.y = 0.111;
      const innerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.25), giftInnerGlowMat);
      innerGlow.position.y = 0.20;
      innerGlow.visible = false;
      const innerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), giftInnerGlowMat);
      innerStar.position.set(0, 0.22, 0);
      innerStar.visible = false;
      giftGroup.add(boxBody, ribX, ribZ, innerGlow, innerStar);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.22, -0.17);
      const lidBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.068, 0.36), giftLidMat);
      lidBox.position.set(0, 0.034, 0.17);
      const lidRibX = new THREE.Mesh(new THREE.BoxGeometry(0.368, 0.072, 0.056), giftRibbonMat);
      lidRibX.position.set(0, 0.035, 0.17);
      const lidRibZ = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.368), giftRibbonMat);
      lidRibZ.position.set(0, 0.035, 0.17);
      const bowKnot = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.065), giftRibbonMat);
      bowKnot.position.set(0, 0.088, 0.17);
      const bowLoopL = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.058, 0.048), giftRibbonMat);
      bowLoopL.position.set(-0.068, 0.098, 0.17);
      bowLoopL.rotation.z = 0.38;
      const bowLoopR = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.058, 0.048), giftRibbonMat);
      bowLoopR.position.set(0.068, 0.098, 0.17);
      bowLoopR.rotation.z = -0.38;
      lidPivot.add(lidBox, lidRibX, lidRibZ, bowKnot, bowLoopL, bowLoopR);
      giftGroup.add(lidPivot);

      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.52, 0.58),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitBox.position.set(0, 0.22, 0);
      giftGroup.add(hitBox);

      const giftEntry = {
        id: 'washi-gift',
        kind: 'exam-gift',
        requiresTatami: true,
        title: '和室神秘紅禮物盒',
        locationLabel: '莊敬樓 5F 學習中心・和室內',
        group: giftGroup,
        lidPivot,
        innerGlow,
        innerStar,
        ribbonMat: giftRibbonMat,
        openAngle: -0.95,
        starBaseY: 0.32,
        floor: 5,
        indoor: true,
        x: giftX,
        y: giftBaseY + 0.2,
        z: giftZ,
        opened: false
      };
      giftGroup.traverse((obj) => {
        if (obj.isMesh) obj.userData.giftId = giftEntry.id;
      });
      resGroup.add(giftGroup);
      hiddenGifts.push(giftEntry);
    }

    // 10. 【東側灰藍牆設施（x=7.96，實景照 3！）】桶裝飲水機（上＋地面備用藍水桶）＋寬版米白雙滑門鐵櫃＋黑資料夾與白板＋前門旁灰垃圾桶！
    const wdBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.98, 0.38), resSteelCabMat);
    wdBody.position.set(7.68, fy + 0.54, -33.85);
    const wdJugTop = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 12), resWaterJugMat);
    wdJugTop.position.set(7.68, fy + 1.24, -33.85);
    const wdJugSpare = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 12), resWaterJugMat);
    wdJugSpare.position.set(7.68, fy + 0.27, -33.36);
    const eIronCab = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.1, 2.15), resSteelCabMat);
    eIronCab.position.set(7.64, fy + 0.6, -31.85);
    const eIronSeam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.04, 0.02), baseDarkMat);
    eIronSeam.position.set(7.39, fy + 0.6, -31.85);
    const eBinders = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.72), resBlackSteelMat);
    eBinders.position.set(7.64, fy + 1.3, -32.35);
    const eMiniWb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.46), cleanWhiteboardMat);
    eMiniWb.position.set(7.72, fy + 1.32, -31.65);
    const ePoster = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.42, 0.52),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('學習中心公告', { width: 180, height: 140, bgColor: '#f8fafc', textColor: '#0369a1', borderColor: '#cbd5e1', fontSize: 24 })
      })
    );
    ePoster.position.set(7.87, fy + 1.76, -32.15);
    const trashBin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, 0.3), resSofaMat);
    trashBin.position.set(7.74, fy + 0.37, -30.52);
    resGroup.add(wdBody, wdJugTop, wdJugSpare, eIronCab, eIronSeam, eBinders, eMiniWb, ePoster, trashBin);

    // 11. 【南排空間（實景照 3 & 4！）】雙隔間書架夾 L 型灰沙發（東書架掛白板）＋ 南長桌收納椅 ＋ 櫃子／鐵櫃 ＋ 前門左手邊寬敞教師 L 桌！
    function addMetalOakRack(rx, rz, depthZ = 2.05, withEastWhiteboard = false) {
      const rg = new THREE.Group();
      rg.position.set(rx, fy + 0.05, rz);
      for (const lz of [-depthZ / 2, 0, depthZ / 2]) {
        for (const lx of [-0.14, 0.14]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.9, 0.032), resBlackSteelMat);
          post.position.set(lx, 0.95, lz);
          rg.add(post);
        }
      }
      for (const sy of [0.14, 0.58, 1.02, 1.46, 1.88]) {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, depthZ + 0.04), oakTableMat);
        board.position.y = sy;
        rg.add(board);
      }
      if (withEastWhiteboard) {
        const hWbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 1.66), chromeMat);
        hWbFrame.position.set(0.18, 1.4, 0);
        const hWb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 1.6), cleanWhiteboardMat);
        hWb.position.set(0.19, 1.4, 0);
        rg.add(hWbFrame, hWb);
      }
      resGroup.add(rg);
    }
    // 11a. 西隔間書架（x=-2.32）＋ 寬敞灰色 L 型沙發（x=-1.15）＋ 東隔間掛白板書架（x=0.04）
    addMetalOakRack(-2.32, -29.25, 2.02, false);
    const sofaG = new THREE.Group();
    sofaG.position.set(-1.15, fy + 0.05, -28.95);
    const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 0.72), resSofaMat);
    sofaSeat.position.set(0, 0.22, 0.22);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 0.18), resSofaMat);
    sofaBack.position.set(0, 0.56, 0.54);
    const sofaChaise = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.72), resSofaMat);
    sofaChaise.position.set(0.52, 0.22, -0.46);
    for (const px of [-0.46, 0.12]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.13), resCushionMat);
      pil.position.set(px, 0.52, 0.36);
      sofaG.add(pil);
    }
    sofaG.add(sofaSeat, sofaBack, sofaChaise);
    resGroup.add(sofaG);
    addMetalOakRack(0.04, -29.25, 2.02, true);

    // 11b. 南長桌（x=1.45，實景照 4 左下原木黑框長桌＋灰色收納長椅＋3 座位）
    const sTable = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.72), resWarmShelfMat);
    sTable.position.set(1.45, fy + 0.74, -29.02);
    for (const lx of [0.62, 2.28]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.66), resBlackSteelMat);
      leg.position.set(lx, fy + 0.39, -29.02);
      resGroup.add(leg);
    }
    const sBenchBox = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.42, 0.38), resSofaMat);
    sBenchBox.position.set(1.45, fy + 0.26, -29.62);
    resGroup.add(sTable, sBenchBox);
    for (const sx of [0.95, 1.45, 1.95]) {
      addSimpleChair(sx, -28.45, 0, resCushionMat, resBlackSteelMat);
    }

    // 11c. 背靠背「櫃子」＋「鐵櫃」（x=2.82）
    const sWoodCab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.52, 1.95), resWarmShelfMat);
    sWoodCab.position.set(2.68, fy + 0.81, -29.22);
    const sIronCab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.52, 1.95), resSteelCabMat);
    sIronCab.position.set(3.0, fy + 0.81, -29.22);
    resGroup.add(sWoodCab, sIronCab);

    // 11d. 前門左手邊寬敞「教師 L 型辦公桌」（x ∈ [5.0, 6.18]，西側留出 1.8m 寬大空間放「黑直長髮・紅衣黑褲女老師 NPC」，東側留出前門大走道！）
    const seDeskN = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.74, 0.56), resAshWoodMat);
    seDeskN.position.set(5.58, fy + 0.42, -29.82);
    const seDeskS = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.74, 1.18), resAshWoodMat);
    seDeskS.position.set(5.86, fy + 0.42, -29.0);
    const seMon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.04), baseDarkMat);
    seMon.position.set(5.48, fy + 0.98, -29.85);
    resGroup.add(seDeskN, seDeskS, seMon);
    addSimpleChair(5.48, -30.38, Math.PI, resAshWoodMat, oakLegMat); // 桌前原木 Y 椅（實景照 3）
    addSimpleChair(5.06, -29.12, Math.PI / 2, baseDarkMat, resBlackSteelMat); // 辦公黑轉椅

    g.add(resGroup);

    // === F & G. 可推門走入參觀之「5F 多功能討論室」完整 3D 室內（x ∈ [+8.0, +16.7], 寬 8.7m, y=14.8）===
    // （整體平滑東移 +2.5m 緊鄰 16m 學習中心，保留全部六角桌、講台素白板、小紅燈籠與北側觀海大窗！）
    addRoomBladeSign(9.45, '多功能討論室', 'Multifunctional Workspace');
    const elecBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.14), elecBoxMat);
    elecBox.position.set(8.05, fy + 1.52, -27.6);
    g.add(elecBox);

    const roomGroup = new THREE.Group();
    roomGroup.position.x = 2.5;
    const mosaicWallMat = new THREE.MeshStandardMaterial({ map: createMosaicWallpaperTexture(), roughness: 0.82 });
    const ceilingMat = new THREE.MeshStandardMaterial({ map: createAcousticCeilingTexture(), roughness: 0.72, emissive: new THREE.Color('#fffbeb'), emissiveIntensity: 0.16 });
    const curtainGrayMat = new THREE.MeshStandardMaterial({ color: '#a1a8b0', roughness: 0.9 });
    const chairBlueMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.48 });
    const chairYellowMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.48 });
    const chairFrameMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', metalness: 0.4, roughness: 0.4 });
    const podiumWoodMat = new THREE.MeshStandardMaterial({ color: '#786250', roughness: 0.65 });

    // 1. 室內暖棕木紋地板（略高於 4F 屋頂板 +0.05m 徹底消除 Z-fighting）、天花板輕鋼架、屋頂板與太陽能板！
    const rmFloor = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.16, 9.8), woodFloorMat);
    rmFloor.position.set(9.85, fy - 0.03, -32.9);
    rmFloor.receiveShadow = true;
    const rmCeil = new THREE.Mesh(new THREE.PlaneGeometry(8.7, 9.8), ceilingMat);
    rmCeil.rotation.x = Math.PI / 2;
    rmCeil.position.set(9.85, fy + 3.46, -32.9);
    const rmRoof = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.24, 10.1), roofMat);
    rmRoof.position.set(9.85, fy + 3.62, -33.0);
    const rmSolar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 7.2), solarMat);
    rmSolar.position.set(9.85, fy + 4.45, -33.0);
    rmSolar.rotation.x = 0.08;
    const rmTrimN = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.26, 0.24), shaftBlueTrimMat);
    rmTrimN.position.set(9.85, fy + 3.55, -37.95);
    const rmTrimS = rmTrimN.clone(); rmTrimS.position.z = -28.02;
    // 室內柔光照明（讓討論室內部明亮溫暖）
    const rmLight = new THREE.PointLight(0xfffbeb, 1.05, 16);
    rmLight.position.set(9.8, fy + 2.9, -32.9);
    roomGroup.add(rmFloor, rmCeil, rmRoof, rmSolar, rmTrimN, rmTrimS, rmLight);

    // 地板內嵌銀色電源插座盒（影片 00:07–00:18 真實小細節）
    for (const [ox, oz] of [[7.6, -29.8], [9.5, -32.8], [10.6, -30.5]]) {
      const outlet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.22), chromeMat);
      outlet.position.set(ox, fy + 0.06, oz);
      roomGroup.add(outlet);
    }

    // 2. 西牆（講台與白板面）＋ 東牆（灰紋活動折疊隔間牆＋兩座白色玻璃門收納櫃）
    const rmWallW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.55, 9.8), mosaicWallMat);
    rmWallW.position.set(5.55, fy + 1.75, -32.9);
    const rmBaseW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 9.8), baseDarkMat);
    rmBaseW.position.set(5.58, fy + 0.07, -32.9);
    const rmWallE = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.55, 9.8), mosaicWallMat);
    rmWallE.position.set(14.12, fy + 1.75, -32.9);
    roomGroup.add(rmWallW, rmBaseW, rmWallE);
    // 東牆活動折疊隔間線條（影片 00:08 與 00:18）
    for (let pz = -36.5; pz <= -29.5; pz += 1.4) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.4, 0.04), concreteMat);
      seam.position.set(14.02, fy + 1.7, pz);
      roomGroup.add(seam);
    }
    // 東北角與東南角白色玻璃門收納櫃
    for (const cz of [-36.2, -30.0]) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.85, 1.25), whiteDoorMat);
      cab.position.set(13.75, fy + 0.92, cz);
      const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 1.05), winPaneMat);
      cabGlass.position.set(13.46, fy + 1.28, cz);
      roomGroup.add(cab, cabGlass);
    }

    // 3. 北牆（臨海操場大面透明觀景窗＋灰色垂墜窗簾＋兩台分離式冷氣室內機＋窗邊長木桌！）
    const northLow = new THREE.Mesh(new THREE.BoxGeometry(8.7, 1.02, 0.22), mosaicWallMat);
    northLow.position.set(9.85, fy + 0.51, -37.85);
    const northHigh = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.58, 0.22), mosaicWallMat);
    northHigh.position.set(9.85, fy + 3.22, -37.85);
    const northBase = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.14, 0.26), baseDarkMat);
    northBase.position.set(9.85, fy + 0.07, -37.82);
    const northGlass = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.92, 0.06), clearWinMat);
    northGlass.position.set(9.85, fy + 1.98, -37.85);
    roomGroup.add(northLow, northHigh, northBase, northGlass);
    for (let mx = 6.2; mx <= 13.5; mx += 1.2) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.95, 0.12), winFrameWhiteMat);
      bar.position.set(mx, fy + 1.98, -37.85);
      roomGroup.add(bar);
    }
    const northMidBar = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.07, 0.12), winFrameWhiteMat);
    northMidBar.position.set(9.85, fy + 2.38, -37.85);
    roomGroup.add(northMidBar);
    // 北窗灰色長窗簾與兩台白色分離式冷氣室內機
    for (const cx of [6.9, 9.6, 12.9]) {
      const curt = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.35, 0.14), curtainGrayMat);
      curt.position.set(cx, fy + 2.02, -37.65);
      roomGroup.add(curt);
    }
    for (const acx of [7.8, 12.2]) {
      const acIn = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.26), whiteDoorMat);
      acIn.position.set(acx, fy + 2.98, -37.6);
      roomGroup.add(acIn);
    }
    // 北窗邊長條木桌（影片 00:10–00:17）
    const northBenchTop = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 0.62), oakTableMat);
    northBenchTop.position.set(10.2, fy + 0.72, -37.3);
    roomGroup.add(northBenchTop);
    for (const lx of [7.1, 9.2, 11.3, 13.3]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.54), oakLegMat);
      leg.position.set(lx, fy + 0.36, -37.3);
      roomGroup.add(leg);
    }

    // 4. 南牆（面朝 5F 走廊：可推開的白色玻璃門＋真實透明走廊窗＋綁起灰色窗簾＋對講機＋窗邊斜長桌＋白色立扇！）
    // 門洞 x ∈ [5.80, 6.90] 留空可自由通行，門右側 x ∈ [6.90, 14.12] 設低矮馬賽克牆＋大透明窗！
    const southLow = new THREE.Mesh(new THREE.BoxGeometry(7.22, 1.02, 0.22), mosaicWallMat);
    southLow.position.set(10.51, fy + 0.51, -27.95);
    const southLowTileExt = new THREE.Mesh(new THREE.BoxGeometry(7.22, 1.02, 0.06), whiteTileWallMat);
    southLowTileExt.position.set(10.51, fy + 0.51, -27.82);
    const southHigh = new THREE.Mesh(new THREE.BoxGeometry(8.62, 0.58, 0.22), mosaicWallMat);
    southHigh.position.set(9.81, fy + 3.22, -27.95);
    const southGlass = new THREE.Mesh(new THREE.BoxGeometry(7.05, 1.92, 0.06), clearWinMat);
    southGlass.position.set(10.51, fy + 1.98, -27.95);
    const southMidBar = new THREE.Mesh(new THREE.BoxGeometry(7.15, 0.07, 0.12), winFrameWhiteMat);
    southMidBar.position.set(10.51, fy + 2.38, -27.95);
    roomGroup.add(southLow, southLowTileExt, southHigh, southGlass, southMidBar);
    for (let mx = 7.4; mx <= 13.7; mx += 1.25) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.95, 0.12), winFrameWhiteMat);
      bar.position.set(mx, fy + 1.98, -27.95);
      roomGroup.add(bar);
    }
    // 綁起的灰色窗簾＋門邊室內對講機（影片 00:22–00:23！）
    for (const cx of [7.3, 10.2, 13.3]) {
      const curt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.25, 0.14), curtainGrayMat);
      curt.position.set(cx, fy + 2.0, -28.15);
      roomGroup.add(curt);
    }
    const intercom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.08), whiteDoorMat);
    intercom.position.set(7.1, fy + 1.42, -28.1);
    roomGroup.add(intercom);

    // 可開合的白色玻璃教室門（附圓形銀色門把，靠近自動向內打開迎賓！）
    discussionDoorPivot = new THREE.Group();
    discussionDoorPivot.position.set(5.82, fy, -27.92);
    const dFrameBot = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.05, 0.08), whiteDoorMat);
    dFrameBot.position.set(0.53, 0.525, 0);
    const dFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.32, 0.08), whiteDoorMat);
    dFrameL.position.set(0.06, 1.16, 0);
    const dFrameR = dFrameL.clone(); dFrameR.position.x = 1.0;
    const dFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.08), whiteDoorMat);
    dFrameTop.position.set(0.53, 2.25, 0);
    const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.14, 0.04), clearWinMat);
    dGlass.position.set(0.53, 1.62, 0);
    const dKnobOut = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), chromeMat);
    dKnobOut.position.set(0.92, 1.02, 0.08);
    const dKnobIn = dKnobOut.clone(); dKnobIn.position.z = -0.08;
    discussionDoorPivot.add(dFrameBot, dFrameL, dFrameR, dFrameTop, dGlass, dKnobOut, dKnobIn);
    roomGroup.add(discussionDoorPivot);
    // 門上方氣窗
    const dTransom = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.55, 0.08), clearWinMat);
    dTransom.position.set(6.35, fy + 2.65, -27.92);
    roomGroup.add(dTransom);

    // 南窗邊梯形斜角長木桌（依指示不放置白色立扇）
    const southDesk = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 0.85), oakTableMat);
    southDesk.position.set(11.3, fy + 0.72, -28.65);
    const southDeskLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 0.7), oakLegMat);
    southDeskLeg1.position.set(9.3, fy + 0.36, -28.65);
    const southDeskLeg2 = southDeskLeg1.clone(); southDeskLeg2.position.x = 13.3;
    roomGroup.add(southDesk, southDeskLeg1, southDeskLeg2);

    // 5. 西牆講台區：架高木質講台（可實際踏上去！）＋ 乾淨無字大型白板＋投影布幕＋投影機＋教師白桌與綠背轉椅！
    const podium = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.26, 5.0), podiumWoodMat);
    podium.position.set(6.32, fy + 0.13, -32.7);
    podium.receiveShadow = true;
    const podiumTrim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 5.04), baseDarkMat);
    podiumTrim.position.set(6.32, fy + 0.12, -32.7);
    const whiteboardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.33, 4.28), chromeMat);
    whiteboardFrame.position.set(5.66, fy + 1.85, -32.7);
    const whiteboard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 4.2), cleanWhiteboardMat);
    whiteboard.position.set(5.68, fy + 1.85, -32.7);
    const wbTray = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 4.2), chromeMat);
    wbTray.position.set(5.74, fy + 1.22, -32.7);
    const screenBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.8), whiteDoorMat);
    screenBox.position.set(5.75, fy + 2.68, -32.7);
    const projector = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.36), whiteDoorMat);
    projector.position.set(7.4, fy + 3.05, -32.7);
    const projPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), chromeMat);
    projPole.position.set(7.4, fy + 3.26, -32.7);
    // 西北角白色教師桌＋亮綠色辦公椅
    const tDesk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.74, 1.25), whiteDoorMat);
    tDesk.position.set(6.45, fy + 0.37, -36.15);
    const tChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.48), new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.6 }));
    tChairBack.position.set(6.0, fy + 0.85, -36.15);
    const tChairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.48), baseDarkMat);
    tChairSeat.position.set(6.2, fy + 0.48, -36.15);
    roomGroup.add(podiumTrim, podium, whiteboardFrame, whiteboard, wbTray, screenBox, projector, projPole, tDesk, tChairBack, tChairSeat);

    // 6. 天花板懸掛 5 顆喜氣「小紅燈籠」＋ 兩台輕鋼架循環扇（影片 00:07–00:18 超有特色！）
    const lanternMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: new THREE.Color('#ef4444'), emissiveIntensity: 0.25, roughness: 0.45 });
    for (const [lx, lz] of [[7.6, -34.8], [9.5, -35.4], [11.6, -35.2], [9.2, -31.2], [11.5, -31.0]]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.35, 5), baseDarkMat);
      cord.position.set(lx, fy + 3.28, lz);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), lanternMat);
      orb.scale.y = 0.78;
      orb.position.set(lx, fy + 3.05, lz);
      roomGroup.add(cord, orb);
    }
    for (const [fx, fz] of [[7.8, -32.7], [11.2, -32.7]]) {
      const cFan = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), whiteDoorMat);
      cFan.position.set(fx, fy + 3.38, fz);
      roomGroup.add(cFan);
    }

    // 7. 室內核心主角：4 組「淺木六角形討論桌」＋ 每桌圍繞 6 張「藍黃相間洞洞學生椅」（影片 00:07–00:18！）
    function addHexDiscussionSet(tx, tz) {
      const setG = new THREE.Group();
      setG.position.set(tx, fy, tz);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.055, 6), oakTableMat);
      top.position.y = 0.73;
      top.castShadow = true;
      top.receiveShadow = true;
      setG.add(top);
      // 桌腳（6 支原木斜腳）
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 6;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.72, 6), oakLegMat);
        leg.position.set(Math.cos(a) * 0.76, 0.36, Math.sin(a) * 0.76);
        setG.add(leg);
      }
      // 圍繞 6 張藍黃交替白框學生椅
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const chair = new THREE.Group();
        chair.position.set(Math.cos(a) * 1.06, 0, Math.sin(a) * 1.06);
        chair.rotation.y = -a + Math.PI / 2;
        const cMat = k % 2 === 0 ? chairBlueMat : chairYellowMat;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.045, 0.38), cMat);
        seat.position.y = 0.44;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.045), cMat);
        back.position.set(0, 0.68, 0.17);
        for (const [lx, lz] of [[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]]) {
          const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 5), chairFrameMat);
          cl.position.set(lx, 0.22, lz);
          chair.add(cl);
        }
        chair.add(seat, back);
        setG.add(chair);
      }
      roomGroup.add(setG);
    }
    for (const tc of FLOOR5_DISCUSSION_ROOM.tableCircles) {
      addHexDiscussionSet(tc.cx - 2.5, tc.cz);
    }

    g.add(roomGroup);

    // === H. 東樓梯間入口（x ∈ [16.7, 20.1]，後方即為真實鏤空 5 層步行樓梯間！左側敞開直接走入下樓！）===
    const stairHydrant = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.14), fireRedMat);
    stairHydrant.position.set(19.72, fy + 1.35, -27.82);
    const eStairExt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.56, 10), fireRedMat);
    eStairExt.position.set(19.72, fy + 0.28, -27.78);
    g.add(stairHydrant, eStairExt);
    const gateTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), steelBarMat);
    gateTop.position.set(18.4, fy + 3.05, -27.76);
    g.add(gateTop);
    for (let gx = 18.45; gx <= 19.95; gx += 0.22) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.05, 6), steelBarMat);
      bar.position.set(gx, fy + 1.52, -27.76);
      g.add(bar);
    }
    const openLeaf = new THREE.Group();
    openLeaf.position.set(16.85, fy, -27.76);
    openLeaf.rotation.y = 1.38;
    const leafFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.06), steelBarMat);
    leafFrameTop.position.set(0.74, 2.35, 0);
    const leafFrameMid = leafFrameTop.clone(); leafFrameMid.position.y = 1.15;
    const leafFrameBot = leafFrameTop.clone(); leafFrameBot.position.y = 0.1;
    openLeaf.add(leafFrameTop, leafFrameMid, leafFrameBot);
    for (let bx = 0.08; bx <= 1.44; bx += 0.22) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.35, 6), steelBarMat);
      b.position.set(bx, 1.18, 0);
      openLeaf.add(b);
    }
    const e5Sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.44, 0.08),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('🪜 東5F 樓梯間（可走下樓）', {
          width: 300, height: 56, bgColor: '#0f172a', textColor: '#f8fafc', borderColor: '#38bdf8', fontSize: 22
        })
      })
    );
    e5Sign.position.set(18.4, fy + 3.12, -27.72);
    g.add(openLeaf, e5Sign);

    // === I. 電腦教室（x ∈ [20.1, 31.0]）：鋁框玻璃門、「電腦教室」白牌、白色三層鞋櫃、成排白框多格窗！===
    const compDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.38, 0.16), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45 }));
    compDoorFrame.position.set(20.95, fy + 1.19, -27.88);
    const compDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.08, 0.2), new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.2, metalness: 0.25 }));
    compDoorGlass.position.set(20.95, fy + 1.22, -27.87);
    const compDoorSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.34, 0.08),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('電腦教室', { width: 220, height: 76, bgColor: '#f8fafc', textColor: '#0f172a', borderColor: '#cbd5e1', fontSize: 40 })
      })
    );
    compDoorSign.position.set(22.0, fy + 2.25, -27.84);
    g.add(compDoorFrame, compDoorGlass, compDoorSign);

    // 電腦教室窗下「白色三層開放式鞋櫃」（x ∈ [22.1, 25.9]）
    const rackMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
    const rackBack = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.96, 0.04), rackMat);
    rackBack.position.set(24.0, fy + 0.48, -27.86);
    g.add(rackBack);
    for (const sy of [0.04, 0.34, 0.64, 0.94]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 0.36), rackMat);
      shelf.position.set(24.0, fy + sy, -27.7);
      g.add(shelf);
    }
    for (let dx = 22.12; dx <= 25.92; dx += 0.76) {
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.96, 0.36), rackMat);
      div.position.set(dx, fy + 0.48, -27.7);
      g.add(div);
    }

    addWindowBay(24.0, 3.6, false);
    addWindowBay(28.0, 3.6, false);

    // 全長各教室之間的「突出白磁磚隔間柱」（清楚隔開每間教室與樓梯間，絕不遮擋任何門洞！）
    for (const cx of [-23.4, -17.4, -11.4, -8.0, -2.5, 2.8, 8.0, 12.2, 16.7, 20.1, 26.0, 30.8]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.48, 3.45, 0.44), whiteTileColMat);
      pil.position.set(cx, fy + 1.72, -27.82);
      g.add(pil);
    }

    // === J. 東端三段式實景洗手間群（x ∈ [31.2, 41.8]）：男廁 → 無障礙廁所 → 女廁 ===
    const menAlcoveFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), menCheckerMat);
    menAlcoveFloor.rotation.x = -Math.PI / 2;
    menAlcoveFloor.position.set(32.8, fy + 0.03, -27.3);
    const menBack = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.2, 0.16), darkEntryMat);
    menBack.position.set(32.8, fy + 1.6, -27.94);
    for (const dx of [31.9, 32.9, 33.8]) {
      const stall = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.05, 0.18), woodDoorMat);
      stall.position.set(dx, fy + 1.05, -27.88);
      g.add(stall);
    }
    const menBlade5F = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.42, 0.88),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('🚹 男廁', { width: 200, height: 90, bgColor: '#f8fafc', textColor: '#0284c7', borderColor: '#14b8a6', fontSize: 38 })
      })
    );
    menBlade5F.position.set(31.25, fy + 2.65, -27.3);
    g.add(menAlcoveFloor, menBack, menBlade5F);

    const accWall = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.25, 0.24), creamWallMat);
    accWall.position.set(35.9, fy + 1.62, -27.78);
    const accStripe = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.24, 0.27), brownStripeMat);
    accStripe.position.set(35.9, fy + 1.25, -27.78);
    const accDoorRecess = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.28, 0.28), darkEntryMat);
    accDoorRecess.position.set(35.9, fy + 1.14, -27.78);
    const accSlideDoor = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.22, 0.08), woodDoorMat);
    accSlideDoor.position.set(36.22, fy + 1.12, -27.62);
    const accSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.42, 0.08),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('♿ WC', { width: 160, height: 110, bgColor: '#0284c7', textColor: '#ffffff', borderColor: '#bae6fd', fontSize: 40 })
      })
    );
    accSign.position.set(35.9, fy + 2.68, -27.62);
    g.add(accWall, accStripe, accDoorRecess, accSlideDoor, accSign);

    const womenAlcoveFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.85), womenCheckerMat);
    womenAlcoveFloor.rotation.x = -Math.PI / 2;
    womenAlcoveFloor.position.set(39.5, fy + 0.03, -27.25);
    const womenBack = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.2, 0.16), darkEntryMat);
    womenBack.position.set(39.5, fy + 1.6, -27.94);
    for (const dx of [38.2, 39.2]) {
      const stall = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.05, 0.18), woodDoorMat);
      stall.position.set(dx, fy + 1.05, -27.88);
      g.add(stall);
    }
    const gbBase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.22), creamWallMat);
    gbBase.position.set(39.25, fy + 0.09, -27.55);
    const glassBlockWall = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.05, 0.18), glassBlockMat);
    glassBlockWall.position.set(39.25, fy + 1.18, -27.55);
    g.add(gbBase, glassBlockWall);
    for (let sx = 38.65; sx <= 40.95; sx += 0.22) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.18, 0.12), woodSlatMat);
      slat.position.set(sx, fy + 2.78, -27.55);
      g.add(slat);
    }
    const fireWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.2), creamWallMat);
    fireWall.position.set(40.45, fy + 1.1, -27.55);
    const womenHydrant = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.16), fireRedMat);
    womenHydrant.position.set(40.55, fy + 1.48, -27.40);
    const extBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.56, 10), fireRedMat);
    extBody.position.set(40.05, fy + 0.28, -27.38);
    const extNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 8), darkEntryMat);
    extNozzle.position.set(40.05, fy + 0.62, -27.38);
    const standPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.25, 8), fireRedMat);
    standPipe.position.set(41.15, fy + 1.62, -27.46);
    const womenBlade5F = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.42, 0.88),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('🚺 女廁', { width: 200, height: 90, bgColor: '#f8fafc', textColor: '#e11d48', borderColor: '#fb7185', fontSize: 38 })
      })
    );
    womenBlade5F.position.set(41.05, fy + 2.65, -26.4);
    g.add(womenAlcoveFloor, womenBack, fireWall, womenHydrant, extBody, extNozzle, standPipe, womenBlade5F);

    // 5F 走廊最東端白色方格磁磚安全矮牆
    const endTiledParapet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.02, 3.5), whiteTileWallMat);
    endTiledParapet.position.set(41.9, fy + 0.51, -26.25);
    const endRail5F = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 3.5), handrailMat);
    endRail5F.position.set(41.9, fy + 1.08, -26.25);
    g.add(endTiledParapet, endRail5F);

    campusGroup.add(g);
  }

  // 輔助：莊敬樓「西／東兩座全高 1F~5F 真實可步行折返樓梯間」（每層 20 階水泥階梯＋止滑條＋不鏽鋼扶手＋北側觀海窗＋明亮燈光！）
  const stairNosingMatZj = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65 });
  const stairInnerWallMat = new THREE.MeshStandardMaterial({ color: '#edf0eb', roughness: 0.8 });
  const stairWinMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.15, metalness: 0.15, transparent: true, opacity: 0.28, side: THREE.DoubleSide });
  const stairLandMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.82 });

  function buildWalkableStairwellShaft(cx, tag) {
    const g = new THREE.Group();
    // 1. 樓梯井東西兩側實牆（x = cx ± 1.66，貫穿 1F~5F 全高 18.5m）＋屋頂板與太陽能板
    for (const sx of [cx - 1.66, cx + 1.66]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 18.5, 9.9), stairInnerWallMat);
      wall.position.set(sx, 9.25, -32.95);
      wall.receiveShadow = true;
      g.add(wall);
    }
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.26, 10.1), roofMat);
    roofSlab.position.set(cx, 18.62, -33.0);
    const roofTrimN = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.26, 0.24), shaftBlueTrimMat);
    roofTrimN.position.set(cx, 18.55, -37.95);
    const roofTrimS = roofTrimN.clone(); roofTrimS.position.z = -28.02;
    g.add(roofSlab, roofTrimN, roofTrimS);

    // 2. 北牆（z=-37.92）：每半層轉角平台配置大面透明觀海景觀窗，爬樓梯就能欣賞臨海操場與澎湖灣！
    for (let k = 0; k < 4; k++) {
      const midY = k * 3.7 + 1.85;
      const nLow = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.2), stairInnerWallMat);
      nLow.position.set(cx, midY + 0.52, -37.9);
      const nGlass = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.85, 0.06), stairWinMat);
      nGlass.position.set(cx, midY + 1.98, -37.9);
      const nBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.88, 0.12), wallWhiteMat);
      nBar.position.set(cx, midY + 1.98, -37.9);
      const nHigh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 0.2), stairInnerWallMat);
      nHigh.position.set(cx, midY + 3.3, -37.9);
      g.add(nLow, nGlass, nBar, nHigh);
    }
    const nBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 0.2), stairInnerWallMat);
    nBase.position.set(cx, 0.9, -37.9);
    g.add(nBase);

    // 室內柔和照明（2F 與 4F 雙燈源照亮整座 5 層樓梯井）
    for (const ly of [5.4, 13.0]) {
      const pt = new THREE.PointLight(0xfffbeb, 0.95, 16);
      pt.position.set(cx, ly, -33.2);
      g.add(pt);
    }

    // 3. 1F~5F 南側各樓層入口檯面（z ∈ [-30.0, -28.0]）＋ 樓層號碼牌
    for (let f = 1; f <= 5; f++) {
      const fy = (f - 1) * 3.7;
      const southLand = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.22, 2.05), stairLandMat);
      southLand.position.set(cx, fy - 0.11, -29.0);
      southLand.receiveShadow = true;
      const fPlaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.52, 1.15),
        new THREE.MeshStandardMaterial({
          map: createSignTexture(`${tag}${f}F`, { width: 180, height: 84, bgColor: '#0f172a', textColor: '#38bdf8', borderColor: '#bae6fd', fontSize: 42 })
        })
      );
      fPlaque.position.set(cx - 1.54, fy + 1.95, -29.0);
      g.add(southLand, fPlaque);
    }

    // 4. 四段折返實體樓梯（k=0: 1F→2F, k=1: 2F→3F, k=2: 3F→4F, k=3: 4F→5F）
    const stepsPerHalf = 10;
    const flightLen = 5.2; // z: -30.0 ↔ -35.2
    const stepD = flightLen / stepsPerHalf; // 0.52m
    const stepH = 1.85 / stepsPerHalf;      // 0.185m
    const railLen = Math.hypot(flightLen, 1.85);
    const railTilt = Math.atan2(1.85, flightLen);

    for (let k = 0; k < 4; k++) {
      const baseY = k * 3.7;
      const midY = baseY + 1.85;

      // 4a. 西半側下行→上行 10 階（x ∈ [cx-1.6, cx-0.08], z: -30.0 → -35.2, y: baseY → midY）
      for (let i = 0; i < stepsPerHalf; i++) {
        const sz = -30.0 - (i + 0.5) * stepD;
        const topY = baseY + (i + 1) * stepH;
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.52, stepH + 0.16, stepD + 0.04), concreteMat);
        st.position.set(cx - 0.84, topY - (stepH + 0.16) / 2, sz);
        st.receiveShadow = true;
        const nose = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.06), stairNosingMatZj);
        nose.position.set(cx - 0.84, topY + 0.01, sz + stepD * 0.45);
        g.add(st, nose);
      }
      // 西側梯扶手（靠中央側：北高 z=-35.2, y=midY+0.88 ← 南低 z=-30.0, y=baseY+0.88 → rotation.x = Math.PI/2 + railTilt！）
      const railW = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, railLen, 6), steelBarMat);
      railW.rotation.x = Math.PI / 2 + railTilt;
      railW.position.set(cx - 0.09, baseY + 0.925 + 0.88, -32.6);
      g.add(railW);
      // 西側梯扶手垂直小立柱（穩固銜接踏階與斜扶手，無懸空斷裂！）
      for (const t of [0.02, 0.35, 0.68, 0.98]) {
        const pz = -30.0 - t * flightLen;
        const py = baseY + t * 1.85;
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.88, 6), steelBarMat);
        bal.position.set(cx - 0.09, py + 0.44, pz);
        g.add(bal);
      }

      // 4b. 北側半層轉折大平台（z ∈ [-37.8, -35.2], 寬 3.3m, y = midY）＋ 方向牌！
      const midLand = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.24, 2.65), stairLandMat);
      midLand.position.set(cx, midY - 0.12, -36.5);
      midLand.receiveShadow = true;
      // 北側轉折平台扶手橫向銜接桿（連接西側斜扶手上端與東側斜扶手下端！）
      const midJoinRail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), steelBarMat);
      midJoinRail.rotation.z = Math.PI / 2;
      midJoinRail.position.set(cx, midY + 0.88, -35.16);
      const dirSign = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.42, 0.06),
        new THREE.MeshStandardMaterial({
          map: createSignTexture(`↑ 往 ${k + 2}F  ｜  ↓ 往 ${k + 1}F`, {
            width: 300, height: 60, bgColor: '#1e293b', textColor: '#fef08a', borderColor: '#38bdf8', fontSize: 24
          })
        })
      );
      dirSign.position.set(cx, midY + 2.35, -37.75);
      g.add(midLand, midJoinRail, dirSign);

      // 4c. 東半側續上 10 階（x ∈ [cx+0.08, cx+1.6], z: -35.2 → -30.0, y: midY → baseY+3.7）
      for (let i = 0; i < stepsPerHalf; i++) {
        const sz = -35.2 + (i + 0.5) * stepD;
        const topY = midY + (i + 1) * stepH;
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.52, stepH + 0.16, stepD + 0.04), concreteMat);
        st.position.set(cx + 0.84, topY - (stepH + 0.16) / 2, sz);
        st.receiveShadow = true;
        const nose = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.06), stairNosingMatZj);
        nose.position.set(cx + 0.84, topY + 0.01, sz - stepD * 0.45);
        g.add(st, nose);
      }
      // 東側梯扶手（靠中央側：南高 z=-30.0, y=baseY+3.7+0.88 ← 北低 z=-35.2, y=midY+0.88 → rotation.x = Math.PI/2 - railTilt！）
      const railE = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, railLen, 6), steelBarMat);
      railE.rotation.x = Math.PI / 2 - railTilt;
      railE.position.set(cx + 0.09, midY + 0.925 + 0.88, -32.6);
      g.add(railE);
      // 東側梯扶手垂直小立柱 ＋ 南側平台橫向銜接桿（連接本層東梯上端與下一層西梯下端！）
      for (const t of [0.02, 0.35, 0.68, 0.98]) {
        const pz = -35.2 + t * flightLen;
        const py = midY + t * 1.85;
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.88, 6), steelBarMat);
        bal.position.set(cx + 0.09, py + 0.44, pz);
        g.add(bal);
      }
      const topJoinRail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), steelBarMat);
      topJoinRail.rotation.z = Math.PI / 2;
      topJoinRail.position.set(cx, baseY + 3.7 + 0.88, -30.04);
      g.add(topJoinRail);
    }

    // 5. 1F 東側梯底隔牆（防止鑽到樓梯底下）與 5F 西側頂層鏤空不鏽鋼雙桿護欄（精準銜接扶手！）
    const underWall1F = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 0.14), stairInnerWallMat);
    underWall1F.position.set(cx + 0.82, 1.0, -30.05);
    g.add(underWall1F);
    for (const ry of [14.8 + 0.46, 14.8 + 0.88]) {
      const bar5F = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.65, 6), steelBarMat);
      bar5F.rotation.z = Math.PI / 2;
      bar5F.position.set(cx - 0.82, ry, -30.04);
      g.add(bar5F);
    }
    for (const px of [cx - 1.56, cx - 0.82, cx - 0.09]) {
      const p5F = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.9, 6), steelBarMat);
      p5F.position.set(px, 14.8 + 0.45, -30.04);
      g.add(p5F);
    }

    campusGroup.add(g);
  }

  // 莊敬樓 1F~4F 樓梯間入口門框與左側敞開鐵門（後方直接連通真實 5 層折返樓梯井，無黑板假牆！）
  function addZhuangjingStairwell(floor, fy, side) {
    const cx = side === 'west' ? -9.7 : 18.4;
    const tag = side === 'west' ? '西' : '東';
    const sg = new THREE.Group();

    // 1. 白色方格磁磚門框柱與過樑
    for (const sx of [cx - 1.72, cx + 1.72]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.5, 0.24), whiteTileWallMat);
      jamb.position.set(sx, fy + 1.75, -27.9);
      sg.add(jamb);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.36, 0.24), whiteTileWallMat);
    header.position.set(cx, fy + 3.34, -27.9);
    sg.add(header);

    // 2. 消防栓箱、滅火器與左側敞開式不鏽鋼鐵柵門（面向鐵門左側直接暢通步入樓梯！）
    const hydrant = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.14), fireRedMat);
    hydrant.position.set(cx + 1.32, fy + 1.42, -27.82);
    const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.54, 10), fireRedMat);
    ext.position.set(cx + 1.38, fy + 0.27, -27.76);
    const gateTop = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.07, 0.07), steelBarMat);
    gateTop.position.set(cx, fy + 2.95, -27.76);
    sg.add(hydrant, ext, gateTop);
    for (let gx = cx + 0.05; gx <= cx + 1.52; gx += 0.22) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.95, 6), steelBarMat);
      bar.position.set(gx, fy + 1.48, -27.76);
      sg.add(bar);
    }
    const openLeaf = new THREE.Group();
    openLeaf.position.set(cx - 1.56, fy, -27.76);
    openLeaf.rotation.y = 1.38;
    for (const ly of [0.1, 1.15, 2.32]) {
      const hbar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.05), steelBarMat);
      hbar.position.set(0.72, ly, 0);
      openLeaf.add(hbar);
    }
    for (let bx = 0.08; bx <= 1.4; bx += 0.22) {
      const vbar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.32, 6), steelBarMat);
      vbar.position.set(bx, 1.16, 0);
      openLeaf.add(vbar);
    }
    sg.add(openLeaf);

    // 3. 樓梯間指示牌（標示可直接走進去上下樓！）
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.48, 0.1),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(`🪜 ${tag}${floor}F 樓梯間（可步行上下）`, {
          width: 320, height: 60, bgColor: '#0f172a', textColor: '#f8fafc', borderColor: '#38bdf8', fontSize: 22
        })
      })
    );
    sign.position.set(cx, fy + 3.08, -27.72);
    sg.add(sign);
    campusGroup.add(sg);
  }

  // 輔助：建置「莊敬樓 2F 電梯出來左轉 → 完全藏於建築物內部之連通樓梯（微幅向上往自強樓 2F 5.6m ／ 向下往自強樓 1F 架高平台 2.4m）」！
  function buildElev2FConnectingStairs() {
    const cg = new THREE.Group();
    const extWallMat = new THREE.MeshStandardMaterial({ map: createWhiteTileGridTexture(6, 6), roughness: 0.65 });
    const extWinMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.25, metalness: 0.2 });

    // 1. 2F 電梯左側西延室內連通平台（x ∈ [-31.8, -28.0], z ∈ [-28.0, -24.5], y=3.7m，外牆完整包覆，下方 1F 戶外操場斜坡維持暢通！）
    const land2F = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.24, 3.55), corridorTileFloorMat);
    land2F.position.set(-29.9, 3.58, -26.25);
    land2F.castShadow = true;
    land2F.receiveShadow = true;
    const roof2F = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.24, 3.6), shaftFrameMat);
    roof2F.position.set(-29.9, 7.35, -26.25);
    const wallN2F = new THREE.Mesh(new THREE.BoxGeometry(3.85, 3.7, 0.22), extWallMat);
    wallN2F.position.set(-29.9, 5.55, -27.9);
    const wallW2F = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.7, 3.55), extWallMat);
    wallW2F.position.set(-31.72, 5.55, -26.25);
    const entrySign2F = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.5, 0.1),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('↙ 室內連通樓梯：↗自強 2F ／ ↘自強 1F 平台', {
          width: 420, height: 60, bgColor: '#0369a1', textColor: '#ffffff', borderColor: '#bae6fd', fontSize: 22
        })
      })
    );
    entrySign2F.position.set(-29.9, 6.72, -24.56);
    cg.add(land2F, roof2F, wallN2F, wallW2F, entrySign2F);

    // 2. 東側「微幅向上 10 階實體樓梯」（x ∈ [-30.0, -28.0], z: -24.5 → -19.5, y: 3.7m → 5.6m）：直通架高之「自強樓 2F 走廊 (5.6m)」！
    const upSteps = 10;
    const upRunZ = 5.0; // -24.5 → -19.5
    const upD = upRunZ / upSteps;
    const upH = 1.9 / upSteps;
    for (let i = 0; i < upSteps; i++) {
      const sz = -24.5 + (i + 0.5) * upD;
      const topY = 3.7 + (i + 1) * upH;
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.92, upH + 0.22, upD + 0.04), concreteMat);
      st.position.set(-29.02, topY - (upH + 0.22) / 2, sz);
      st.receiveShadow = true;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.03, 0.06), stairNosingMatZj);
      nose.position.set(-29.02, topY + 0.01, sz - upD * 0.44);
      cg.add(st, nose);
    }
    const upRailLen = Math.hypot(upRunZ, 1.9);
    const upRailTilt = Math.atan2(1.9, upRunZ);
    for (const rx of [-29.88, -28.18]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, upRailLen, 6), steelBarMat);
      rail.rotation.x = Math.PI / 2 - upRailTilt;
      rail.position.set(rx, 4.65 + 0.88, -22.0);
      cg.add(rail);
    }
    // 自強樓 2F 頂端轉接平台（z ∈ [-19.8, -18.2], y=5.6m）
    const topLand2F = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, 1.65), corridorTileFloorMat);
    topLand2F.position.set(-29.0, 5.475, -19.0);
    topLand2F.receiveShadow = true;
    // 東西通道間室內隔牆（由 1F 地面貫穿至頂板，僅覆蓋樓梯段 z ∈ [-24.5, -19.7]，留出南側 z ∈ [-19.7, -17.8] 讓自強 1F 平台 2.4m 自由轉彎穿出！）
    const divWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 8.75, 4.85), stairInnerWallMat);
    divWall.position.set(-30.02, 4.38, -22.08);
    const innerCeil = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.22, 9.6), stairInnerWallMat);
    innerCeil.position.set(-29.9, 8.75, -19.75);
    const signToZQ2F = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.42, 0.08),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('↗ 往上：自強 2F', {
          width: 240, height: 56, bgColor: '#0f766e', textColor: '#fef08a', borderColor: '#99f6e4', fontSize: 25
        })
      })
    );
    signToZQ2F.position.set(-29.0, 6.15, -24.42);
    cg.add(topLand2F, divWall, innerCeil, signToZQ2F);

    // 3. 西側「7 階實體水泥往下樓梯」（x ∈ [-31.75, -30.08], z: -24.5 → -19.8, y: 3.7m → 2.4m）：直達「自強樓 1F 架高走廊平台 (2.4m)」，不下至最底地面！
    const numSt = 7;
    const stLenZ = 4.7; // -24.5 → -19.8
    const stD = stLenZ / numSt;
    const stH = 1.3 / numSt;
    for (let i = 0; i < numSt; i++) {
      const sz = -24.5 + (i + 0.5) * stD;
      const topY = 3.7 - (i + 1) * stH;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.68, stH + 0.22, stD + 0.04), concreteMat);
      step.position.set(-30.92, topY - (stH + 0.22) / 2, sz);
      step.receiveShadow = true;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.03, 0.06), stairNosingMatZj);
      nose.position.set(-30.92, topY + 0.01, sz + stD * 0.44);
      cg.add(step, nose);
    }
    const cRailLen = Math.hypot(stLenZ, 1.3);
    const cRailTilt = Math.atan2(1.3, stLenZ);
    for (const rx of [-31.68, -30.14]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, cRailLen, 6), steelBarMat);
      rail.rotation.x = Math.PI / 2 + cRailTilt;
      rail.position.set(rx, 3.05 + 0.88, -22.15);
      cg.add(rail);
    }
    // 自強樓 1F 架高平台層（y = 2.4m, z ∈ [-19.8, -17.8], x ∈ [-31.7, -28.0]）：往東經 1F 室內門洞直出「自強樓 1F 架高連續走廊」！
    const land1FPlatform = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 2.2), corridorTileFloorMat);
    land1FPlatform.position.set(-29.9, 2.29, -18.8);
    land1FPlatform.receiveShadow = true;
    const signToZQ1F = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.42, 0.08),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('↘ 往下：自強 1F', {
          width: 240, height: 56, bgColor: '#1e293b', textColor: '#38bdf8', borderColor: '#bae6fd', fontSize: 25
        })
      })
    );
    signToZQ1F.position.set(-30.92, 6.15, -24.42);
    cg.add(land1FPlatform, signToZQ1F);

    // 3b. 下層東側「12 階實體水泥往上樓梯」（x ∈ [-30.0, -28.4], z: -24.5 → -19.8, y: 0.0m → 2.4m）：
    //     由莊敬樓 1F 電梯左側門口直接走上「自強樓 1F 架高平台 (2.4m)」，位於上層 2F 樓梯正下方（淨高 3.0~3.4m），完全藏於建築內！
    const lowUpSteps = 12;
    const lowUpRun = 4.7; // -24.5 → -19.8
    const lowUpD = lowUpRun / lowUpSteps;
    const lowUpH = 2.4 / lowUpSteps;
    for (let i = 0; i < lowUpSteps; i++) {
      const sz = -24.5 + (i + 0.5) * lowUpD;
      const topY = (i + 1) * lowUpH;
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.56, lowUpH + 0.22, lowUpD + 0.04), concreteMat);
      st.position.set(-29.22, topY - (lowUpH + 0.22) / 2, sz);
      st.receiveShadow = true;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.03, 0.06), stairNosingMatZj);
      nose.position.set(-29.22, topY + 0.01, sz - lowUpD * 0.44);
      cg.add(st, nose);
    }
    const lowRailLen = Math.hypot(lowUpRun, 2.4);
    const lowRailTilt = Math.atan2(2.4, lowUpRun);
    for (const rx of [-29.92, -28.52]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, lowRailLen, 6), steelBarMat);
      rail.rotation.x = Math.PI / 2 - lowRailTilt;
      rail.position.set(rx, 1.2 + 0.85, -22.15);
      cg.add(rail);
    }
    // 莊敬 1F 電梯左側室內樓梯門框與指示牌（面朝北 z=-24.52，就在 1F 電梯旁左轉即見！）
    const entry1FWallW = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.6, 0.22), extWallMat);
    entry1FWallW.position.set(-30.92, 1.8, -24.52);
    const entry1FHeader = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 0.22), extWallMat);
    entry1FHeader.position.set(-29.15, 3.08, -24.52);
    const entry1FSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.44, 0.08),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('🪜 上樓：自強 1F 平台', {
          width: 260, height: 56, bgColor: '#0f766e', textColor: '#fef08a', borderColor: '#99f6e4', fontSize: 23
        })
      })
    );
    entry1FSign.rotation.y = Math.PI;
    entry1FSign.position.set(-29.2, 2.86, -24.65);
    const stairLight1F = new THREE.PointLight(0xfffbeb, 0.9, 10);
    stairLight1F.position.set(-29.2, 2.6, -22.2);
    cg.add(entry1FWallW, entry1FHeader, entry1FSign, stairLight1F);

    // 4. 外牆完整包覆（最下層 y: 0 → 2.4m 全面白磁磚封實完全無外露樓梯！僅於 1F 架高平台 y=2.4m 與 2F 平台 y=5.6m 設室內門洞！）
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 8.8, 9.6), stairInnerWallMat);
    westWall.position.set(-31.78, 4.4, -19.75);
    const southWallInner = new THREE.Mesh(new THREE.BoxGeometry(3.8, 8.8, 0.22), stairInnerWallMat);
    southWallInner.position.set(-29.9, 4.4, -17.75);
    // 東側外牆（面中庭 x=-28.02）：
    //   - 最下層架空區（y: 0 → 2.4m, z ∈ [-24.5, -15.0]）：整面完整封實，外面完全看不到任何樓梯！
    const eastWallBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 9.6), extWallMat);
    eastWallBase.position.set(-28.02, 1.2, -19.75);
    //   - 1F 平台層（y: 2.4 → 5.6m）：留出寬敞門洞 z ∈ [-19.9, -17.8] 銜接自強 1F 架高走廊，人物進出絕不穿牆！
    const eastWall1FN = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 4.6), extWallMat);
    eastWall1FN.position.set(-28.02, 4.0, -22.2);
    const eastWall1FS = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 2.8), extWallMat);
    eastWall1FS.position.set(-28.02, 4.0, -16.4);
    const eastDoor1FTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 2.1), extWallMat);
    eastDoor1FTop.position.set(-28.02, 5.18, -18.85);
    //   - 2F 平台層（y: 5.6 → 8.8m）：留出寬敞門洞 z ∈ [-19.9, -18.0] 銜接自強 2F 走廊，絕不穿牆！
    const eastWall2FN = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 4.6), extWallMat);
    eastWall2FN.position.set(-28.02, 7.2, -22.2);
    const eastWall2FS = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 3.0), extWallMat);
    eastWall2FS.position.set(-28.02, 7.2, -16.5);
    const eastDoor2FTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 1.9), extWallMat);
    eastDoor2FTop.position.set(-28.02, 8.38, -18.95);
    //   - 外牆裝飾玻璃窗（與自強樓立面一體成形）
    for (const [wz, wy] of [[-22.2, 4.1], [-16.4, 4.1], [-22.2, 7.2], [-16.6, 7.2]]) {
      const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.35, 1.7), extWinMat);
      wPane.position.set(-28.02, wy, wz);
      cg.add(wPane);
    }
    const stairLight1 = new THREE.PointLight(0xfffbeb, 1.0, 14);
    stairLight1.position.set(-30.5, 4.5, -19.5);
    const stairLight2 = new THREE.PointLight(0xfffbeb, 1.0, 14);
    stairLight2.position.set(-29.0, 7.2, -21.5);
    const sign1FPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.45, 2.0),
      new THREE.MeshStandardMaterial({
        map: createSignTexture('🪜 室內樓梯（上莊敬 2F 電梯）', {
          width: 300, height: 54, bgColor: '#0369a1', textColor: '#ffffff', borderColor: '#bae6fd', fontSize: 22
        })
      })
    );
    sign1FPlatform.position.set(-27.86, 5.15, -18.75);
    cg.add(
      westWall, southWallInner, eastWallBase,
      eastWall1FN, eastWall1FS, eastDoor1FTop,
      eastWall2FN, eastWall2FS, eastDoor2FTop,
      stairLight1, stairLight2, sign1FPlatform
    );

    campusGroup.add(cg);
  }

  // 建置莊敬樓西／東兩座全高 5 層真實可步行樓梯井 ＋ 莊敬 2F 電梯左轉連通自強樓 1F／2F 樓梯！
  buildWalkableStairwellShaft(-9.7, '西');
  buildWalkableStairwellShaft(18.4, '東');
  buildElev2FConnectingStairs();

  // 1F 電梯正對面為 1F 男女廁所，並設靠外相連洗手槽與東西兩座 1F 樓梯間入口（1F 右轉東端無廁所！）
  addConnectedWashbasins(-22.5, -5.5, 0);
  addConnectedWashbasins(16.5, 38.5, 0);
  addZhuangjingStairwell(1, 0, 'west');
  addZhuangjingStairwell(1, 0, 'east');

  for (let f = 2; f <= 5; f++) {
    const fy = ELEVATOR_CONFIG.floorHeights[f];
    // 走廊樓板（灰褐方格磨石地磚，從電梯口 x=-28 延伸至東側盡頭 x=+42）
    const slab = new THREE.Mesh(new THREE.BoxGeometry(corridorLen, 0.24, 3.5), corridorTileFloorMat);
    slab.position.set(corridorCenterX, fy - 0.12, corridorZ);
    slab.receiveShadow = true;
    slab.castShadow = true;
    campusGroup.add(slab);

    // 南側白色方格磁磚安全矮牆護欄（從電梯東側 x=-24.5 延伸至 +42，留出電梯門開口）
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(parapetLen, 0.96, 0.24), whiteTileLongMat);
    parapet.position.set(parapetCenterX, fy + 0.48, -24.6);
    parapet.castShadow = true;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(parapetLen, 0.08, 0.28), railingWallMat);
    topRail.position.set(parapetCenterX, fy + 1.0, -24.6);
    campusGroup.add(parapet, topRail);

    // 2F~5F 全樓層靠外側皆為整排相連洗手台（含水龍頭）！
    addConnectedWashbasins(-23.8, 39.5, fy);

    // 電梯正對面空間（1F~4F 為男女廁所，5F 為網路控制室！）
    addOppositeElevatorRoom(f, fy);

    // 5F 依兩段實拍影片完整建置全走廊隔間與東端洗手間；2F~4F 設東西樓梯間入口與端牆（2F 西端留空接連通樓梯！）
    if (f === 5) {
      build5FRealFullCorridor(fy);
    } else {
      addZhuangjingStairwell(f, fy, 'west');
      addZhuangjingStairwell(f, fy, 'east');
      addUpperCorridorEndWalls(fy, f >= 3);
      for (const [lx, text] of floorRoomLabels[f]) {
        const plaque = new THREE.Mesh(
          new THREE.BoxGeometry(7.2, 0.78, 0.12),
          new THREE.MeshStandardMaterial({
            map: createSignTexture(text, {
              width: 440, height: 64,
              bgColor: '#334155',
              textColor: '#f8fafc',
              borderColor: '#38bdf8',
              fontSize: 28
            })
          })
        );
        plaque.position.set(lx, fy + 2.55, -27.92);
        campusGroup.add(plaque);
      }
    }
  }
  flushWashbasinFaucets();

  // 5F 頂遮雨棚與貫穿 1F~5F 的白色方格磁磚走廊結構柱（附每層淺藍水平腰帶飾條！）
  const topCanopy = new THREE.Mesh(new THREE.BoxGeometry(corridorLen, 0.28, 3.6), shaftFrameMat);
  topCanopy.position.set(corridorCenterX, 18.5, corridorZ);
  topCanopy.castShadow = true;
  campusGroup.add(topCanopy);
  for (let px = -20; px <= 41; px += 12) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.48, 18.5, 0.48), whiteTileColMat);
    col.position.set(px, 9.25, -24.65);
    col.castShadow = true;
    campusGroup.add(col);
    addPropBox(px, -24.65, 0.52, 0.52);
    // 每層外柱淺藍水平凸出腰帶飾條（實拍影片 00:04–00:22 最醒目走廊柱特徵！）
    for (let f = 2; f <= 5; f++) {
      const fy = ELEVATOR_CONFIG.floorHeights[f];
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.58), colBlueBandMat);
      band.position.set(px, fy + 1.05, -24.65);
      campusGroup.add(band);
    }
  }

  // =========================================================================
  // 4.7 自強樓 2F 走廊 ＋「自強樓 2F ↔ 敬業樓 2F」空橋管道 ＋「自強樓 2F ↗ 海洋圖書館 3F」斜向連通樓梯管道！
  // =========================================================================
  const skyGroup = new THREE.Group();
  const skyWallMat = new THREE.MeshStandardMaterial({ color: '#ecefe9', roughness: 0.8 });
  const skyTrimMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.55 });
  const skyGlassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide
  });

  // A. 自強樓 2F 東側走廊（因自強樓架高 +2.4m，故高程為 y=5.6m，由電梯左側室內向上 10 階樓梯抵達！）
  const zq2FY = 5.6;
  const zqBalTileMat = new THREE.MeshStandardMaterial({ map: createWhiteTileGridTexture(20, 2), roughness: 0.65 });
  const zqBalSlab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 45.2), corridorFloorMat);
  zqBalSlab.position.set(-27.2, zq2FY - 0.12, 1.7);
  zqBalSlab.castShadow = true;
  zqBalSlab.receiveShadow = true;
  const zqBalRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 45.4), skyWallMat);
  zqBalRoof.position.set(-27.2, zq2FY + 3.18, 1.7);
  const zqBalParapet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 45.0), zqBalTileMat);
  zqBalParapet.position.set(-25.72, zq2FY + 0.48, 1.7);
  zqBalParapet.castShadow = true;
  const zqBalRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 45.0), handrailMat);
  zqBalRail.position.set(-25.72, zq2FY + 1.04, 1.7);
  skyGroup.add(zqBalSlab, zqBalRoof, zqBalParapet, zqBalRail);
  for (let pz = -18; pz <= 22; pz += 10) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.34, 9.6, 0.34), zqBalTileMat);
    col.position.set(-25.72, 7.2, pz);
    col.castShadow = true;
    skyGroup.add(col);
  }

  // 自強樓 3F 樓頂完整加蓋（依實拍照片：3F 走廊頂棚板＋第四道全線白色方格磁磚屋頂女兒牆＋古銅金「自・強・樓」字樣＋整排鋼架斜向太陽能棚！）
  const zq3FRoofSlab = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.28, 45.4), skyWallMat);
  zq3FRoofSlab.position.set(-27.22, 12.0, 1.7);
  zq3FRoofSlab.castShadow = true;
  zq3FRoofSlab.receiveShadow = true;
  const zqRoofFascia = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.18, 45.4), zqBalTileMat);
  zqRoofFascia.position.set(-25.72, 12.48, 1.7);
  zqRoofFascia.castShadow = true;
  const zqRoofCoping = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.14, 45.55),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.6 })
  );
  zqRoofCoping.position.set(-25.72, 13.12, 1.7);
  // 3F 樓頂南北兩端女兒牆收邊（封齊屋頂不留空隙）
  for (const ez of [-20.86, 24.26]) {
    const capWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.18, 0.26), zqBalTileMat);
    capWall.position.set(-27.22, 12.48, ez);
    skyGroup.add(capWall);
  }
  // 實拍屋頂白磁磚女兒牆上之「自・強・樓」立體古銅色字牌（面向中庭由右至左：自→強→樓！）
  for (const [ch, cz] of [['自', -11.2], ['強', -1.2], ['樓', 8.8]]) {
    const charSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.92, 0.92),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(ch, {
          width: 128, height: 128,
          bgColor: '#e9edf2',
          textColor: '#5c4b32',
          borderColor: '#cbd5e1',
          fontSize: 82
        }),
        roughness: 0.55
      })
    );
    charSign.position.set(-25.55, 12.48, cz);
    skyGroup.add(charSign);
  }
  // 3F 屋頂整排高架鋼構太陽能光電棚（沿自強樓全長 z ∈ [-21.5, +21.5]，還原實拍天際線！）
  const zqSolarPostMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.4 });
  for (let sz = -19.5; sz <= 19.5; sz += 6.5) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 5.4), solarMat);
    panel.position.set(-33.0, 13.55, sz);
    panel.rotation.z = -0.11; // 面向東側陽光微微傾斜
    panel.castShadow = true;
    skyGroup.add(panel);
    for (const px of [-36.8, -33.0, -29.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 6), zqSolarPostMat);
      post.position.set(px, 12.72, sz);
      skyGroup.add(post);
    }
  }
  skyGroup.add(zq3FRoofSlab, zqRoofFascia, zqRoofCoping);

  // B. 自強樓南側 2F 連通管道樞紐平台（y=5.6m）＋「自強 2F (5.6m) ↘ 敬業 2F (3.7m)」10 階空橋連通階梯！
  const hubFloorN = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 2.4), corridorFloorMat);
  hubFloorN.position.set(-30.7, zq2FY - 0.14, 23.2);
  hubFloorN.castShadow = true;
  hubFloorN.receiveShadow = true;
  const hubFloorW = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 2.9), corridorFloorMat);
  hubFloorW.position.set(-32.9, zq2FY - 0.14, 25.8);
  hubFloorW.receiveShadow = true;
  // 空橋內 10 階實體樓梯（x: -30.6 → -26.6, z ∈ [24.4, 26.9], y: 5.6m → 3.7m，銜接敬業樓 2F 走廊！）
  const brSteps = 10;
  const brStepW = 4.0 / brSteps;
  const brStepH = 1.9 / brSteps;
  for (let i = 0; i < brSteps; i++) {
    const sx = -30.6 + (i + 0.5) * brStepW;
    const topY = 5.6 - (i + 1) * brStepH;
    const st = new THREE.Mesh(new THREE.BoxGeometry(brStepW + 0.04, brStepH + 0.22, 2.55), concreteMat);
    st.position.set(sx, topY - (brStepH + 0.22) / 2, 25.65);
    st.receiveShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 2.5), stairNosingMatZj);
    nose.position.set(sx + brStepW * 0.44, topY + 0.01, 25.65);
    skyGroup.add(st, nose);
  }
  const hubMidGuard = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.14), skyWallMat);
  hubMidGuard.position.set(-28.4, zq2FY + 0.52, 24.38);
  // 封實自強樓南端 1F 平台西側與空橋樓梯下方（消除南側樓梯口往西看之鏤空感！西側 pad1F 仍可由南側自由進出！）
  const zqSouthSealWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.6, 2.65), zqBalTileMat);
  zqSouthSealWall.position.set(-28.82, 2.8, 23.22);
  zqSouthSealWall.castShadow = true;
  zqSouthSealWall.receiveShadow = true;
  const zqSouthBridgeSealN = new THREE.Mesh(new THREE.BoxGeometry(2.65, 3.35, 0.26), skyWallMat);
  zqSouthBridgeSealN.position.set(-27.62, 3.98, 24.38);
  zqSouthBridgeSealN.receiveShadow = true;
  const zqSouthBridgeSoffit = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.24, 2.7), skyWallMat);
  zqSouthBridgeSoffit.position.set(-28.6, 4.45, 25.65);
  zqSouthBridgeSoffit.rotation.z = -Math.atan2(1.9, 4.0);
  skyGroup.add(zqSouthSealWall, zqSouthBridgeSealN, zqSouthBridgeSoffit);
  const hubRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.3, 5.4), skyWallMat);
  hubRoof.position.set(-30.7, 9.0, 24.6);
  hubRoof.castShadow = true;
  const hubTrimN = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.24, 0.16), skyTrimMat);
  hubTrimN.position.set(-30.7, 9.1, 21.9);
  const hubTrimS = hubTrimN.clone();
  hubTrimS.position.z = 27.3;
  const hubWallS = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.65, 0.22), skyWallMat);
  hubWallS.position.set(-29.0, 5.05, 27.15);
  const hubWallSTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 0.22), skyWallMat);
  hubWallSTop.position.set(-29.0, 8.48, 27.15);
  const hubGlassS = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.65, 0.08), skyGlassMat);
  hubGlassS.position.set(-29.0, 7.2, 27.15);
  const hubWallW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.8, 5.2), skyWallMat);
  hubWallW.position.set(-35.15, 7.2, 24.6);
  // 敬業樓 2F 連通空橋敞開門框與招牌（x=-26.45, z=25.5, y=3.7，已暢通可直接步入敬業樓 2F 走廊！）
  const jy2FrameL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 0.28), skyWallMat);
  jy2FrameL.position.set(-26.42, 5.4, 24.42);
  const jy2FrameR = jy2FrameL.clone();
  jy2FrameR.position.z = 26.68;
  const jy2FrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 2.54), skyWallMat);
  jy2FrameTop.position.set(-26.42, 6.72, 25.55);
  const jy2Door = new THREE.Group();
  jy2Door.add(jy2FrameL, jy2FrameR, jy2FrameTop);
  const jy2Sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.62, 3.6),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('↘ 敬業樓 2F（音樂・輔導室）', {
        width: 360, height: 64, bgColor: '#1e3a8a', textColor: '#ffffff', borderColor: '#93c5fd', fontSize: 27
      })
    })
  );
  jy2Sign.position.set(-26.52, 6.85, 25.5);
  // 外部面向警衛室與大樹側之連通管道看板（讓地面玩家一眼看懂！）
  const bridgeExtSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.68, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('自強樓 2F ↔ 敬業樓 2F 連通管道', {
        width: 420, height: 64, bgColor: '#0f172a', textColor: '#fef08a', borderColor: '#38bdf8', fontSize: 26
      })
    })
  );
  bridgeExtSign.position.set(-29.1, 8.35, 27.32);
  // 地面支撐柱（一樓維持寬敞通行不阻擋，柱身附實體碰撞）
  for (const [cx, cz] of [[-35.0, 22.3], [-35.0, 27.0], [-26.7, 27.0]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.1, 0.42), concreteMat);
    p.position.set(cx, 2.55, cz);
    p.castShadow = true;
    skyGroup.add(p);
    addPropBox(cx, cz, 0.46, 0.46);
  }
  skyGroup.add(hubFloorN, hubFloorW, hubMidGuard, hubRoof, hubTrimN, hubTrimS, hubWallS, hubWallSTop, hubGlassS, hubWallW, jy2Door, jy2Sign, bridgeExtSign);

  // C. 自強樓南側 1F ↔ 2F 樓梯口（地面玩家按 E 可直接上 2F 連通管道，2F 亦可按 E 返回 1F！）
  const stair1FDoor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.45, 0.2), darkEntryMat);
  stair1FDoor.position.set(SKYBRIDGE_STAIR_ACCESS.pad1F.x, 1.22, 22.12);
  const stair1FSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.66, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('🪜 樓梯口：往自強 2F・敬業 2F・圖書館 3F', {
        width: 440, height: 68, bgColor: '#0369a1', textColor: '#ffffff', borderColor: '#bae6fd', fontSize: 23
      })
    })
  );
  stair1FSign.position.set(SKYBRIDGE_STAIR_ACCESS.pad1F.x, 2.85, 22.18);
  const stairPad1F = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.96, 24), elevRingMat);
  stairPad1F.rotation.x = -Math.PI / 2;
  stairPad1F.position.set(SKYBRIDGE_STAIR_ACCESS.pad1F.x, 0.08, SKYBRIDGE_STAIR_ACCESS.pad1F.z);
  const stairPad2F = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.96, 24), elevRingMat);
  stairPad2F.rotation.x = -Math.PI / 2;
  stairPad2F.position.set(SKYBRIDGE_STAIR_ACCESS.pad2F.x, zq2FY + 0.06, SKYBRIDGE_STAIR_ACCESS.pad2F.z);
  const stair2FSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.58, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('🪜 往 1F 地面樓梯口（按 E）', {
        width: 340, height: 60, bgColor: '#0f766e', textColor: '#fef08a', borderColor: '#99f6e4', fontSize: 25
      })
    })
  );
  stair2FSign.position.set(SKYBRIDGE_STAIR_ACCESS.pad2F.x, zq2FY + 2.5, 22.18);
  skyGroup.add(stair1FDoor, stair1FSign, stairPad1F, stairPad2F, stair2FSign);

  // D.「自強樓 2F (5.6m) ↗ 海洋圖書館 3F (6.9m)」斜向封閉樓梯管道（x ∈ [-35.2, -31.8], z: 24.8 → 30.8, 8 階平緩爬升！）
  const libTubeX = -33.5;
  const libRun = 6.0;
  const libRise = 1.3;
  const libLen = Math.hypot(libRun, libRise);
  const libAng = Math.atan2(libRise, libRun);

  const tubeBottom = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, libLen + 0.2), concreteMat);
  tubeBottom.position.set(libTubeX, 6.11, 27.8);
  tubeBottom.rotation.x = -libAng;
  tubeBottom.castShadow = true;
  tubeBottom.receiveShadow = true;
  const tubeRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, libLen + 0.35), skyWallMat);
  tubeRoof.position.set(libTubeX, 9.38, 27.8);
  tubeRoof.rotation.x = -libAng;
  tubeRoof.castShadow = true;
  skyGroup.add(tubeBottom, tubeRoof);

  for (const sx of [-35.12, -31.88]) {
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.15, libLen + 0.2), skyWallMat);
    lowWall.position.set(sx, 6.77, 27.8);
    lowWall.rotation.x = -libAng;
    lowWall.castShadow = true;
    const highWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.65, libLen + 0.2), skyWallMat);
    highWall.position.set(sx, 8.95, 27.8);
    highWall.rotation.x = -libAng;
    const glassStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, libLen), skyGlassMat);
    glassStrip.position.set(sx, 7.92, 27.8);
    glassStrip.rotation.x = -libAng;
    const railX = sx < libTubeX ? sx + 0.18 : sx - 0.18;
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, libLen, 8), tunnelRailMat);
    rail.rotation.x = Math.PI / 2 - libAng;
    rail.position.set(railX, 7.13, 27.8);
    skyGroup.add(lowWall, highWall, glassStrip, rail);
  }

  // 8 階斜向混凝土階梯＋止滑條（從架高自強 2F y=5.6 平滑爬升至圖書館 3F y=6.9！）
  const libSteps = 8;
  const libStepD = libRun / libSteps;
  const libStepH = libRise / libSteps;
  for (let s = 0; s < libSteps; s++) {
    const sz = 24.8 + (s + 0.5) * libStepD;
    const topY = 5.6 + (s + 1) * libStepH;
    const st = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.28, libStepD + 0.06), tunnelFloorMat);
    st.position.set(libTubeX, topY - 0.14, sz);
    st.receiveShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.025, 0.06), tunnelNosingMat);
    nose.position.set(libTubeX, topY + 0.01, sz - libStepD * 0.44);
    skyGroup.add(st, nose);
  }

  // 圖書館 3F 入口平台（z ∈ [30.8, 32.3], y=6.9）＋ 圖書館 3F 雙開玻璃大門與招牌！
  const lib3Floor = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.3, 1.7), corridorFloorMat);
  lib3Floor.position.set(libTubeX, 6.75, 31.55);
  lib3Floor.receiveShadow = true;
  const lib3Roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 1.8), skyWallMat);
  lib3Roof.position.set(libTubeX, 9.95, 31.55);
  const lib3WallW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 1.7), skyWallMat);
  lib3WallW.position.set(-35.12, 8.35, 31.55);
  const lib3WallE = lib3WallW.clone();
  lib3WallE.position.x = -31.88;
  const lib3Door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.4, 0.2), darkEntryMat);
  lib3Door.position.set(libTubeX, 8.1, 32.02);
  const lib3Sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 0.62, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('📚 海洋圖書館 3F 入口', {
        width: 340, height: 64, bgColor: '#7c2d12', textColor: '#fef3c7', borderColor: '#fde68a', fontSize: 28
      })
    })
  );
  lib3Sign.position.set(libTubeX, 9.55, 31.95);
  // 2F 往圖書館 3F 入口指示牌與外部斜向管道招牌
  const lib2EntrySign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.56, 0.12),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('↗ 上樓往 海洋圖書館 3F', {
        width: 340, height: 58, bgColor: '#0f766e', textColor: '#fef08a', borderColor: '#99f6e4', fontSize: 26
      })
    })
  );
  lib2EntrySign.position.set(libTubeX, 7.95, 24.85);
  const libTubeExtSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.62, 4.4),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('自強 2F ↗ 海洋圖書館 3F', {
        width: 380, height: 60, bgColor: '#1e3a8a', textColor: '#fef08a', borderColor: '#93c5fd', fontSize: 27
      })
    })
  );
  libTubeExtSign.position.set(-31.72, 8.85, 27.8);
  libTubeExtSign.rotation.x = -libAng;
  skyGroup.add(lib3Floor, lib3Roof, lib3WallW, lib3WallE, lib3Door, lib3Sign, lib2EntrySign, libTubeExtSign);

  campusGroup.add(skyGroup);

  // 電梯控制器供 main.js 呼叫（1F~5F 全部統一為北側開門直面莊敬樓與 5F 網路控制室！）
  const elevatorRig = {
    setCabinY(y) {
      elevatorCabin.position.y = y;
    },
    setDoorOpen(floor, openAmt) {
      const clamped = Math.max(0, Math.min(1, openAmt));
      if (floorDoors[floor]) {
        floorDoors[floor].left.position.x = -0.54 - clamped * 0.88;
        floorDoors[floor].right.position.x = 0.54 + clamped * 0.88;
      }
    }
  };

  // 敬業樓（南棟 4F：依實拍照片採用米白圓角拱框肋柱＋灰綠洗石子立面！）
  // 1F 配置：西側連通走廊（x ∈ [-23.5, -17.5]）、中央連通穿堂＋右側往上樓梯＋左側廁所（x ∈ [0.5, 9.5]）、最左側（東端）上樓樓梯（x ∈ [29.5, 34.0]）！
  // 2F 配置：全棟串聯「敬業樓 2F 南側陽台走廊」，與西側「自強樓 2F ↔ 敬業樓 2F 連通空橋」及兩座實體樓梯無縫互通！
  const jingyeSideMat = new THREE.MeshStandardMaterial({ color: '#e4e1d6', roughness: 0.82 });
  const jingyeBeigeMat = new THREE.MeshStandardMaterial({ color: '#e6e3d8', roughness: 0.8 });
  const jingyePebbleMat = new THREE.MeshStandardMaterial({ color: '#5f685a', roughness: 0.88 });
  const jingyeBrickMat = new THREE.MeshStandardMaterial({ color: '#a8927d', roughness: 0.82 });
  const jingyeTerrazzoMat = new THREE.MeshStandardMaterial({ color: '#7c8285', roughness: 0.72 });
  const jingyeRedPaveMat = new THREE.MeshStandardMaterial({ color: '#9c4a46', roughness: 0.85 });

  function makeJingyeFacadeMat(cols, floors) {
    const tex = createJingyeFacadeTextures(cols, floors);
    const mat = new THREE.MeshStandardMaterial({
      map: tex.dayTex,
      emissive: new THREE.Color('#ffbe55'),
      emissiveMap: tex.nightTex,
      emissiveIntensity: 0,
      roughness: 0.78
    });
    nightMaterials.push(mat);
    return mat;
  }

  function addJingyeBlock(x, yBot, w, h, d, zCenter, cols, floors) {
    const fMat = makeJingyeFacadeMat(cols, floors);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      [jingyeSideMat, jingyeSideMat, roofMat, roofMat, fMat, fMat]
    );
    mesh.position.set(x, yBot + h / 2, zCenter);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    campusGroup.add(mesh);
    return mesh;
  }

  // 1F 三段實牆主體（留出西側連通走廊 [-23.5,-17.5]、中央連通與折返樓梯／廁所 [0.0,9.5]、最左側東端樓梯 [29.5,34.0]！）
  addJingyeBlock(-25.0, 0, 3.0, 3.7, 10.0, 29.0, 1, 1);
  addJingyeBlock(-8.75, 0, 17.5, 3.7, 10.0, 29.0, 4, 1);
  addJingyeBlock(19.5, 0, 20.0, 3.7, 10.0, 29.0, 4, 1);

  // 2F 南側教室主體（z ∈ [26.5, 34.0] 靠警衛室側；北側 z ∈ [24.0, 26.5] 靠籃球場側為全線開放 2F 陽台走廊！）
  // 留出中央折返樓梯井 x∈[0.0,2.6] 與東端折返樓梯井 x∈[29.5,34.0] 之挑高淨空，南側仍保留完整拱框外牆！
  addJingyeBlock(-13.25, 3.7, 26.5, 3.7, 7.5, 30.25, 5, 1);
  addJingyeBlock(16.05, 3.7, 26.9, 3.7, 7.5, 30.25, 5, 1);
  addJingyeBlock(1.3, 3.7, 2.6, 3.7, 0.24, 33.88, 1, 1);
  addJingyeBlock(31.75, 3.7, 4.5, 3.7, 0.24, 33.88, 1, 1);
  const jy2EastStairWallE = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.7, 7.5), jingyeSideMat);
  jy2EastStairWallE.position.set(33.88, 5.55, 30.25);
  campusGroup.add(jy2EastStairWallE);

  // 3F~4F 南側教室主體（z ∈ [26.5, 34.0], y: 7.4→15.0m）＋ 北側（靠籃球場側 z ∈ [24.0, 26.5]）3F／4F 開放走廊樓板、護欄與圓角拱柱！
  addJingyeBlock(3.75, 7.4, 60.5, 7.6, 7.5, 30.25, 12, 2);

  // 敬業樓 2F~4F 北側（靠籃球場側 z ∈ [24.0, 26.5]）連續陽台走廊（2F 直接與自強樓 2F 空橋同一直線無縫對接！）
  const jy2G = new THREE.Group();
  for (const fy of [3.7, 7.4, 11.1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(60.5, 0.24, 2.55), corridorTileFloorMat);
    slab.position.set(3.75, fy - 0.105, 25.25);
    slab.receiveShadow = true;
    // 靠籃球場側灰綠洗石子護欄＋不鏽鋼扶手＋過樑
    const nPara = new THREE.Mesh(new THREE.BoxGeometry(60.5, 1.02, 0.22), jingyePebbleMat);
    nPara.position.set(3.75, fy + 0.51, 24.1);
    const nRail = new THREE.Mesh(new THREE.BoxGeometry(60.5, 0.08, 0.1), steelBarMat);
    nRail.position.set(3.75, fy + 1.1, 24.1);
    const nBeam = new THREE.Mesh(new THREE.BoxGeometry(60.5, 0.42, 0.28), jingyeBeigeMat);
    nBeam.position.set(3.75, fy + 3.52, 24.1);
    const ePara = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.02, 2.5), jingyePebbleMat);
    ePara.position.set(33.9, fy + 0.51, 25.25);
    jy2G.add(slab, nPara, nRail, nBeam, ePara);
  }
  // 屋頂走廊頂棚板（封齊至 z=24.0 供「樓 業 敬」招牌與太陽能棚銜接）
  const jyNorthRoofSlab = new THREE.Mesh(new THREE.BoxGeometry(60.5, 0.3, 2.6), roofMat);
  jyNorthRoofSlab.position.set(3.75, 14.85, 25.25);
  jy2G.add(jyNorthRoofSlab);

  for (let px = -26.4; px <= 34.0; px += 5.03) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.38, 11.3, 0.3), jingyeBeigeMat);
    rib.position.set(px, 9.35, 24.1);
    jy2G.add(rib);
  }
  for (const [lx, txt] of [[-14, '2F 音樂教室・輔導室'], [12, '2F 普通教室・學務空間'], [27, '2F 東側教室・樓梯間']]) {
    const sign2F = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.58, 0.1),
      new THREE.MeshStandardMaterial({
        map: createSignTexture(txt, {
          width: 380, height: 56, bgColor: '#334155', textColor: '#f8fafc', borderColor: '#38bdf8', fontSize: 25
        })
      })
    );
    sign2F.rotation.y = Math.PI; // 朝北面向 2F 靠籃球場走廊！
    sign2F.position.set(lx, 6.25, 26.46);
    jy2G.add(sign2F);
  }
  campusGroup.add(jy2G);

  // === 敬業樓 1F 中央連通空間（x ∈ [0.5, 9.5], z ∈ [24.0, 34.0]，依實拍照片 1！）===
  // 面向敬業樓（朝南 +Z）：左邊（東 x∈[6.0,9.5]）為 1F 雙圓窗洗手間＋洗手台；中間（x∈[2.6,5.8]）為南北貫穿連通走道；右邊（西 x∈[0.6,2.5]）為 16 階往上實體樓梯！
  const jyCenterG = new THREE.Group();
  // 1. 米白圓角拱框外緣（南北兩側過樑與兩端立柱，忠實呈現照片 1 圓角大拱門！）
  for (const az of [24.12, 33.88]) {
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.42, 0.34), jingyeBeigeMat);
    topBeam.position.set(4.75, 3.52, az);
    const colL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.7, 0.34), jingyeBeigeMat);
    colL.position.set(0.06, 1.85, az);
    const colR = colL.clone(); colR.position.x = 9.38;
    // 拱角圓潤斜撐
    const spandrelL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.32), jingyeBeigeMat);
    spandrelL.position.set(0.42, 3.22, az); spandrelL.rotation.z = 0.48;
    const spandrelR = spandrelL.clone(); spandrelR.position.x = 9.05; spandrelR.rotation.z = -0.48;
    jyCenterG.add(topBeam, colL, colR, spandrelL, spandrelR);
  }
  // 穿堂與廁所天花板（僅覆蓋 x∈[2.6, 9.5]，留出右側樓梯 x∈[0.6, 2.5] 挑高淨空不撞頭！）與照明
  const cCeil = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.16, 9.8), jingyeBeigeMat);
  cCeil.position.set(6.02, 3.62, 29.0);
  const cLight = new THREE.PointLight(0xfffbeb, 0.95, 14);
  cLight.position.set(4.5, 3.2, 28.0);
  jyCenterG.add(cCeil, cLight);

  // 2. 中間連通穿堂（x ∈ [2.6, 5.8], z ∈ [23.8, 34.2]：水泥斜坡質感地面＋雙向指示牌，可直通南北兩側！）
  const cPassFloor = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.08, 10.4), concreteMat);
  cPassFloor.position.set(4.22, 0.03, 29.0);
  cPassFloor.receiveShadow = true;
  const cPassSignN = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.44, 0.08),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('↓ 中央連通（往機車棚・治平路）', {
        width: 340, height: 54, bgColor: '#0f766e', textColor: '#ffffff', borderColor: '#99f6e4', fontSize: 22
      })
    })
  );
  cPassSignN.rotation.y = Math.PI;
  cPassSignN.position.set(4.2, 3.12, 24.08);
  const cPassSignS = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.44, 0.08),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('↑ 中央連通（往籃球場・中庭）', {
        width: 340, height: 54, bgColor: '#0f766e', textColor: '#ffffff', borderColor: '#99f6e4', fontSize: 22
      })
    })
  );
  cPassSignS.position.set(4.2, 3.12, 33.92);
  jyCenterG.add(cPassFloor, cPassSignN, cPassSignS);

  // 3. 左側（東 x ∈ [5.95, 9.5]）1F 廁所：紅磚紋方柱＋具「兩個圓形鏤空窗」之弧形隔牆＋洗石子長洗手槽＋圓鏡（忠實還原照片 1！）
  const brickPillar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 3.65, 0.72), jingyeBrickMat);
  brickPillar.position.set(5.98, 1.82, 24.65);
  brickPillar.castShadow = true;
  const toiletSideWallW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.65, 9.2), jingyeBeigeMat);
  toiletSideWallW.position.set(5.95, 1.82, 29.3);
  const toiletBackWall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.65, 0.24), jingyeBeigeMat);
  toiletBackWall.position.set(7.75, 1.82, 33.85);
  const toiletFloor = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 9.6), jingyeTerrazzoMat);
  toiletFloor.position.set(7.75, 0.07, 29.0);
  // 弧形米白遮蔽屏風牆（正面朝北，附兩個標誌性深框圓形窗洞 ○○！）
  const curveScreen = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 2.35, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    jingyeBeigeMat
  );
  curveScreen.rotation.y = Math.PI;
  curveScreen.position.set(7.15, 1.48, 26.85);
  const portholeMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 });
  const portholeRimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 });
  for (const phx of [6.82, 7.55]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 18), portholeRimMat);
    rim.position.set(phx, 1.72, 25.66);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), portholeMat);
    hole.rotation.y = Math.PI;
    hole.position.set(phx, 1.72, 25.65);
    jyCenterG.add(rim, hole);
  }
  // 前方洗石子長洗手槽＋三支亮銀水龍頭
  const troughBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.46, 0.62), jingyeTerrazzoMat);
  troughBody.position.set(7.25, 0.72, 25.22);
  const troughLegL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.56), jingyeTerrazzoMat);
  troughLegL.position.set(6.35, 0.28, 25.22);
  const troughLegR = troughLegL.clone(); troughLegR.position.x = 8.15;
  jyCenterG.add(troughBody, troughLegL, troughLegR);
  for (const fx of [6.65, 7.25, 7.85]) {
    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), steelBarMat);
    faucet.position.set(fx, 1.05, 25.44);
    jyCenterG.add(faucet);
  }
  // 最左側（東 x≈9.0）女／男廁入口與牆面圓鏡
  const toiletDoorDark = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.2), darkEntryMat);
  toiletDoorDark.position.set(8.8, 1.25, 26.8);
  const wallMirror = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 16),
    new THREE.MeshStandardMaterial({ color: '#dbeafe', metalness: 0.7, roughness: 0.15 })
  );
  wallMirror.rotation.y = Math.PI;
  wallMirror.position.set(8.88, 1.85, 25.65);
  const toiletSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.44, 0.08),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('🚻 1F 廁所（洗手間）', {
        width: 260, height: 52, bgColor: '#1e293b', textColor: '#f8fafc', borderColor: '#94a3b8', fontSize: 23
      })
    })
  );
  toiletSign.rotation.y = Math.PI;
  toiletSign.position.set(7.7, 3.12, 24.08);
  jyCenterG.add(brickPillar, toiletSideWallW, toiletBackWall, toiletFloor, curveScreen, toiletDoorDark, wallMirror, toiletSign);

  // 4. 右側（西 x ∈ [0.0, 2.6]）折返式實體水泥樓梯：西半 9 階往南上至 1.5F 平台 → 折返東半 9 階往北直通「敬業樓 2F 北側（靠籃球場）走廊」！
  const jyCStairs1 = 9;
  const jyCRun1 = 5.8; // z: 25.0 → 30.8
  const jyCStepD1 = jyCRun1 / jyCStairs1;
  const jyCStepH1 = 1.85 / jyCStairs1;
  for (let i = 0; i < jyCStairs1; i++) {
    const sz = 25.0 + (i + 0.5) * jyCStepD1;
    const topY = (i + 1) * jyCStepH1;
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.22, jyCStepH1 + 0.18, jyCStepD1 + 0.04), concreteMat);
    st.position.set(0.65, topY - (jyCStepH1 + 0.18) / 2, sz);
    st.receiveShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.03, 0.06), stairNosingMatZj);
    nose.position.set(0.65, topY + 0.01, sz - jyCStepD1 * 0.44);
    jyCenterG.add(st, nose);
  }
  // 1.5F 南側轉折平台（z ∈ [30.8, 33.6], y = 1.85m）
  const jyCMidLand = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.22, 2.85), stairLandMat);
  jyCMidLand.position.set(1.3, 1.74, 32.2);
  jyCMidLand.receiveShadow = true;
  // 東半 9 階往北續上至 2F 北側走廊（z: 30.8 → 26.4, y: 1.85 → 3.7m）
  const jyCStairs2 = 9;
  const jyCRun2 = 4.4;
  const jyCStepD2 = jyCRun2 / jyCStairs2;
  const jyCStepH2 = 1.85 / jyCStairs2;
  for (let i = 0; i < jyCStairs2; i++) {
    const sz = 30.8 - (i + 0.5) * jyCStepD2;
    const topY = 1.85 + (i + 1) * jyCStepH2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.22, jyCStepH2 + 0.18, jyCStepD2 + 0.04), concreteMat);
    st.position.set(1.92, topY - (jyCStepH2 + 0.18) / 2, sz);
    st.receiveShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.03, 0.06), stairNosingMatZj);
    nose.position.set(1.92, topY + 0.01, sz + jyCStepD2 * 0.44);
    jyCenterG.add(st, nose);
  }
  const jyCSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 7.35, 7.4), jingyeBeigeMat);
  jyCSideWall.position.set(2.55, 3.68, 30.2);
  const jyCUnderWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.65, 0.22), jingyeBeigeMat);
  jyCUnderWall.position.set(1.3, 1.82, 33.85);
  const jyCRail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, Math.hypot(jyCRun1, 1.85), 6), steelBarMat);
  jyCRail1.rotation.x = Math.PI / 2 - Math.atan2(1.85, jyCRun1);
  jyCRail1.position.set(1.26, 0.925 + 0.85, 27.9);
  const jyCRail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, Math.hypot(jyCRun2, 1.85), 6), steelBarMat);
  jyCRail2.rotation.x = Math.PI / 2 + Math.atan2(1.85, jyCRun2);
  jyCRail2.position.set(1.34, 2.775 + 0.85, 28.6);
  const cStairSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.44, 0.08),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('🪜 上 2F 折返樓梯', {
        width: 240, height: 52, bgColor: '#0369a1', textColor: '#ffffff', borderColor: '#bae6fd', fontSize: 23
      })
    })
  );
  cStairSign.rotation.y = Math.PI;
  cStairSign.position.set(1.3, 3.12, 24.08);
  jyCenterG.add(jyCMidLand, jyCSideWall, jyCUnderWall, jyCRail1, jyCRail2, cStairSign);
  campusGroup.add(jyCenterG);

  // === 敬業樓最左邊（東端 x ∈ [29.5, 34.0], z ∈ [24.0, 34.0]）上樓實體樓梯間（依實拍照片 2 紅圈！）===
  const jyEastStairG = new THREE.Group();
  // 北面（z=24.1）標誌性米白圓角拱框＋灰綠洗石子矮牆（上方鏤空可透視樓梯與東側紅地坪！）
  const eArchTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.44, 0.34), jingyeBeigeMat);
  eArchTop.position.set(31.75, 3.52, 24.12);
  const eArchColW = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.7, 0.34), jingyeBeigeMat);
  eArchColW.position.set(29.65, 1.85, 24.12);
  const eArchColE = eArchColW.clone(); eArchColE.position.x = 33.85;
  const eArchSpL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.32), jingyeBeigeMat);
  eArchSpL.position.set(30.0, 3.22, 24.12); eArchSpL.rotation.z = 0.48;
  const eArchSpR = eArchSpL.clone(); eArchSpR.position.x = 33.5; eArchSpR.rotation.z = -0.48;
  const eLowParapetN = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.15, 0.28), jingyePebbleMat);
  eLowParapetN.position.set(31.75, 0.575, 24.12);
  // 東側（x=33.9）1F 入口敞開門框（z∈[24.3, 27.6] 暢通走入，南側梯底實牆封閉）
  const eWallS = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.7, 0.24), jingyeBeigeMat);
  eWallS.position.set(31.75, 1.85, 33.88);
  const eWallEastS = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.7, 6.2), jingyeBeigeMat);
  eWallEastS.position.set(33.88, 1.85, 30.85);
  const eEntryFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 3.2), concreteMat);
  eEntryFloor.position.set(31.75, 0.03, 25.6);
  eEntryFloor.receiveShadow = true;
  // 東端紅褐色地坪走道（對應照片 2 敬業樓最左側紅地坪！）
  const eRedApron = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 12.2), jingyeRedPaveMat);
  eRedApron.rotation.x = -Math.PI / 2;
  eRedApron.position.set(36.0, 0.04, 28.8);
  eRedApron.receiveShadow = true;
  const eStairLight = new THREE.PointLight(0xfffbeb, 0.9, 12);
  eStairLight.position.set(31.8, 3.2, 28.5);
  jyEastStairG.add(eArchTop, eArchColW, eArchColE, eArchSpL, eArchSpR, eLowParapetN, eWallS, eWallEastS, eEntryFloor, eRedApron, eStairLight);

  // 折返式實體水泥上樓樓梯：東半 9 階往南上至 1.5F 平台（z: 26.6 → 31.0, y: 0 → 1.85m）→ 折返西半 9 階往北直通「敬業樓 2F 北側（靠籃球場）走廊」（z: 31.0 → 26.5, y: 1.85 → 3.7m）！
  const eStairs1 = 9;
  const eRun1 = 4.4;
  const eStepD1 = eRun1 / eStairs1;
  const eStepH1 = 1.85 / eStairs1;
  for (let i = 0; i < eStairs1; i++) {
    const sz = 26.6 + (i + 0.5) * eStepD1;
    const topY = (i + 1) * eStepH1;
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.9, eStepH1 + 0.18, eStepD1 + 0.04), concreteMat);
    st.position.set(32.8, topY - (eStepH1 + 0.18) / 2, sz);
    st.receiveShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.03, 0.06), stairNosingMatZj);
    nose.position.set(32.8, topY + 0.01, sz - eStepD1 * 0.44);
    jyEastStairG.add(st, nose);
  }
  const eMidLand = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.22, 2.75), stairLandMat);
  eMidLand.position.set(31.75, 1.74, 32.35);
  eMidLand.receiveShadow = true;
  const eStairs2 = 9;
  const eRun2 = 4.5;
  const eStepD2 = eRun2 / eStairs2;
  const eStepH2 = 1.85 / eStairs2;
  for (let i = 0; i < eStairs2; i++) {
    const sz = 31.0 - (i + 0.5) * eStepD2;
    const topY = 1.85 + (i + 1) * eStepH2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.9, eStepH2 + 0.18, eStepD2 + 0.04), concreteMat);
    st.position.set(30.72, topY - (eStepH2 + 0.18) / 2, sz);
    st.receiveShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.03, 0.06), stairNosingMatZj);
    nose.position.set(30.72, topY + 0.01, sz + eStepD2 * 0.44);
    jyEastStairG.add(st, nose);
  }
  const eRail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(eRun1, 1.85), 6), steelBarMat);
  eRail1.rotation.x = Math.PI / 2 - Math.atan2(1.85, eRun1);
  eRail1.position.set(31.82, 0.925 + 0.85, 28.8);
  const eRail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(eRun2, 1.85), 6), steelBarMat);
  eRail2.rotation.x = Math.PI / 2 + Math.atan2(1.85, eRun2);
  eRail2.position.set(31.68, 2.775 + 0.85, 28.75);
  jyEastStairG.add(eMidLand, eRail1, eRail2);
  const eEntrySign = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.52, 2.8),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('🪜 上敬業樓 2F 樓梯', {
        width: 280, height: 56, bgColor: '#0369a1', textColor: '#ffffff', borderColor: '#bae6fd', fontSize: 26
      })
    })
  );
  eEntrySign.position.set(34.02, 3.18, 25.95);
  jyEastStairG.add(eEntrySign);
  campusGroup.add(jyEastStairG);

  // 敬業樓屋頂太陽能棚＋中庭北側「樓 業 敬」屋頂字樣（依實拍照片！）
  const jySolar = new THREE.Mesh(new THREE.BoxGeometry(44, 0.18, 7.2), solarMat);
  jySolar.position.set(8.25, 15.85, 29);
  jySolar.rotation.x = 0.08;
  jySolar.castShadow = true;
  campusGroup.add(jySolar);

  const jyRoofSignN = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 1.8),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('樓　　業　　敬', {
        width: 512, height: 80, bgColor: '#4a5346', textColor: '#f1f5f9', borderColor: '#e6e3d8', fontSize: 44
      })
    })
  );
  jyRoofSignN.rotation.y = Math.PI; // 朝北面向中庭與莊敬樓
  jyRoofSignN.position.set(8.25, 15.4, 23.95);
  campusGroup.add(jyRoofSignN);

  const jyCorridorFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 18),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.82 })
  );
  jyCorridorFloor.rotation.x = -Math.PI / 2;
  jyCorridorFloor.position.set(-20.5, 0.06, 31);
  jyCorridorFloor.receiveShadow = true;
  campusGroup.add(jyCorridorFloor);

  const corridorSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.62, 0.16),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('連通走廊 ↑ 往中庭', {
        width: 320, height: 60, bgColor: '#1e3a8a', textColor: '#f8fafc', borderColor: '#93c5fd', fontSize: 28
      })
    })
  );
  corridorSign.position.set(-20.5, 3.18, 34.1);
  campusGroup.add(corridorSign);

  // 機車停車棚正前方偏東側（紅圈指定位置 x=22.0）：進入學務處與教官室的 1F 大門與雨遮
  const officeDoorGroup = new THREE.Group();
  officeDoorGroup.position.set(22.0, 0, 34.15);
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.9, 0.25),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 })
  );
  doorFrame.position.y = 1.45;
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.55, 0.3),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      roughness: 0.2,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78
    })
  );
  doorGlass.position.y = 1.35;
  const doorAwning = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.28, 1.8),
    wallWhiteMat
  );
  doorAwning.position.set(0, 3.15, 0.85);
  doorAwning.castShadow = true;
  const officeSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.56, 0.16),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('學務處・教官室入口', {
        width: 360, height: 58, bgColor: '#0f766e', textColor: '#ffffff', borderColor: '#99f6e4', fontSize: 28
      })
    })
  );
  officeSign.position.set(0, 3.36, 0.08);
  officeDoorGroup.add(doorFrame, doorGlass, doorAwning, officeSign);
  campusGroup.add(officeDoorGroup);

  // =========================================================================
  // 5. 東側：新行政大樓、學生活動中心、網球場與民族路正門
  // =========================================================================
  // 新行政大樓（3F 淺灰米白現代格狀窗立面，中央 z ∈ [-8, 0] 開放大廳穿堂）
  addBuilding({
    x: 55, z: -18, w: 14, d: 20, h: 12.5,
    floors: 3, cols: 5, wallColor: '#e5e7eb', trimColor: '#475569', style: 'modern', solarPanels: true
  });
  addBuilding({
    x: 55, z: 12.4, w: 14, d: 24.8, h: 12.5,
    floors: 3, cols: 6, wallColor: '#e5e7eb', trimColor: '#475569', style: 'modern', solarPanels: true, label: '新行政大樓'
  });
  const adminBridge = new THREE.Mesh(
    new THREE.BoxGeometry(14, 8.2, 8.2),
    new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.78 })
  );
  adminBridge.position.set(55, 8.4, -4);
  adminBridge.castShadow = true;
  campusGroup.add(adminBridge);

  // 新行政大樓東側白色門廊與校名牌
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 14), wallWhiteMat);
  porticoRoof.position.set(63.8, 4.4, -4);
  porticoRoof.castShadow = true;
  campusGroup.add(porticoRoof);
  for (const pz of [-9.5, 1.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.2, 0.65), wallWhiteMat);
    col.position.set(65.4, 2.1, pz);
    campusGroup.add(col);
    addPropBox(65.4, pz, 0.72, 0.72);
  }
  const schoolNameSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.5, 13),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('國立澎湖高級海事水產職業學校', {
        width: 768, height: 112,
        bgColor: '#1e3a8a', textColor: '#ffffff', borderColor: '#e2e8f0',
        fontSize: 40, subText: 'National Penghu Marine & Fishery Vocational High School'
      })
    })
  );
  schoolNameSign.position.set(65.9, 5.2, -4);
  campusGroup.add(schoolNameSign);

  // 學生活動中心／體育館（淡薄荷綠＋米白立面＋滿載太陽能板屋頂，北緣 z=26.8 與新行政大樓 z=24.8 間留出一條約一人可通行的空隙！）
  addBuilding({
    x: 57, z: 36.4, w: 22, d: 19.2, h: 12.5,
    floors: 2, cols: 8, wallColor: '#dcebe6', style: 'activity', solarPanels: true, label: '學生活動中心'
  });
  // 新行政大樓與活動中心間單人狹窄空隙走道地坪（z ∈ [24.8, 26.8]）
  const adminActAlley = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 2.0), concreteMat);
  adminActAlley.rotation.x = -Math.PI / 2;
  adminActAlley.position.set(57, 0.04, 25.8);
  adminActAlley.receiveShadow = true;
  campusGroup.add(adminActAlley);
  // 學生活動中心沿街紅磚矮牆（西起側門東柱 x=40.9 一路延伸至東南轉角 x=75.7，與東側圍牆無縫密合圍起！）
  const actWallS = new THREE.Mesh(new THREE.BoxGeometry(34.8, 1.25, 0.35), redBrickWallMat);
  actWallS.position.set(58.3, 0.62, 48.2);
  const actWallE = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.25, 22.5), redBrickWallMat);
  actWallE.position.set(75.5, 0.62, 37.1);
  campusGroup.add(actWallS, actWallE);

  // 前庭綠色網球場
  const tennisMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 18),
    new THREE.MeshStandardMaterial({ map: createCourtTexture(), roughness: 0.85 })
  );
  tennisMesh.rotation.x = -Math.PI / 2;
  tennisMesh.position.set(69, 0.05, 14);
  campusGroup.add(tennisMesh);

  // 北側機車停車棚（校門右北側）
  const northShedRoof = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.2, 16),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 })
  );
  northShedRoof.position.set(70, 2.7, -24);
  campusGroup.add(northShedRoof);
  for (const sz of [-31, -24, -17]) {
    for (const sx of [67.5, 72.5]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 6), signPoleMat);
      p.position.set(sx, 1.35, sz);
      campusGroup.add(p);
      addPropCircle(sx, sz, 0.16);
    }
  }

  // 民族路正門（校門：雙咖啡磁磚柱＋白色四連波浪拱形雨遮＋正立五圓徽「澎湖海事」大門＋兩側水泥圍牆完整包覆！）
  const mainGateGroup = new THREE.Group();
  mainGateGroup.position.set(76, 0, -4);
  for (const gz of [-6.4, 6.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.2, 1.5), brownTileMat);
    pillar.position.set(0, 2.6, gz);
    pillar.castShadow = true;
    mainGateGroup.add(pillar);
  }
  // 校門兩側水泥圍牆（北側延伸至 z=-38 接操場隔斷牆，南側延伸至 z=+26 接活動中心紅磚牆，完整包覆！）
  const gateWallMat = new THREE.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.86 });
  const gateWallCapMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.78 });
  const gateWallNorth = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.15, 27.6), gateWallMat);
  gateWallNorth.position.set(0, 1.075, -20.2); // world z ∈ [-38.0, -10.4]
  gateWallNorth.castShadow = true;
  gateWallNorth.receiveShadow = true;
  const gateWallNorthCap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 27.8), gateWallCapMat);
  gateWallNorthCap.position.set(0, 2.2, -20.2);
  const gateWallSouth = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.15, 23.6), gateWallMat);
  gateWallSouth.position.set(0, 1.075, 18.2); // world z ∈ [+2.4, +26.0]
  gateWallSouth.castShadow = true;
  gateWallSouth.receiveShadow = true;
  const gateWallSouthCap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 23.8), gateWallCapMat);
  gateWallSouthCap.position.set(0, 2.2, 18.2);
  mainGateGroup.add(gateWallNorth, gateWallNorthCap, gateWallSouth, gateWallSouthCap);

  // 白色四連波浪拱形雨遮
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 15.2), wallWhiteMat);
  gateBeam.position.set(0, 5.3, 0);
  gateBeam.castShadow = true;
  mainGateGroup.add(gateBeam);
  for (let i = 0; i < 4; i++) {
    const arch = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 2.7, 16, 1, false, 0, Math.PI),
      wallWhiteMat
    );
    arch.rotation.z = Math.PI / 2;
    arch.position.set(0, 5.55, -5.25 + i * 3.5);
    mainGateGroup.add(arch);
  }
  // 大門五面圓徽（使用正向 CircleGeometry 貼圖，自民族路面向西看由左到右端正呈現「澎 湖 [校徽] 海 事」！）
  const medalChars = ['澎', '湖', 'ANCHOR', '海', '事'];
  const medalRimMat = new THREE.MeshStandardMaterial({ color: '#ca8a04', metalness: 0.45, roughness: 0.35 });
  medalChars.forEach((ch, idx) => {
    const mz = 4.6 - idx * 2.3; // 面向西看校門時：+Z 在左（澎湖），-Z 在右（海事）！
    const mTex = createMedallionTexture(ch);
    const faceMat = new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.4 });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.14, 24), medalRimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(1.38, 5.3, mz);
    const frontDisc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), faceMat);
    frontDisc.rotation.y = Math.PI / 2; // 朝東(+X)面向民族路，完全正立不顛倒！
    frontDisc.position.set(1.46, 5.3, mz);
    const backDisc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), faceMat);
    backDisc.rotation.y = -Math.PI / 2; // 朝西(-X)面向校內，同樣完全正立！
    backDisc.position.set(1.30, 5.3, mz);
    mainGateGroup.add(rim, frontDisc, backDisc);
  });
  // 大門北側白色主警衛室（民族路 63 號）
  const mainGuard = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 3.8), wallWhiteMat);
  mainGuard.position.set(-0.5, 1.6, -8.8);
  mainGuard.castShadow = true;
  mainGateGroup.add(mainGuard);
  campusGroup.add(mainGateGroup);

  // =========================================================================
  // 6. 玩家起始區：治平路警衛室、綠頂機車停車棚、側門與紅柱涼亭！
  // =========================================================================
  // 紅磚入口鋪面（由警衛室入口一路向北延伸至涼亭與敬業樓前）
  const entryBrick = new THREE.Mesh(new THREE.PlaneGeometry(54, 14), redBrickPavingMat);
  entryBrick.rotation.x = -Math.PI / 2;
  entryBrick.position.set(12, 0.04, 42);
  entryBrick.receiveShadow = true;
  campusGroup.add(entryBrick);

  // 白色鐵皮警衛室（機車停車棚左側，附深框鐵窗、冷氣室外機與「警衛室」標牌）
  const guardGroup = new THREE.Group();
  guardGroup.position.set(-6.8, 0, 45.4);
  const guardBody = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 3.1, 4.2),
    new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.65 })
  );
  guardBody.position.y = 1.55;
  guardBody.castShadow = true;
  guardBody.receiveShadow = true;
  guardGroup.add(guardBody);

  const guardRoof = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.25, 4.8),
    new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.55 })
  );
  guardRoof.position.y = 3.22;
  guardRoof.castShadow = true;
  guardGroup.add(guardRoof);

  // 警衛室窗戶（夜晚發出溫暖燈光）
  const guardWinMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    emissive: new THREE.Color('#ffcf70'),
    emissiveIntensity: 0.08
  });
  nightMaterials.push(guardWinMat);
  const gWinS = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 0.14), guardWinMat);
  gWinS.position.set(0, 1.75, 2.12);
  const gWinW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 2.0), guardWinMat);
  gWinW.position.set(-2.62, 1.75, 0);
  guardGroup.add(gWinS, gWinW);

  // 牆上冷氣室外機
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.35), concreteMat);
  acBox.position.set(2.0, 2.3, 2.2);
  guardGroup.add(acBox);

  // 警衛室招牌
  const guardSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.72, 0.15),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('警衛室', { width: 256, height: 72, bgColor: '#1e3a8a', fontSize: 40 })
    })
  );
  guardSign.position.set(0, 3.65, 2.15);
  guardGroup.add(guardSign);
  campusGroup.add(guardGroup);

  // 入口白瓷磚柱（警衛室西側通道 x ∈ [-15.5, -10] 作為玩家進入點！）
  const entryPillarW = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.6, 0.9), wallWhiteMat);
  entryPillarW.position.set(-15.5, 1.3, 48.2);
  entryPillarW.castShadow = true;
  campusGroup.add(entryPillarW);

  // 綠色屋頂機車停車棚（緊鄰警衛室右側 x ∈ [-3, +26]）
  const scooterRoof = new THREE.Mesh(
    new THREE.BoxGeometry(29, 0.22, 5.2),
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.65 })
  );
  scooterRoof.position.set(11.5, 2.85, 44.5);
  scooterRoof.rotation.x = 0.06;
  scooterRoof.castShadow = true;
  campusGroup.add(scooterRoof);
  for (let sx = -2; sx <= 25; sx += 5.4) {
    for (const sz of [42.3, 46.7]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.8, 6), signPoleMat);
      post.position.set(sx, 1.4, sz);
      campusGroup.add(post);
      addPropCircle(sx, sz, 0.15);
    }
  }
  // 棚下停放幾台可愛低多邊形機車（附實體碰撞不可穿過！）
  const scooterColors = ['#ef4444', '#3b82f6', '#f8fafc', '#1e293b', '#eab308', '#14b8a6'];
  for (let i = 0; i < 9; i++) {
    const sc = new THREE.Group();
    const scX = -0.5 + i * 2.9;
    sc.position.set(scX, 0, 44.4);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.55, 1.45),
      new THREE.MeshStandardMaterial({ color: scooterColors[i % scooterColors.length], roughness: 0.4 })
    );
    body.position.y = 0.55;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.75), darkRoofMat);
    seat.position.set(0, 0.88, 0.25);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.1), darkRoofMat);
    handle.position.set(0, 1.05, -0.45);
    sc.add(body, seat, handle);
    campusGroup.add(sc);
    addPropBox(scX, 44.4, 0.75, 1.55);
  }

  // 側門（機車停車棚東側 x ∈ [29, 41]）＋ 黃黑減速條
  for (const gx of [29.5, 40.5]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.0, 1.1), wallWhiteMat);
    p.position.set(gx, 1.5, 48.2);
    p.castShadow = true;
    campusGroup.add(p);
  }
  const bump = new THREE.Mesh(
    new THREE.BoxGeometry(10, 0.1, 0.45),
    new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.8 })
  );
  bump.position.set(35, 0.07, 46.8);
  campusGroup.add(bump);

  // 治平路沿街低矮白瓷磚圍牆（留出警衛室入口通道與側門通道）
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, 0.35), wallWhiteMat);
  wallLeft.position.set(-23, 0.7, 48.2);
  const wallMid = new THREE.Mesh(new THREE.BoxGeometry(31, 1.4, 0.35), wallWhiteMat);
  wallMid.position.set(13, 0.7, 48.2);
  campusGroup.add(wallLeft, wallMid);

  // =========================================================================
  // 7. 西側實習工廠群、海洋圖書館、體育館、宿舍與臨海操場
  // =========================================================================
  // 海洋圖書館（4F 白瓷磚＋粉米飾條＋弧形玻璃帷幕塔，底座延伸至 -1.2 銜接下層平台）
  addBuilding({
    x: -36.5, z: 38.5, w: 17, d: 13, h: 16.2, baseY: -1.2,
    floors: 4, cols: 5, wallColor: '#f3f1ee', trimColor: '#d4a59a',
    style: 'library', solarPanels: true, label: '海洋圖書館'
  });
  // 弧形玻璃帷幕樓梯塔（街景地標）
  const glassTower = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 3.1, 15.8, 16),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      roughness: 0.15,
      metalness: 0.4,
      transparent: true,
      opacity: 0.85
    })
  );
  glassTower.position.set(-28.4, 7.9, 43.2);
  campusGroup.add(glassTower);

  // 水產食品科工廠（下層實習工廠平台 y=-1.2）
  addBuilding({
    x: -65, z: 33, w: 18, d: 26, h: 10.5, baseY: -1.2,
    floors: 3, cols: 6, wallColor: '#e2e8f0', trimColor: '#0284c7', solarPanels: true, label: '水產食品科工廠'
  });

  // 輪機科工廠（下層實習工廠平台 y=-1.2）
  addBuilding({
    x: -65, z: 5, w: 22, d: 18, h: 9.8, baseY: -1.2,
    floors: 2, cols: 6, wallColor: '#dde3ea', trimColor: '#334155', solarPanels: true, label: '輪機科工廠'
  });

  // 航海科工廠（下層實習工廠平台 y=-1.2，屋頂附模擬船橋觀測艙與雷達天線！）
  addBuilding({
    x: -65, z: -18, w: 22, d: 16, h: 10, baseY: -1.2,
    floors: 2, cols: 6, wallColor: '#e8eef5', trimColor: '#1d4ed8', solarPanels: false, label: '航海科工廠'
  });
  const bridgeCabin = new THREE.Mesh(
    new THREE.BoxGeometry(8, 2.8, 5),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 })
  );
  bridgeCabin.position.set(-65, 10.2, -18);
  const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 4.5, 6), signPoleMat);
  radarMast.position.set(-65, 13.6, -18);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 0.3), wallWhiteMat);
  radarBar.position.set(-65, 15.6, -18);
  campusGroup.add(bridgeCabin, radarMast, radarBar);
  animatedObjects.push({ type: 'radar', mesh: radarBar });

  // 綜合體育館（下層平台 y=-1.2，大型圓拱金屬屋頂＋太陽能板；與東側綜合實習大樓保留 9m 寬敞棟距！）
  addBuilding({
    x: -65.5, z: -41.5, w: 21, d: 19, h: 12.2, baseY: -1.2,
    floors: 2, cols: 6, wallColor: '#dfe5ec', trimColor: '#475569', solarPanels: false, label: '綜合體育館'
  });
  const gymArch = new THREE.Mesh(
    new THREE.CylinderGeometry(9.5, 9.5, 21.4, 16, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5, metalness: 0.35 })
  );
  gymArch.rotation.z = Math.PI / 2;
  gymArch.scale.set(1, 0.36, 1);
  gymArch.position.set(-65.5, 11.0, -41.5);
  campusGroup.add(gymArch);
  const gymSolar = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 10), solarMat);
  gymSolar.position.set(-65.5, 14.4, -41.5);
  campusGroup.add(gymSolar);

  // 綜合實習大樓（5F，底座延伸至 -1.2 銜接下層平台，與綜合體育館之間留有 9m 清楚通道不黏連）
  addBuilding({
    x: -39.5, z: -49.5, w: 13, d: 10, h: 19.2, baseY: -1.2,
    floors: 5, cols: 4, wallColor: '#eceee9', trimColor: '#0f766e', solarPanels: true, label: '綜合實習大樓'
  });

  // 學生宿舍（靠海 3F 暖米白，下層平台 y=-1.2）
  addBuilding({
    x: -85.5, z: -9, w: 11, d: 14, h: 11, baseY: -1.2,
    floors: 3, cols: 4, wallColor: '#efe6da', trimColor: '#b45309', solarPanels: false, label: '學生宿舍'
  });

  // 水產養殖科工廠（3F，下層平台 y=-1.2）＋ 戶外養殖水槽
  addBuilding({
    x: -85.5, z: -28, w: 11, d: 16, h: 10.8, baseY: -1.2,
    floors: 3, cols: 4, wallColor: '#e6eff2', trimColor: '#0e7490', solarPanels: false, label: '水產養殖科工廠'
  });
  for (let i = 0; i < 2; i++) {
    const tankRim = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.5, 1.1, 14), concreteMat);
    tankRim.position.set(-85.5, -0.65, -39.5 - i * 5.6);
    const tankWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 0.9, 14),
      new THREE.MeshStandardMaterial({ color: '#06b6d4', roughness: 0.2 })
    );
    tankWater.position.set(-85.5, -0.55, -39.5 - i * 5.6);
    campusGroup.add(tankRim, tankWater);
    addPropCircle(-85.5, -39.5 - i * 5.6, 2.55);
  }

  // 臨海紅色 PU 操場跑道（位於下層臨海平台 y=-1.2m，旋轉約 42°，讓西南頂端靠近莊敬樓／自強樓電梯轉角！）
  const trackAngle = 0.72; // 約 41.2°，西南頂端延伸至 (-16.6, -46.2) 緊鄰電梯方向
  const trackGroup = new THREE.Group();
  trackGroup.position.set(6, -1.2, -66);
  trackGroup.rotation.y = trackAngle;

  const trackMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 28),
    new THREE.MeshStandardMaterial({ map: createTrackTexture(), roughness: 0.88 })
  );
  trackMesh.rotation.x = -Math.PI / 2;
  trackMesh.position.y = 0.06;
  trackMesh.receiveShadow = true;
  trackGroup.add(trackMesh);
  campusGroup.add(trackGroup);

  // 莊敬樓中間北側與操場之間的「操場司令台」（位於 y=-1.2m 操場平台，平行操場 42° 面向跑道）
  const trackStageGroup = new THREE.Group();
  trackStageGroup.position.set(12.5, -1.2, -46.5);
  trackStageGroup.rotation.y = trackAngle;
  const tsBase = new THREE.Mesh(new THREE.BoxGeometry(12.5, 1.05, 4.2), wallWhiteMat);
  tsBase.position.y = 0.525;
  tsBase.castShadow = true;
  tsBase.receiveShadow = true;
  const tsCanopy = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.5, 5.0), wallWhiteMat);
  tsCanopy.position.y = 4.05;
  tsCanopy.castShadow = true;
  const tsTrim = new THREE.Mesh(
    new THREE.BoxGeometry(13.7, 0.24, 5.1),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.5 })
  );
  tsTrim.position.y = 4.35;
  const tsBackWall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.0, 0.35), wallWhiteMat);
  tsBackWall.position.set(0, 2.5, 1.9);
  tsBackWall.castShadow = true;
  trackStageGroup.add(tsBase, tsCanopy, tsTrim, tsBackWall);
  for (const px of [-5.6, 0, 5.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.0, 0.38), new THREE.MeshStandardMaterial({ color: '#94a3b8' }));
    col.position.set(px, 2.5, -1.7);
    trackStageGroup.add(col);
  }
  const tsSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.72, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('操場司令台', {
        width: 300, height: 64, bgColor: '#1e3a8a', textColor: '#ffffff', borderColor: '#93c5fd', fontSize: 34
      })
    })
  );
  tsSign.position.set(0, 4.05, -2.55);
  tsSign.rotation.y = Math.PI;
  trackStageGroup.add(tsSign);
  campusGroup.add(trackStageGroup);

  // 操場司令台旁「水泥觀景台階梯看台」（L 型設計：西段沿莊敬樓北緣一路延伸至司令台，東段續接 5 層看台！）
  const bleacherMat = new THREE.MeshStandardMaterial({ color: '#b4b8bc', roughness: 0.88 });
  const bleacherTopMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.82 });

  // L 型西段：沿莊敬樓北側（x ∈ [-24.5, +8.2], z ∈ [-41.4, -38.0]）4 層水泥階梯看台，一路向東延伸銜接操場司令台！
  const bleacherWestGroup = new THREE.Group();
  bleacherWestGroup.position.set(-8.15, -1.2, -39.7);
  for (let tier = 0; tier < 4; tier++) {
    const h = 0.40 + tier * 0.38; // 0.40 → 1.54m（最高貼齊莊敬樓 1F 窗台下方，不遮窗！）
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(32.7, h, 0.86),
      tier % 2 === 0 ? bleacherMat : bleacherTopMat
    );
    // 前排（北側靠近操場 z=-41.4）最低，後排（南側緊貼莊敬樓 z=-38.0）最高
    step.position.set(0, h / 2, -1.28 + tier * 0.85);
    step.castShadow = true;
    step.receiveShadow = true;
    bleacherWestGroup.add(step);
  }
  // 西端收邊護牆
  const bwSideW = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.65, 3.5), bleacherMat);
  bwSideW.position.set(-16.45, 0.82, 0);
  bwSideW.castShadow = true;
  bleacherWestGroup.add(bwSideW);
  campusGroup.add(bleacherWestGroup);

  // L 型轉角銜接翼（由莊敬樓北側階梯東端 x=+7.8 平滑轉折銜接至操場司令台西南角！）
  const bleacherCornerGroup = new THREE.Group();
  bleacherCornerGroup.position.set(8.8, -1.2, -41.4);
  bleacherCornerGroup.rotation.y = trackAngle * 0.55;
  for (let tier = 0; tier < 4; tier++) {
    const h = 0.40 + tier * 0.38;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, h, 0.86),
      tier % 2 === 0 ? bleacherMat : bleacherTopMat
    );
    step.position.set(0, h / 2, -1.28 + tier * 0.85);
    step.castShadow = true;
    step.receiveShadow = true;
    bleacherCornerGroup.add(step);
  }
  campusGroup.add(bleacherCornerGroup);

  // L 型東段：操場司令台東北側「5 層水泥觀景台階梯看台」（依實拍照片 1 右側：5 層水泥階梯＋護牆＋後方遮棚！）
  const bleacherGroup = new THREE.Group();
  bleacherGroup.position.set(22.8, -1.2, -54.4);
  bleacherGroup.rotation.y = trackAngle; // 與司令台及操場跑道平行，面向西北跑道！
  for (let tier = 0; tier < 5; tier++) {
    const h = 0.55 + tier * 0.5;
    const step = new THREE.Mesh(new THREE.BoxGeometry(11.6, h, 0.88), tier % 2 === 0 ? bleacherMat : bleacherTopMat);
    step.position.set(0, h / 2, -1.6 + tier * 0.85);
    step.castShadow = true;
    step.receiveShadow = true;
    bleacherGroup.add(step);
  }
  // 兩側水泥階梯護牆與後方平頂遮雨棚
  for (const sx of [-5.95, 5.95]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.1, 4.6), bleacherMat);
    sideWall.position.set(sx, 1.55, 0.2);
    sideWall.castShadow = true;
    bleacherGroup.add(sideWall);
  }
  const bleacherBack = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.2, 0.35), bleacherMat);
  bleacherBack.position.set(0, 1.6, 2.35);
  const bleacherAwning = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.22, 3.2), new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.6 }));
  bleacherAwning.position.set(0, 4.35, 1.4);
  bleacherGroup.add(bleacherBack, bleacherAwning);
  campusGroup.add(bleacherGroup);

  // 操場東側高塔柱（空拍圖上操場右方的明顯直立柱）
  const trackTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.75, 16, 10),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 })
  );
  trackTower.position.set(36, 6.8, -70);
  trackTower.castShadow = true;
  campusGroup.add(trackTower);

  // =========================================================================
  // 7b. 汽車教學實習大樓（位於橢圓操場東北尖端底部 y=-1.2m！依實拍照片 2：雙波浪圓拱頂＋灰藍立面＋圓形校徽＋右側開放走廊翼樓！）
  // =========================================================================
  const autoGroup = new THREE.Group();
  autoGroup.position.set(42, -1.2, -93.5);
  autoGroup.rotation.y = -0.35; // 面向西南方橢圓操場！

  const autoConcreteMat = new THREE.MeshStandardMaterial({ color: '#bebbb4', roughness: 0.84 });
  const autoBlueBandMat = new THREE.MeshStandardMaterial({ color: '#7c97b8', roughness: 0.72 });
  const autoDarkWinMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.25 });

  // 前棟主體（4F 暖灰混凝土主樓）
  const autoMain = new THREE.Mesh(new THREE.BoxGeometry(14.5, 11.5, 10.5), autoConcreteMat);
  autoMain.position.set(-4.5, 5.75, 0);
  autoMain.castShadow = true;
  autoMain.receiveShadow = true;
  autoGroup.add(autoMain);

  // 標誌性「雙波浪圓拱女兒牆頂冠」（實拍照片 2 最醒目特徵！）
  const archLeft = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 4.2, 18, 1, false, 0, Math.PI),
    autoConcreteMat
  );
  archLeft.rotation.x = Math.PI / 2;
  archLeft.rotation.z = Math.PI / 2;
  archLeft.scale.set(0.65, 1, 1);
  archLeft.position.set(-5.8, 11.5, 3.2);
  const archRight = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 2.5, 4.2, 16, 1, false, 0, Math.PI),
    autoConcreteMat
  );
  archRight.rotation.x = Math.PI / 2;
  archRight.rotation.z = Math.PI / 2;
  archRight.scale.set(0.6, 1, 1);
  archRight.position.set(-1.2, 11.3, 3.2);
  autoGroup.add(archLeft, archRight);

  // 頂端左側圓形校徽（使用正向 CircleGeometry 確保船錨校徽端正不顛倒）與下方藍字「汽車教學實習大樓」
  const autoEmblemRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 0.16, 24),
    new THREE.MeshStandardMaterial({ color: '#ca8a04', metalness: 0.4, roughness: 0.35 })
  );
  autoEmblemRim.rotation.x = Math.PI / 2;
  autoEmblemRim.position.set(-5.8, 12.5, 5.36);
  const autoEmblem = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 24),
    new THREE.MeshStandardMaterial({ map: createMedallionTexture('ANCHOR'), roughness: 0.4 })
  );
  autoEmblem.position.set(-5.8, 12.5, 5.45);
  const autoTitleSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 1.3),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('汽車教學實習大樓', {
        width: 512, height: 84, bgColor: '#bebbb4', textColor: '#1e3a8a', borderColor: null, fontSize: 52
      })
    })
  );
  autoTitleSign.position.set(-4.2, 9.9, 5.3);
  autoGroup.add(autoEmblemRim, autoEmblem, autoTitleSign);

  // 灰藍雙色垂直牆帶與白框窗戶（依照片 2 樓層配色）
  for (let f = 0; f < 3; f++) {
    const fy = 1.6 + f * 2.85;
    for (const bx of [-9.4, -2.0]) {
      const bluePanel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 0.16), autoBlueBandMat);
      bluePanel.position.set(bx, fy, 5.26);
      autoGroup.add(bluePanel);
    }
    for (const wx of [-9.4, -3.5, 1.2]) {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 0.2), wallWhiteMat);
      wf.position.set(wx, fy + 0.2, 5.28);
      const wg = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.0, 0.24), autoDarkWinMat);
      wg.position.set(wx, fy + 0.2, 5.29);
      autoGroup.add(wf, wg);
    }
  }

  // 右側相連 3F 開放走廊實習翼樓（附白框轉角大方窗與樓層橫樑，還原照片 2 右半建築！）
  const autoWing = new THREE.Mesh(new THREE.BoxGeometry(13.5, 9.8, 9.5), autoConcreteMat);
  autoWing.position.set(8.8, 4.9, -0.8);
  autoWing.castShadow = true;
  autoWing.receiveShadow = true;
  autoGroup.add(autoWing);
  for (let f = 0; f < 3; f++) {
    const fy = 1.6 + f * 2.9;
    const corridorRecess = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.65, 0.24), autoDarkWinMat);
    corridorRecess.position.set(8.8, fy + 0.35, 3.95);
    const balconyBand = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.9, 0.32), autoConcreteMat);
    balconyBand.position.set(8.8, fy - 0.8, 4.05);
    autoGroup.add(corridorRecess, balconyBand);
  }
  campusGroup.add(autoGroup);

  // =========================================================================
  // 8. 治平路南側：澎水游泳池、校長宿舍、特教大樓、沙灘排球場與相對論公園！
  // =========================================================================
  // 澎水游泳池（藍白磁磚圍牆＋泳道池水＋深藍遮陽棚＋太陽能板＋咖啡磁磚入口階梯）
  const poolGroup = new THREE.Group();
  const poolBase = new THREE.Mesh(
    new THREE.BoxGeometry(54, 1.4, 22),
    new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.7 })
  );
  poolBase.position.set(-19, 0.7, 75);
  poolBase.receiveShadow = true;
  poolGroup.add(poolBase);

  // 藍白外牆圍欄
  const poolWallMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.65 });
  const pwN = new THREE.Mesh(new THREE.BoxGeometry(54, 2.2, 0.5), poolWallMat);
  pwN.position.set(-19, 2.0, 64.2);
  const pwS = pwN.clone(); pwS.position.z = 85.8;
  const pwW = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, 22), poolWallMat);
  pwW.position.set(-45.8, 2.0, 75);
  const pwE = pwW.clone(); pwE.position.x = 7.8;
  poolGroup.add(pwN, pwS, pwW, pwE);

  // 湛藍 8 泳道水面
  const poolWaterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 17),
    new THREE.MeshStandardMaterial({
      map: createPoolWaterTexture(),
      roughness: 0.16,
      metalness: 0.18
    })
  );
  poolWaterMesh.rotation.x = -Math.PI / 2;
  poolWaterMesh.position.set(-19, 1.46, 75);
  poolGroup.add(poolWaterMesh);

  // 泳池特色深藍遮陽棚與太陽能板
  const shadeMat = new THREE.MeshStandardMaterial({
    color: '#1e3a8a',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide
  });
  for (const sx of [-35, -3]) {
    const shade = new THREE.Mesh(new THREE.BoxGeometry(11, 0.25, 19), shadeMat);
    shade.position.set(sx, 5.2, 75);
    shade.castShadow = true;
    poolGroup.add(shade);
  }
  // 治平路側咖啡磁磚柱入口階梯＋招牌
  for (const ex of [-22, -14]) {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.1), brownTileMat);
    ep.position.set(ex, 2.2, 63.6);
    poolGroup.add(ep);
  }
  const poolSign = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 1.4, 0.35),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('澎水游泳池', { width: 384, height: 84, bgColor: '#0369a1', fontSize: 44 })
    })
  );
  poolSign.position.set(-18, 4.6, 63.6);
  poolGroup.add(poolSign);
  campusGroup.add(poolGroup);

  // 校長宿舍（2F 溫馨米橘屋頂）
  addBuilding({
    x: 16, z: 79, w: 10, d: 10, h: 7,
    floors: 2, cols: 3, wallColor: '#f5efe6', trimColor: '#b45309', solarPanels: false, label: '校長宿舍'
  });

  // =========================================================================
  // 8b. 特教大樓（依實拍照片打造：灰褐細磚＋深灰水平飾帶＋外露斜向階梯＋深棕柱廊＋左側無障礙斜坡與側門）
  // =========================================================================
  const spedGroup = new THREE.Group();
  const spedTileMat = new THREE.MeshStandardMaterial({ color: '#bdb7b0', roughness: 0.78 });
  const spedDarkBandMat = new THREE.MeshStandardMaterial({ color: '#4c5157', roughness: 0.8 });
  const spedBrownMat = new THREE.MeshStandardMaterial({ color: '#5c463a', roughness: 0.78 });
  const spedCreamMat = new THREE.MeshStandardMaterial({ color: '#e6d7bd', roughness: 0.75 });
  const spedGlassMat = new THREE.MeshStandardMaterial({ color: '#6b8ba0', roughness: 0.2, metalness: 0.25 });

  // 主體大樓（3F 灰褐細磚，x ∈ [23, 38.5], z ∈ [66, 83]）
  const spedBody = new THREE.Mesh(new THREE.BoxGeometry(15.5, 11.2, 17), spedTileMat);
  spedBody.position.set(30.75, 5.6, 74.5);
  spedBody.castShadow = true;
  spedBody.receiveShadow = true;
  spedGroup.add(spedBody);

  // 2F、3F 標誌性深灰水平突簷飾帶與轉角大片白框窗
  for (const by of [3.9, 7.6, 11.25]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.52, 17.6), spedDarkBandMat);
    band.position.set(30.75, by, 74.5);
    band.castShadow = true;
    spedGroup.add(band);
  }
  // 右側（西側面向治平路）2F、3F 轉角全景白框窗群
  for (const wy of [5.75, 9.4]) {
    const winWrapN = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.35, 0.2), spedGlassMat);
    winWrapN.position.set(27.2, wy, 65.95);
    const winWrapW = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.35, 8.6), spedGlassMat);
    winWrapW.position.set(22.95, wy, 70.2);
    spedGroup.add(winWrapN, winWrapW);
  }

  // 右側（西側）深棕色磁磚大柱廊入口＋米黃平頂雨遮與寬大石階
  const porticoRoofSped = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.48, 5.2), spedCreamMat);
  porticoRoofSped.position.set(27.0, 4.15, 64.2);
  porticoRoofSped.castShadow = true;
  const porticoCap = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.22, 5.4), spedDarkBandMat);
  porticoCap.position.set(27.0, 4.46, 64.2);
  const brownCol1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.15, 1.15), spedBrownMat);
  brownCol1.position.set(23.6, 2.08, 62.5);
  brownCol1.castShadow = true;
  const brownCol2 = brownCol1.clone();
  brownCol2.position.set(29.8, 2.08, 62.5);
  spedGroup.add(porticoRoofSped, porticoCap, brownCol1, brownCol2);
  addPropBox(23.6, 62.5, 1.2, 1.2);
  addPropBox(29.8, 62.5, 1.2, 1.2);
  addPropBox(32.5, 64.2, 3.2, 4.4); // 外露階梯主體碰撞

  // 中央外露斜向灰石階梯（由治平路爬升至 2F）＋ 上方斜角挑簷雨遮與方柱（照片最搶眼建築結構！）
  for (let s = 0; s < 8; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.72), concreteMat);
    st.position.set(32.5, 0.21 + s * 0.42, 62.4 + s * 0.56);
    st.castShadow = true;
    spedGroup.add(st);
  }
  const stairWallL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 4.8), spedDarkBandMat);
  stairWallL.position.set(33.95, 1.9, 64.8);
  stairWallL.rotation.x = -0.58;
  const stairWallR = stairWallL.clone();
  stairWallR.position.x = 31.05;
  const stairCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.42, 5.4), spedCreamMat);
  stairCanopy.position.set(33.6, 6.9, 65.5);
  stairCanopy.castShadow = true;
  const stairCanopyTrim = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 5.6), spedDarkBandMat);
  stairCanopyTrim.position.set(33.6, 7.18, 65.5);
  const stairPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.8, 0.65), spedTileMat);
  stairPillar.position.set(34.6, 5.0, 64.5);
  spedGroup.add(stairWallL, stairWallR, stairCanopy, stairCanopyTrim, stairPillar);

  // 左側（東側）一樓深褐磁磚低層翼樓、冷氣小窗、突簷側門雨遮與屋頂樓梯間塔樓
  const eastLower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.2, 11.5), spedBrownMat);
  eastLower.position.set(36.3, 2.1, 71.5);
  eastLower.castShadow = true;
  const eastCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.65, 5.5), spedDarkBandMat);
  eastCanopy.position.set(38.8, 4.35, 73.5);
  eastCanopy.castShadow = true;
  const eastWin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.2), spedGlassMat);
  eastWin.position.set(36.3, 2.55, 65.72);
  const eastAc = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.35), wallWhiteMat);
  eastAc.position.set(36.8, 2.35, 65.6);
  // 特教大樓側門（正對東側斜坡頂端平台！）
  const sideDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.4, 2.0), spedDarkBandMat);
  sideDoorFrame.position.set(38.55, 2.6, 74.5);
  const sideDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.15, 1.65), spedGlassMat);
  sideDoorGlass.position.set(38.56, 2.55, 74.5);
  const sideDoorSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.55, 2.3),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('特教大樓 側門', { width: 260, height: 60, bgColor: '#3f3f46', textColor: '#fef3c7', fontSize: 30 })
    })
  );
  sideDoorSign.position.set(38.62, 4.0, 74.5);
  const roofTower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 4.2), spedTileMat);
  roofTower.position.set(35.8, 12.8, 76.5);
  spedGroup.add(eastLower, eastCanopy, eastWin, eastAc, sideDoorFrame, sideDoorGlass, sideDoorSign, roofTower);

  // 特教大樓頂樓・祕密觀景台（西側木棧平台＋透明玻璃護欄＋溫馨暖光串燈＋望遠鏡直望西瀛虹橋與夜間造型煙火！）
  const spedSolar = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.16, 5.2), solarMat);
  spedSolar.position.set(36.0, 11.9, 69.5);
  spedSolar.rotation.x = 0.08;
  const spedRoofSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.35, 0.22),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('特教大樓', { width: 320, height: 76, bgColor: '#334155', textColor: '#f8fafc', borderColor: '#cbd5e1', fontSize: 40 })
    })
  );
  spedRoofSign.position.set(30.5, 12.6, 65.8);
  spedGroup.add(spedSolar, spedRoofSign);

  // 秘密觀景台木棧甲板
  const obsDeck = new THREE.Group();
  const obsY = SPED_ROOFTOP_DECK.y;
  const obsWoodMat = new THREE.MeshStandardMaterial({ color: '#9c6b43', roughness: 0.78 });
  const obsRailGlassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd', transparent: true, opacity: 0.34, roughness: 0.12, metalness: 0.15, side: THREE.DoubleSide
  });
  const obsMetalMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.35 });
  const obsFloor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.14, 16.6), obsWoodMat);
  obsFloor.position.set(28.4, obsY - 0.07, 74.4);
  obsFloor.receiveShadow = true;
  obsDeck.add(obsFloor);

  // 玻璃安全護欄（東西南北四側）
  const rN = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.05, 0.08), obsRailGlassMat);
  rN.position.set(28.4, obsY + 0.52, 66.15);
  const rS = rN.clone(); rS.position.z = 82.65;
  const rW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 16.6), obsRailGlassMat);
  rW.position.set(23.15, obsY + 0.52, 74.4);
  const rE = rW.clone(); rE.position.x = 33.65;
  obsDeck.add(rN, rS, rW, rE);

  // 護欄不鏽鋼頂條與暖黃景觀燈柱（夜間點亮超有氣氛！）
  const obsLampMat = new THREE.MeshStandardMaterial({
    color: '#fef08a', emissive: '#fbbf24', emissiveIntensity: 0.35, roughness: 0.25
  });
  nightLampMaterials.push(obsLampMat);
  for (const [lx, lz] of [[23.25, 66.25], [23.25, 74.4], [23.25, 82.55], [33.55, 66.25], [33.55, 82.55]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.35, 8), obsMetalMat);
    post.position.set(lx, obsY + 1.18, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), obsLampMat);
    bulb.position.set(lx, obsY + 2.42, lz);
    obsDeck.add(post, bulb);
  }
  const obsTopN = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.08, 0.12), obsMetalMat);
  obsTopN.position.set(28.4, obsY + 1.06, 66.15);
  const obsTopS = obsTopN.clone(); obsTopS.position.z = 82.65;
  const obsTopW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 16.6), obsMetalMat);
  obsTopW.position.set(23.15, obsY + 1.06, 74.4);
  const obsTopE = obsTopW.clone(); obsTopE.position.x = 33.65;
  obsDeck.add(obsTopN, obsTopS, obsTopW, obsTopE);

  // 觀景台兩張木頭長椅＋朝向西南方「西瀛虹橋＆煙火」的金屬望遠鏡！
  for (const bz of [70.2, 78.6]) {
    const bSeat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 2.6), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.78 }));
    bSeat.position.set(31.8, obsY + 0.45, bz);
    const bLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.14), obsMetalMat);
    bLeg1.position.set(31.8, obsY + 0.21, bz - 1.0);
    const bLeg2 = bLeg1.clone(); bLeg2.position.z = bz + 1.0;
    obsDeck.add(bSeat, bLeg1, bLeg2);
  }
  const scopeG = new THREE.Group();
  scopeG.position.set(24.3, obsY, 74.4);
  scopeG.rotation.y = 1.90; // 指向西瀛虹橋煙火
  const scPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.32, 8), obsMetalMat);
  scPole.position.y = 0.66;
  const scTube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.68, 10), new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.75, roughness: 0.2 }));
  scTube.rotation.x = Math.PI / 2 - 0.16;
  scTube.position.set(0, 1.38, -0.08);
  scopeG.add(scPole, scTube);
  obsDeck.add(scopeG);

  const obsSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.85, 4.2),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('🎆 祕密觀景台・虹橋花火席', {
        width: 420, height: 84, bgColor: '#1e1b4b', textColor: '#fef08a', borderColor: '#facc15', fontSize: 30
      })
    })
  );
  obsSign.position.set(33.6, obsY + 1.55, 74.4);
  obsDeck.add(obsSign);
  spedGroup.add(obsDeck);

  // 特教大樓左側（東側）可步行無障礙斜坡道（x ∈ [38.5, 42.5], z ∈ [61.5, 78.5]），直達側門並走到底看見沙灘排球場！
  const rampSlopeMat = new THREE.MeshStandardMaterial({ color: '#bfc3c7', roughness: 0.88 });
  const rampAngleUp = Math.atan2(1.4, 12.0);
  const rampLenUp = Math.hypot(12.0, 1.4);
  const rampUpMesh = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.35, rampLenUp), rampSlopeMat);
  rampUpMesh.position.set(40.5, 0.54, 67.5);
  rampUpMesh.rotation.x = -rampAngleUp;
  rampUpMesh.receiveShadow = true;
  const rampLanding = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.5, 2.2), rampSlopeMat);
  rampLanding.position.set(40.5, 0.65, 74.5);
  rampLanding.receiveShadow = true;
  const rampAngleDown = Math.atan2(1.4, 3.0);
  const rampLenDown = Math.hypot(3.0, 1.4);
  const rampDownMesh = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.35, rampLenDown), rampSlopeMat);
  rampDownMesh.position.set(40.5, 0.54, 77.0);
  rampDownMesh.rotation.x = rampAngleDown;
  rampDownMesh.receiveShadow = true;
  // 斜坡兩側白色磁磚矮護牆＋角落紅色警示燈＋路口雙面橘框圓形反射鏡！
  const rampWallE = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.35, 15.2), wallWhiteMat);
  rampWallE.position.set(42.45, 0.72, 69.2);
  rampWallE.castShadow = true;
  const rampPostW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.55), spedDarkBandMat);
  rampPostW.position.set(38.55, 0.68, 61.8);
  const redBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: new THREE.Color('#ef4444'), emissiveIntensity: 0.6 })
  );
  redBeacon.position.set(38.55, 1.48, 61.8);
  spedGroup.add(rampUpMesh, rampLanding, rampDownMesh, rampWallE, rampPostW, redBeacon);

  // 實拍照片超醒目路角雙面橘色反射鏡（黃黑斜紋鐵桿）
  const mirrorPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.07, 3.1, 8),
    new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.5 })
  );
  mirrorPole.position.set(42.85, 1.55, 61.4);
  const mirrorRimMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 });
  const mirrorFaceMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.9, roughness: 0.1 });
  for (const my of [2.15, 2.9]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16), mirrorRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(42.85, my, 61.34);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 16), mirrorFaceMat);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(42.85, my, 61.33);
    spedGroup.add(rim, glass);
  }
  spedGroup.add(mirrorPole);
  campusGroup.add(spedGroup);
  addPropBox(38.55, 61.8, 0.6, 0.6);
  addPropCircle(42.85, 61.4, 0.22);

  // === 相對論公園（特教大樓東側 x ∈ [43, 77], z ∈ [62, 88]，西南角緊鄰斜坡底即為沙灘排球場！）===
  const parkGroup = new THREE.Group();
  const parkLawn = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), grassMat);
  parkLawn.rotation.x = -Math.PI / 2;
  parkLawn.position.set(60, 0.05, 75);
  parkLawn.receiveShadow = true;
  parkGroup.add(parkLawn);

  // 曲線米灰地磚步道（沿公園東北側與中央繞行，與沙灘排球場無縫銜接）
  const pathMat = new THREE.MeshStandardMaterial({ color: '#d6cfc2', roughness: 0.85 });
  const pathNS = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 24), pathMat);
  pathNS.rotation.x = -Math.PI / 2;
  pathNS.position.set(62, 0.07, 75);
  const pathEW = new THREE.Mesh(new THREE.PlaneGeometry(31, 3.0), pathMat);
  pathEW.rotation.x = -Math.PI / 2;
  pathEW.position.set(60, 0.07, 70);
  const pathPlaza = new THREE.Mesh(new THREE.CircleGeometry(4.8, 20), pathMat);
  pathPlaza.rotation.x = -Math.PI / 2;
  pathPlaza.position.set(63, 0.08, 71);
  parkGroup.add(pathNS, pathEW, pathPlaza);

  // 沙灘排球場（緊鄰特教大樓左後方、斜坡走到底即可看見，座落在相對論公園西南側 x ∈ [43.5, 57.5], z ∈ [74.5, 86.5]！）
  const bvGroup = new THREE.Group();
  const bvBorder = new THREE.Mesh(
    new THREE.BoxGeometry(14.8, 0.22, 12.6),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 })
  );
  bvBorder.position.set(50.5, 0.11, 80.5);
  const bvSand = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 11.8), sandMat);
  bvSand.rotation.x = -Math.PI / 2;
  bvSand.position.set(50.5, 0.23, 80.5);
  bvSand.receiveShadow = true;
  bvGroup.add(bvBorder, bvSand);

  // 白色球場邊線與中央沙排球網
  const bvLineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const bvTop = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 0.12), bvLineMat);
  bvTop.rotation.x = -Math.PI / 2;
  bvTop.position.set(50.5, 0.24, 76.2);
  const bvBot = bvTop.clone(); bvBot.position.z = 84.8;
  const bvLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 8.7), bvLineMat);
  bvLeft.rotation.x = -Math.PI / 2;
  bvLeft.position.set(44.7, 0.24, 80.5);
  const bvRight = bvLeft.clone(); bvRight.position.x = 56.3;
  bvGroup.add(bvTop, bvBot, bvLeft, bvRight);

  const bvPoleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.4 });
  for (const pz of [75.8, 85.2]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 8), bvPoleMat);
    p.position.set(50.5, 1.35, pz);
    bvGroup.add(p);
  }
  const bvNet = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 1.05),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', wireframe: true })
  );
  bvNet.rotation.y = Math.PI / 2;
  bvNet.position.set(50.5, 2.05, 80.5);
  bvGroup.add(bvNet);

  // 實拍照片左後方高挑深色鋼骨防護圍網柱（北、南、東三側，留西側靠近斜坡口開放視野）
  const meshFenceMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide
  });
  for (let fx = 43.4; fx <= 57.6; fx += 3.55) {
    for (const fz of [74.3, 86.7]) {
      const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 6), bvPoleMat);
      fp.position.set(fx, 1.8, fz);
      bvGroup.add(fp);
    }
  }
  const bvFenceN = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 3.4), meshFenceMat);
  bvFenceN.position.set(50.5, 1.8, 74.3);
  const bvFenceS = bvFenceN.clone(); bvFenceS.position.z = 86.7;
  const bvFenceE = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 3.4), meshFenceMat);
  bvFenceE.rotation.y = Math.PI / 2;
  bvFenceE.position.set(57.7, 1.8, 80.5);
  const bvSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.72, 0.14),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('沙灘排球場', { width: 280, height: 64, bgColor: '#0369a1', textColor: '#fef08a', fontSize: 34 })
    })
  );
  bvSign.position.set(47.2, 2.9, 74.25);
  bvGroup.add(bvFenceN, bvFenceS, bvFenceE, bvSign);
  parkGroup.add(bvGroup);
  addPropBox(50.5, 80.5, 0.32, 10.8); // 沙灘排球場中央球網與兩端立柱碰撞

  // 街景標誌 1：東北角（治平路＆民族路轉角）洗石子波浪螺旋矮牆＋紅馬賽克磚飾條！
  const pebbleMat = new THREE.MeshStandardMaterial({ map: createPebbleMosaicTexture(), roughness: 0.88 });
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85 + Math.sin(i * 0.9) * 0.35, 0.55), pebbleMat);
    const angle = (i / 5) * (Math.PI * 0.55);
    seg.position.set(74.8 - Math.cos(angle) * 5.2, 0.55, 63.2 + Math.sin(angle) * 5.2);
    seg.rotation.y = angle + Math.PI / 4;
    seg.castShadow = true;
    parkGroup.add(seg);
  }
  const parkSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.0, 0.25),
    new THREE.MeshStandardMaterial({
      map: createSignTexture('相對論公園', { width: 320, height: 84, bgColor: '#166534', fontSize: 40 })
    })
  );
  parkSign.position.set(72.5, 1.85, 64.5);
  parkSign.rotation.y = Math.PI / 4;
  parkGroup.add(parkSign);

  // 街景標誌 2：公園草地上的鮮紅色抽象雕塑！
  const redSculptMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.2 });
  const sculptGroup = new THREE.Group();
  sculptGroup.position.set(67.5, 0, 79);
  const sBase = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.45, 12), concreteMat);
  sBase.position.y = 0.22;
  const sLoop1 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.22, 10, 24), redSculptMat);
  sLoop1.position.y = 2.0;
  sLoop1.rotation.y = 0.4;
  const sLoop2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.18, 10, 24), redSculptMat);
  sLoop2.position.set(0.35, 2.75, 0.15);
  sLoop2.rotation.set(0.6, 1.1, 0.3);
  sculptGroup.add(sBase, sLoop1, sLoop2);
  parkGroup.add(sculptGroup);
  addPropCircle(67.5, 79, 1.85);

  // 公園木頭長椅（附實體碰撞不可穿過）
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 });
  for (const [bx, bz, ry] of [[54, 67, 0], [66, 68, Math.PI], [61, 82, 0]]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.7), benchWoodMat);
    bench.position.set(bx, 0.35, bz);
    bench.rotation.y = ry;
    bench.castShadow = true;
    parkGroup.add(bench);
    addPropBox(bx, bz, 2.25, 0.78);
  }

  campusGroup.add(parkGroup);

  // =========================================================================
  // 9. 全校植栽：老榕樹、海堤防風小葉南洋杉
  // =========================================================================
  // 相對論公園老榕樹（避開西南角沙灘排球場）
  addBanyanTree(49, 67, 1.1, true);
  addBanyanTree(71, 72, 1.25, true);
  addBanyanTree(62, 85, 1.05, true);
  addBanyanTree(71, 83, 1.1, true);

  // 警衛室左前方大樹與敬業樓周邊濃密榕樹（保留 x=-20.5 連通走廊完全暢通）
  addBanyanTree(-15.5, 41.5, 1.15, true);
  addBanyanTree(-25.2, 43.5, 1.0, false);
  addBanyanTree(-15.8, 22.2, 0.95, false);
  addBanyanTree(38, 39, 1.0, false);
  addBanyanTree(43, 18, 0.95, false);
  addBanyanTree(43, -18, 0.95, false);
  addBanyanTree(-18, -22, 0.95, false);
  addBanyanTree(28, -22, 0.95, false);

  // 游泳池四周小葉南洋杉（街景特色）
  for (let x = -44; x <= 6; x += 10) {
    addNorfolkPine(x, 87.5, 1.15);
  }
  addNorfolkPine(-47.5, 68, 1.2);
  addNorfolkPine(-47.5, 78, 1.25);

  // 操場西北三角形斜邊海堤防風林（小葉南洋杉沿斜向圍牆排列，還原實拍照片 1！）與西側工廠海堤
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    const px = -49 + t * 70;   // -49 → +21
    const pz = -56 - t * 41.5; // -56 → -97.5
    addNorfolkPine(px, pz, 1.05);
  }
  for (let z = -48; z <= 46; z += 15) {
    addNorfolkPine(-93.2, z, 1.0);
  }

  // =========================================================================
  // 10. 景點互動光圈標記（方便玩家一眼看到可按 E 了解的特色景點）
  // =========================================================================
  const beaconMatBase = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide
  });
  for (const lm of LANDMARKS) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.1, 24),
      beaconMatBase.clone()
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(lm.x, getGroundHeight(lm.x, lm.z) + 0.12, lm.z);
    campusGroup.add(ring);
    landmarkBeacons.set(lm.id, ring);
  }

  const _targetSeaColor = new THREE.Color('#0c7792');
  const _nightSeaColor = new THREE.Color('#0b1f38');
  let _waveAccum = 0;

  // 每幀動態更新（海浪起伏、旗幟飄動、雷達旋轉、景點光環脈動）
  function updateCampusAnimations(elapsed, dt, weatherState, nightFactor, isLite = false) {
    // 1. 澎湖海面即時波浪（隨風速調整浪高與頻率；流暢模式以 10Hz 節流更新大幅減輕舊平板負擔）
    const windFactor = Math.min(2.4, Math.max(0.5, (weatherState.windSpeed || 15) / 14));
    _waveAccum += dt;
    const shouldUpdateVerts = !isLite || _waveAccum >= 0.1;
    if (shouldUpdateVerts) {
      _waveAccum = 0;
      for (let i = 0; i < oceanPosAttr.count; i++) {
        const ox = oceanPosAttr.getX(i);
        const oy = oceanPosAttr.getY(i);
        const wave =
          Math.sin(ox * 0.045 + elapsed * 1.4 * windFactor) * 0.35 * windFactor +
          Math.cos(oy * 0.05 + elapsed * 1.1 * windFactor) * 0.28 * windFactor;
        oceanPosAttr.setZ(i, oceanBaseZ[i] + wave);
      }
      oceanPosAttr.needsUpdate = true;
    }

    // 依天氣與日夜調整海色（複用預配置物件避免每幀產生垃圾記憶體）
    _targetSeaColor.set('#0c7792');
    if (weatherState.mode === 'sunny') _targetSeaColor.set('#0284c7');
    else if (weatherState.mode === 'overcast') _targetSeaColor.set('#3b5d6d');
    else if (weatherState.mode === 'rainy') _targetSeaColor.set('#274152');
    if (nightFactor > 0.35) {
      _targetSeaColor.lerp(_nightSeaColor, nightFactor * 0.85);
    }
    oceanMat.color.lerp(_targetSeaColor, Math.min(1, dt * 2.5));

    // 2. 旗幟、航海科雷達旋轉
    for (const item of animatedObjects) {
      if (item.type === 'radar') {
        item.mesh.rotation.y += dt * 1.4;
      } else if (item.type === 'flag' && shouldUpdateVerts) {
        const pos = item.geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const fx = pos.getX(i); // 0 在旗桿處，2.4 在旗尾
          const fy = pos.getY(i);
          const ratio = fx / 2.4;
          const waveZ = Math.sin(fx * 2.8 - elapsed * 4.2 * windFactor + fy * 0.6) * 0.22 * ratio;
          pos.setZ(i, waveZ);
        }
        pos.needsUpdate = true;
      }
    }

    // 3. 夜間建築窗戶亮燈、街燈與西瀛虹橋七彩霓虹
    for (const m of nightMaterials) {
      m.emissiveIntensity = nightFactor * 0.95;
    }
    for (const lm of nightLampMaterials) {
      lm.emissiveIntensity = 0.05 + nightFactor * 1.4;
    }
    for (const rm of rainbowBridgeMats) {
      rm.emissiveIntensity = 0.45 + nightFactor * 1.9;
    }
    rainbowReflectMat.opacity = 0.16 + nightFactor * 0.72 + Math.sin(elapsed * 2.1) * 0.04;

    // 4. 景點光環輕柔呼吸脈動
    for (const [, ring] of landmarkBeacons) {
      const s = 1 + Math.sin(elapsed * 2.6) * 0.12;
      ring.scale.set(s, s, 1);
    }

    // 5. 隱藏彩蛋禮物盒：未點選前保持蓋緊，點選後盒蓋掀開並浮現內部金色光芒與旋轉小星
    if (washiPadlockGroup && washiPadlockGroup.visible) {
      washiPadlockGroup.rotation.z = Math.sin(elapsed * 2.4) * 0.06;
    }
    for (const gift of hiddenGifts) {
      if (gift.ribbonMat) {
        gift.ribbonMat.emissiveIntensity = gift.opened
          ? 0.48 + Math.sin(elapsed * 4.5) * 0.16
          : (gift.closedEmissive !== undefined
            ? gift.closedEmissive
            : 0.22 + Math.sin(elapsed * 3.0) * 0.14);
      }
      if (gift.lidPivot) {
        const targetRot = gift.opened ? (gift.openAngle ?? -0.82) : 0;
        gift.lidPivot.rotation.x += (targetRot - gift.lidPivot.rotation.x) * Math.min(1, dt * 6.5);
      }
      if (gift.innerGlow) {
        gift.innerGlow.visible = Boolean(gift.opened);
      }
      if (gift.innerStar) {
        gift.innerStar.visible = Boolean(gift.opened);
        if (gift.opened) {
          gift.innerStar.position.y = (gift.starBaseY ?? 0.24) + Math.sin(elapsed * 3.4) * 0.025;
          gift.innerStar.rotation.y += dt * 2.2;
        }
      }
    }
  }

  function markLandmarkVisited(id) {
    const ring = landmarkBeacons.get(id);
    if (ring) {
      ring.material.color.set('#22c55e');
      ring.material.opacity = 0.38;
    }
  }

  // 蒐集所有實體建築、牆體與樓板網格（預先快取世界包圍盒以加速射線過濾），並收集室內 PointLight 與 5F 室內細部家具供舊平板流暢模式動態剔除！
  campusGroup.updateMatrixWorld(true);
  const cameraOccluders = [];
  const indoorPointLights = [];
  const floor5InteriorMeshes = [];
  const _tmpBox = new THREE.Box3();
  const _tmpPos = new THREE.Vector3();

  campusGroup.traverse((obj) => {
    if (obj.isPointLight) {
      obj.getWorldPosition(_tmpPos);
      indoorPointLights.push({
        light: obj,
        baseIntensity: obj.intensity,
        x: _tmpPos.x,
        y: _tmpPos.y,
        z: _tmpPos.z
      });
      return;
    }
    if (!obj.isMesh || obj.isInstancedMesh) return;
    obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (!bb) return;

    // 收集 5F 學習中心與多功能討論室內部細部家具（人在 1F~3F 時完全看不到，自動隱藏大幅砍減 Draw Calls！）
    _tmpBox.setFromObject(obj);
    if (
      _tmpBox.min.y >= 14.55 &&
      _tmpBox.max.y <= 18.18 &&
      _tmpBox.min.x >= -7.92 &&
      _tmpBox.max.x <= 16.62 &&
      _tmpBox.min.z >= -37.72 &&
      _tmpBox.max.z <= -28.25
    ) {
      floor5InteriorMeshes.push(obj);
    }

    const gType = obj.geometry?.type;
    if (gType === 'PlaneGeometry' || gType === 'RingGeometry' || gType === 'CircleGeometry' || gType === 'ShapeGeometry') return;
    if (obj === oceanMesh || obj === flagMesh || obj === rainbowReflectPlane) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (mat && mat.transparent && (mat.opacity ?? 1) < 0.7) return;
    // 只納入具備一定實體體積的建築、樓板、雨遮與圍牆（排除細長走廊立柱、支撐柱、燈泡、扶手與水龍頭，避免第三人稱經過柱子時畫面突然放大！）
    const sx = (bb.max.x - bb.min.x) * Math.abs(obj.scale.x);
    const sy = (bb.max.y - bb.min.y) * Math.abs(obj.scale.y);
    const sz = (bb.max.z - bb.min.z) * Math.abs(obj.scale.z);
    if (Math.max(sx, sz) < 0.9) return;
    if (Math.max(sx, sy, sz) >= 1.8 && (sx * sy + sy * sz + sx * sz) >= 2.2) {
      obj.userData._worldBox = _tmpBox.clone();
      cameraOccluders.push(obj);
    }
  });

  let _last5FVisible = true;
  let _isLiteMode = false;
  function setPerformanceMode(isLite) {
    _isLiteMode = Boolean(isLite);
    for (const item of indoorPointLights) {
      // 流暢模式全面關閉動態 PointLight，徹底消除行動端 PBR 多光源著色器開銷！
      item.light.visible = !_isLiteMode;
    }
  }

  function updateInteriorVisibility(playerFloor, playerPos) {
    // 僅在接近 5F（4F~5F 或電梯往高樓移動中）顯示 5F 兩間室內教室數百個細部家具
    const show5F = playerFloor >= 4 || (playerPos && playerPos.y >= 10.5);
    if (show5F !== _last5FVisible) {
      _last5FVisible = show5F;
      for (let i = 0; i < floor5InteriorMeshes.length; i++) {
        floor5InteriorMeshes[i].visible = show5F;
      }
    }
    // 高畫質模式下也僅開啟距離玩家 30m 內的 PointLight，避免遠處室內燈白耗算力
    if (!_isLiteMode && playerPos) {
      for (let i = 0; i < indoorPointLights.length; i++) {
        const it = indoorPointLights[i];
        const dx = it.x - playerPos.x;
        const dy = it.y - (playerPos.y + 1.5);
        const dz = it.z - playerPos.z;
        it.light.visible = (dx * dx + dy * dy + dz * dz) <= 900;
      }
    }
  }

  return {
    campusGroup,
    cameraOccluders,
    propColliders,
    propCircleColliders,
    elevatorRig,
    discussionDoorPivot,
    resourceWestDoorPivot,
    resourceEastDoorPivot,
    washiDoorLPivot,
    washiDoorRPivot,
    washiPadlockGroup,
    washiLockMeshes,
    hiddenGifts,
    setPerformanceMode,
    updateInteriorVisibility,
    updateCampusAnimations,
    markLandmarkVisited
  };
}
