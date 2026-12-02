// VOLT BREAKER // PRISM ARENA — Deterministic PRNG, 2D Vector Geometry & Collision Math
// Provides Mulberry32 seeded randomness, swept segment/circle intersections for Phase-Dash
// tether severing, graze annulus evaluation, and nearest-threat spatial queries.

export class SeededRng {
  constructor(seed = 1337) {
    this.initialSeed = seed >>> 0;
    this.state = this.initialSeed || 0x9e3779b9;
  }

  reset(seed = this.initialSeed) {
    this.initialSeed = seed >>> 0;
    this.state = this.initialSeed || 0x9e3779b9;
  }

  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + (max - min) * this.next();
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  chance(probability) {
    return this.next() < probability;
  }

  angle() {
    return this.next() * Math.PI * 2;
  }

  pick(list) {
    if (!list || list.length === 0) return null;
    return list[Math.floor(this.next() * list.length)];
  }

  signed() {
    return this.next() * 2 - 1;
  }
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function distSq(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function angleBetween(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

export function wrapAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiff(from, to) {
  return wrapAngle(to - from);
}

export function normalizeVec(x, y) {
  const len = Math.hypot(x, y);
  if (len < 1e-6) return { x: 1, y: 0, len: 0 };
  return { x: x / len, y: y / len, len };
}

export function rotateVec(x, y, rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return { x: x * c - y * s, y: x * s + y * c };
}

export function circleHitsCircle(ax, ay, ar, bx, by, br) {
  const r = ar + br;
  return distSq(ax, ay, bx, by) <= r * r;
}

export function pointToSegmentClosest(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq < 1e-6) {
    return { x: ax, y: ay, t: 0, distSq: distSq(px, py, ax, ay) };
  }
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / abLenSq, 0, 1);
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return { x: cx, y: cy, t, distSq: distSq(px, py, cx, cy) };
}

export function segmentHitsCircle(ax, ay, bx, by, cx, cy, r) {
  const closest = pointToSegmentClosest(cx, cy, ax, ay, bx, by);
  return closest.distSq <= r * r;
}

export function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const rX = bx - ax;
  const rY = by - ay;
  const sX = dx - cx;
  const sY = dy - cy;
  const denom = rX * sY - rY * sX;
  const qpx = cx - ax;
  const qpy = cy - ay;

  if (Math.abs(denom) < 1e-6) {
    return false;
  }
  const t = (qpx * sY - qpy * sX) / denom;
  const u = (qpx * rY - qpy * rX) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { x: ax + t * rX, y: ay + t * rY, t, u };
  }
  return false;
}

export function sweptDashHitsSegment(prevX, prevY, currX, currY, segAx, segAy, segBx, segBy, padding = 18) {
  const hit = segmentsIntersect(prevX, prevY, currX, currY, segAx, segAy, segBx, segBy);
  if (hit) return hit;
  const c1 = pointToSegmentClosest(currX, currY, segAx, segAy, segBx, segBy);
  if (c1.distSq <= padding * padding) {
    return { x: c1.x, y: c1.y, t: 1, u: c1.t };
  }
  const midX = (prevX + currX) * 0.5;
  const midY = (prevY + currY) * 0.5;
  const c2 = pointToSegmentClosest(midX, midY, segAx, segAy, segBx, segBy);
  if (c2.distSq <= padding * padding) {
    return { x: c2.x, y: c2.y, t: 0.5, u: c2.t };
  }
  return null;
}

export function checkGrazeAnnulus(px, py, coreR, grazeR, hx, hy, hr) {
  const d = Math.hypot(hx - px, hy - py);
  const lethalDist = coreR + hr;
  const grazeDist = grazeR + hr;
  if (d <= lethalDist) {
    return { hit: true, grazed: false, distance: d };
  }
  if (d <= grazeDist) {
    return { hit: false, grazed: true, distance: d };
  }
  return { hit: false, grazed: false, distance: d };
}

export function rayIntersectsArena(ox, oy, dx, dy, bounds) {
  const dir = normalizeVec(dx, dy);
  let bestT = Infinity;

  if (Math.abs(dir.x) > 1e-6) {
    const tx1 = (bounds.left - ox) / dir.x;
    const tx2 = (bounds.right - ox) / dir.x;
    if (tx1 > 0 && tx1 < bestT) bestT = tx1;
    if (tx2 > 0 && tx2 < bestT) bestT = tx2;
  }
  if (Math.abs(dir.y) > 1e-6) {
    const ty1 = (bounds.top - oy) / dir.y;
    const ty2 = (bounds.bottom - oy) / dir.y;
    if (ty1 > 0 && ty1 < bestT) bestT = ty1;
    if (ty2 > 0 && ty2 < bestT) bestT = ty2;
  }

  if (!Number.isFinite(bestT)) {
    return { x: ox + dir.x * 1400, y: oy + dir.y * 1400, dist: 1400 };
  }
  return {
    x: ox + dir.x * bestT,
    y: oy + dir.y * bestT,
    dist: bestT,
  };
}

