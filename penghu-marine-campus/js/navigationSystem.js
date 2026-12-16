import * as THREE from 'three';
import { NAV_NODES, NAV_EDGES, getGroundHeight } from './campusData.js';

export function createNavigationSystem(scene) {
  const nodeMap = new Map(NAV_NODES.map(n => [n.id, n]));
  const adj = new Map();
  for (const n of NAV_NODES) adj.set(n.id, []);
  for (const [a, b] of NAV_EDGES) {
    const na = nodeMap.get(a);
    const nb = nodeMap.get(b);
    if (!na || !nb) continue;
    const dist = Math.hypot(na.x - nb.x, na.z - nb.z);
    adj.get(a).push({ id: b, dist });
    adj.get(b).push({ id: a, dist });
  }

  const routeGroup = new THREE.Group();
  scene.add(routeGroup);

  let currentPath = []; // [{ x, z, name }]
  let targetName = '';
  let autoWalk = false;
  let autoIdx = 0;

  function findNearestNodeId(x, z) {
    let bestId = NAV_NODES[0].id;
    let bestDist = Infinity;
    for (const n of NAV_NODES) {
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bestDist) {
        bestDist = d;
        bestId = n.id;
      }
    }
    return bestId;
  }

  // Dijkstra 最短路徑演算法
  function computePath(startId, endId) {
    const dist = new Map();
    const prev = new Map();
    const unvisited = new Set(NAV_NODES.map(n => n.id));
    for (const id of unvisited) dist.set(id, Infinity);
    dist.set(startId, 0);

    while (unvisited.size > 0) {
      let u = null;
      let minD = Infinity;
      for (const id of unvisited) {
        if (dist.get(id) < minD) {
          minD = dist.get(id);
          u = id;
        }
      }
      if (!u || u === endId || minD === Infinity) break;
      unvisited.delete(u);

      for (const edge of adj.get(u)) {
        if (!unvisited.has(edge.id)) continue;
        const alt = minD + edge.dist;
        if (alt < dist.get(edge.id)) {
          dist.set(edge.id, alt);
          prev.set(edge.id, u);
        }
      }
    }

    const ids = [];
    let cur = endId;
    while (cur) {
      ids.unshift(cur);
      if (cur === startId) break;
      cur = prev.get(cur);
    }
    if (ids[0] !== startId) return [nodeMap.get(startId), nodeMap.get(endId)];
    return ids.map(id => nodeMap.get(id));
  }

  function clearRoute() {
    while (routeGroup.children.length > 0) {
      const c = routeGroup.children.pop();
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
    }
    currentPath = [];
    targetName = '';
    autoWalk = false;
    autoIdx = 0;
  }

  function startRoute(startIdOrPos, endId, enableAutoWalk = false) {
    clearRoute();
    const startId = typeof startIdOrPos === 'string'
      ? startIdOrPos
      : findNearestNodeId(startIdOrPos.x, startIdOrPos.z);

    const path = computePath(startId, endId);
    if (!path || path.length === 0) return [];

    currentPath = path;
    targetName = nodeMap.get(endId)?.name || '目的地';
    autoWalk = enableAutoWalk;
    autoIdx = 0;

    // 繪製地面發光導引線與箭頭光點（自動貼合自強樓樓梯與下層工廠高度）
    const points = path.map(p => new THREE.Vector3(p.x, getGroundHeight(p.x, p.z) + 0.28, p.z));
    if (points.length >= 2) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({ color: '#38bdf8', linewidth: 3 });
      routeGroup.add(new THREE.Line(lineGeo, lineMat));

      // 沿著路徑每 4 公尺放置發光箭頭光點
      const dotMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.9 });
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const segLen = a.distanceTo(b);
        const steps = Math.max(1, Math.floor(segLen / 4));
        const dirAngle = Math.atan2(b.x - a.x, b.z - a.z);
        for (let s = 1; s <= steps; s++) {
          const t = s / (steps + 0.2);
          const pos = new THREE.Vector3().lerpVectors(a, b, t);
          const gy = getGroundHeight(pos.x, pos.z) + 0.26;
          const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 4), dotMat);
          arrow.position.set(pos.x, gy, pos.z);
          arrow.rotation.x = Math.PI / 2;
          arrow.rotation.z = -dirAngle;
          arrow.userData.phase = i + t * 2;
          arrow.userData.baseY = gy;
          routeGroup.add(arrow);
        }
      }
    }

    // 終點發光柱
    const last = path[path.length - 1];
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 16, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide
      })
    );
    beacon.position.set(last.x, getGroundHeight(last.x, last.z) + 8, last.z);
    routeGroup.add(beacon);

    return path;
  }

  // 每幀動畫與自動帶路控制
  function update(dt, elapsed, playerPos, onArrive) {
    if (currentPath.length === 0) return null;

    // 箭頭流動閃爍
    for (const child of routeGroup.children) {
      if (child.userData.phase !== undefined) {
        child.position.y = (child.userData.baseY ?? 0.26) + Math.sin(elapsed * 4.5 - child.userData.phase * 2.5) * 0.08;
      }
    }

    // 檢查是否抵達終點
    const dest = currentPath[currentPath.length - 1];
    const distToEnd = Math.hypot(playerPos.x - dest.x, playerPos.z - dest.z);
    if (distToEnd < 3.0) {
      const doneName = targetName;
      clearRoute();
      if (onArrive) onArrive(doneName);
      return null;
    }

    // 自動走給我看：回傳目標方向向量
    if (autoWalk && autoIdx < currentPath.length) {
      const wp = currentPath[autoIdx];
      const dx = wp.x - playerPos.x;
      const dz = wp.z - playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.0 && autoIdx < currentPath.length - 1) {
        autoIdx++;
      }
      const nextWp = currentPath[autoIdx];
      const ndx = nextWp.x - playerPos.x;
      const ndz = nextWp.z - playerPos.z;
      const nd = Math.hypot(ndx, ndz) || 1;
      return { dirX: ndx / nd, dirZ: ndz / nd, autoWalk: true };
    }

    return null;
  }

  return {
    startRoute,
    clearRoute,
    update,
    getPath: () => currentPath,
    getTargetName: () => targetName,
    isAutoWalking: () => autoWalk,
    stopAutoWalk: () => { autoWalk = false; }
  };
}
