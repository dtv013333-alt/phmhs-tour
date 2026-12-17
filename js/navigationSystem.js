import * as THREE from 'three';
import { NAV_NODES, NAV_EDGES, ELEVATOR_CONFIG, getGroundHeight } from './campusData.js';

export function createNavigationSystem(scene) {
  const nodeMap = new Map(NAV_NODES.map(n => [n.id, n]));
  const adj = new Map();
  for (const n of NAV_NODES) adj.set(n.id, []);
  for (const edgeDef of NAV_EDGES) {
    const [a, b, meta = {}] = edgeDef;
    const na = nodeMap.get(a);
    const nb = nodeMap.get(b);
    if (!na || !nb) continue;
    const dist = meta.weight ?? Math.hypot(na.x - nb.x, na.z - nb.z);
    adj.get(a).push({ id: b, dist, action: meta.action || null });
    adj.get(b).push({ id: a, dist, action: meta.action || null });
  }

  const routeGroup = new THREE.Group();
  scene.add(routeGroup);

  let currentPath = []; // [{ id, x, z, floor, name, tight?, yHint? }]
  let targetName = '';
  let autoWalk = false;
  let autoIdx = 0;

  function getNodeY(node) {
    if (typeof node.yHint === 'number') return node.yHint;
    const fl = node.floor || 1;
    if (fl > 1) return ELEVATOR_CONFIG.floorHeights[fl] ?? 0;
    return getGroundHeight(node.x, node.z);
  }

  function findEdge(idA, idB) {
    const list = adj.get(idA);
    if (!list) return null;
    return list.find(e => e.id === idB) || null;
  }

  function findNearestNodeId(x, z, floor = 1) {
    let bestId = NAV_NODES[0].id;
    let bestDist = Infinity;
    for (const n of NAV_NODES) {
      if ((n.floor || 1) !== floor) continue;
      // 避開選到樓梯中段半層平台當起點
      if (typeof n.yHint === 'number' && n.yHint > 0.3 && n.yHint < 3.4) continue;
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bestDist) {
        bestDist = d;
        bestId = n.id;
      }
    }
    if (bestDist < Infinity) return bestId;
    for (const n of NAV_NODES) {
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bestDist) {
        bestDist = d;
        bestId = n.id;
      }
    }
    return bestId;
  }

  // Dijkstra 多樓層最短大路演算法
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
    if (ids[0] !== startId) return [nodeMap.get(startId), nodeMap.get(endId)].filter(Boolean);
    return ids.map(id => nodeMap.get(id)).filter(Boolean);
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

  function startRoute(startIdOrPos, endId, enableAutoWalk = false, startFloor = 1) {
    clearRoute();
    const startId = typeof startIdOrPos === 'string'
      ? startIdOrPos
      : findNearestNodeId(startIdOrPos.x, startIdOrPos.z, startFloor);

    const path = computePath(startId, endId);
    if (!path || path.length === 0) return [];

    currentPath = path;
    targetName = nodeMap.get(endId)?.name || '目的地';
    autoWalk = enableAutoWalk;
    autoIdx = 0;

    // 分段繪製各樓層發光導引線與流動箭頭（跨電梯段不拉垂直穿透線，於各樓層走廊與樓梯分別顯示！）
    const lineMat = new THREE.LineBasicMaterial({ color: '#38bdf8', linewidth: 3 });
    const dotMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.92 });

    let segPoints = [];
    const flushSegment = () => {
      if (segPoints.length >= 2) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints(segPoints);
        routeGroup.add(new THREE.Line(lineGeo, lineMat));
      }
      segPoints = [];
    };

    for (let i = 0; i < path.length; i++) {
      const node = path[i];
      const pt = new THREE.Vector3(node.x, getNodeY(node) + 0.28, node.z);
      segPoints.push(pt);

      if (i < path.length - 1) {
        const nextNode = path[i + 1];
        const edge = findEdge(node.id, nextNode.id);
        if (edge && edge.action === 'elevator') {
          flushSegment();
          continue;
        }
        const ptNext = new THREE.Vector3(nextNode.x, getNodeY(nextNode) + 0.28, nextNode.z);
        const segLen = pt.distanceTo(ptNext);
        const stepInterval = (node.tight || nextNode.tight) ? 2.6 : 4.0;
        const steps = Math.max(1, Math.floor(segLen / stepInterval));
        const dirAngle = Math.atan2(ptNext.x - pt.x, ptNext.z - pt.z);
        for (let s = 1; s <= steps; s++) {
          const t = s / (steps + 0.2);
          const pos = new THREE.Vector3().lerpVectors(pt, ptNext, t);
          const gy = (node.floor || 1) === 1 && (nextNode.floor || 1) === 1 && typeof node.yHint !== 'number' && typeof nextNode.yHint !== 'number'
            ? getGroundHeight(pos.x, pos.z) + 0.26
            : pos.y;
          const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.66, 4), dotMat);
          arrow.position.set(pos.x, gy, pos.z);
          arrow.rotation.x = Math.PI / 2;
          arrow.rotation.z = -dirAngle;
          arrow.userData.phase = i + t * 2;
          arrow.userData.baseY = gy;
          routeGroup.add(arrow);
        }
      }
    }
    flushSegment();

    // 終點發光柱（依目的地樓層高度擺放）
    const last = path[path.length - 1];
    const lastY = getNodeY(last);
    const beaconH = (last.floor || 1) > 1 ? 3.2 : 16;
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, beaconH, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide
      })
    );
    beacon.position.set(last.x, lastY + beaconH / 2, last.z);
    routeGroup.add(beacon);

    return path;
  }

  // 自動搭乘電梯抵達目標樓層後，將進度推進至該樓層電梯口下一個節點
  function advancePastElevator(arrivedFloor) {
    while (autoIdx < currentPath.length - 1) {
      const wp = currentPath[autoIdx];
      if ((wp.floor || 1) === arrivedFloor) {
        autoIdx++;
        break;
      }
      autoIdx++;
    }
  }

  // 每幀動畫與多樓層自動帶路控制
  function update(dt, elapsed, playerPos, playerFloor, onArrive) {
    if (currentPath.length === 0) return null;

    // 箭頭流動閃爍
    for (const child of routeGroup.children) {
      if (child.userData.phase !== undefined) {
        child.position.y = (child.userData.baseY ?? 0.26) + Math.sin(elapsed * 4.5 - child.userData.phase * 2.5) * 0.08;
      }
    }

    // 檢查是否抵達終點（必須同樓層！）
    const dest = currentPath[currentPath.length - 1];
    const destFloor = dest.floor || 1;
    const arriveRadius = dest.tight ? 1.55 : 2.6;
    const distToEnd = Math.hypot(playerPos.x - dest.x, playerPos.z - dest.z);
    if (playerFloor === destFloor && distToEnd < arriveRadius) {
      const doneName = targetName;
      clearRoute();
      if (onArrive) onArrive(doneName);
      return null;
    }

    if (!autoWalk || autoIdx >= currentPath.length) return null;

    // 若目前節點與前一節點之間為「電梯搭乘段」，立刻觸發自動搭電梯（免詢問！）
    const curWp = currentPath[autoIdx];
    const prevWp = autoIdx > 0 ? currentPath[autoIdx - 1] : null;
    if (prevWp) {
      const edge = findEdge(prevWp.id, curWp.id);
      if (edge && edge.action === 'elevator' && (curWp.floor || 1) !== playerFloor) {
        return {
          action: 'elevator',
          toFloor: curWp.floor || 1,
          autoWalk: true,
          waypoint: curWp
        };
      }
    }

    // 若已抵達目前節點（緊密轉角／樓梯／門框使用較小半徑避免切角撞牆），推進至下一節點
    const reachRadius = curWp.tight ? 0.62 : 1.55;
    const dx = curWp.x - playerPos.x;
    const dz = curWp.z - playerPos.z;
    const d = Math.hypot(dx, dz);
    if (d < reachRadius && autoIdx < currentPath.length - 1) {
      const nextWp = currentPath[autoIdx + 1];
      const nextEdge = findEdge(curWp.id, nextWp.id);
      autoIdx++;
      if (nextEdge && nextEdge.action === 'elevator' && (nextWp.floor || 1) !== playerFloor) {
        return {
          action: 'elevator',
          toFloor: nextWp.floor || 1,
          autoWalk: true,
          waypoint: nextWp
        };
      }
    }

    const activeWp = currentPath[autoIdx];
    const ndx = activeWp.x - playerPos.x;
    const ndz = activeWp.z - playerPos.z;
    const nd = Math.hypot(ndx, ndz) || 1;
    return {
      dirX: ndx / nd,
      dirZ: ndz / nd,
      autoWalk: true,
      waypoint: activeWp
    };
  }

  return {
    startRoute,
    clearRoute,
    advancePastElevator,
    update,
    getPath: () => currentPath,
    getTargetName: () => targetName,
    isAutoWalking: () => autoWalk,
    stopAutoWalk: () => { autoWalk = false; }
  };
}