export class ArenaBounds {
  constructor(width, height, inset) {
    this.width = width;
    this.height = height;
    this.inset = inset;
    this.left = inset;
    this.right = width - inset;
    this.top = inset;
    this.bottom = height - inset;
    this.centerX = width * 0.5;
    this.centerY = height * 0.5;
  }

  clampEntity(entity, pad = 0) {
    const minX = this.left + pad;
    const maxX = this.right - pad;
    const minY = this.top + pad;
    const maxY = this.bottom - pad;
    let bounced = false;

    if (entity.x < minX) {
      entity.x = minX;
      bounced = true;
    } else if (entity.x > maxX) {
      entity.x = maxX;
      bounced = true;
    }
    if (entity.y < minY) {
      entity.y = minY;
      bounced = true;
    } else if (entity.y > maxY) {
      entity.y = maxY;
      bounced = true;
    }
    return bounced;
  }

  bounceEntity(entity, pad = 0, restitution = 0.92) {
    const minX = this.left + pad;
    const maxX = this.right - pad;
    const minY = this.top + pad;
    const maxY = this.bottom - pad;
    let bounced = false;

    if (entity.x < minX) {
      entity.x = minX;
      entity.vx = Math.abs(entity.vx) * restitution;
      bounced = true;
    } else if (entity.x > maxX) {
      entity.x = maxX;
      entity.vx = -Math.abs(entity.vx) * restitution;
      bounced = true;
    }
    if (entity.y < minY) {
      entity.y = minY;
      entity.vy = Math.abs(entity.vy) * restitution;
      bounced = true;
    } else if (entity.y > maxY) {
      entity.y = maxY;
      entity.vy = -Math.abs(entity.vy) * restitution;
      bounced = true;
    }
    return bounced;
  }

  isOutOfBounds(x, y, margin = 40) {
    return (
      x < this.left - margin ||
      x > this.right + margin ||
      y < this.top - margin ||
      y > this.bottom + margin
    );
  }

  ensureSafeSpawn(x, y, playerX, playerY, minPlayerDist = 170) {
    let sx = clamp(x, this.left + 38, this.right - 38);
    let sy = clamp(y, this.top + 38, this.bottom - 38);
    const d = Math.hypot(sx - playerX, sy - playerY);
    if (d < minPlayerDist) {
      const ang = d > 1 ? Math.atan2(sy - playerY, sx - playerX) : Math.atan2(this.centerY - playerY, this.centerX - playerX);
      sx = clamp(playerX + Math.cos(ang) * minPlayerDist, this.left + 38, this.right - 38);
      sy = clamp(playerY + Math.sin(ang) * minPlayerDist, this.top + 38, this.bottom - 38);
    }
    return { x: sx, y: sy };
  }
}

export function findNearestThreat(player, enemies, enemyBullets, boss) {
  let best = null;
  let bestScore = Infinity;

  for (let i = 0; i < enemyBullets.length; i++) {
    const b = enemyBullets[i];
    const d = Math.hypot(b.x - player.x, b.y - player.y) - b.radius;
    const approaching = (b.x - player.x) * b.vx + (b.y - player.y) * b.vy < 0;
    const weighted = approaching ? d * 0.72 : d * 1.25;
    if (weighted < bestScore) {
      bestScore = weighted;
      best = { kind: 'bullet', x: b.x, y: b.y, dist: Math.max(0, d), urgent: d < 120 };
    }
  }

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e.alive) continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y) - e.radius;
    const urgencyMult = e.state === 'charging' || e.state === 'telegraph' ? 0.65 : 1.0;
    const weighted = d * urgencyMult;
    if (weighted < bestScore) {
      bestScore = weighted;
      best = { kind: 'enemy', x: e.x, y: e.y, dist: Math.max(0, d), urgent: d < 145 };
    }
  }

  if (boss && boss.alive) {
    const d = Math.hypot(boss.x - player.x, boss.y - player.y) - boss.radius;
    if (d * 0.9 < bestScore) {
      best = { kind: 'boss', x: boss.x, y: boss.y, dist: Math.max(0, d), urgent: d < 180 };
    }
  }

  return best;
}
