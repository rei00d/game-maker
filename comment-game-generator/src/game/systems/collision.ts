import * as THREE from "three";

export interface Obstacle {
  x: number;
  z: number;
  /** X方向の幅 */
  w: number;
  /** Z方向の奥行き */
  d: number;
  h: number;
}

/** 円と円（XZ平面）の当たり判定 */
export function circleHit(
  a: THREE.Vector3,
  b: THREE.Vector3,
  ra: number,
  rb: number
): boolean {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const r = ra + rb;
  return dx * dx + dz * dz < r * r;
}

/** posを障害物AABB群から押し出す（XZ平面の円 vs AABB） */
export function resolveObstacleCollision(
  pos: THREE.Vector3,
  radius: number,
  obstacles: Obstacle[]
): boolean {
  let pushed = false;
  for (const o of obstacles) {
    const hw = o.w / 2 + radius;
    const hd = o.d / 2 + radius;
    const dx = pos.x - o.x;
    const dz = pos.z - o.z;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      const overlapX = hw - Math.abs(dx);
      const overlapZ = hd - Math.abs(dz);
      if (overlapX < overlapZ) {
        pos.x = o.x + Math.sign(dx || 1) * hw;
      } else {
        pos.z = o.z + Math.sign(dz || 1) * hd;
      }
      pushed = true;
    }
  }
  return pushed;
}

/** アリーナの壁内にクランプする */
export function clampToArena(
  pos: THREE.Vector3,
  half: number,
  radius: number
): void {
  const limit = half - radius;
  pos.x = Math.min(limit, Math.max(-limit, pos.x));
  pos.z = Math.min(limit, Math.max(-limit, pos.z));
}

/** 地点が障害物に重なっているか（配置時のチェック用） */
export function pointInsideObstacle(
  x: number,
  z: number,
  margin: number,
  obstacles: Obstacle[]
): boolean {
  for (const o of obstacles) {
    if (
      Math.abs(x - o.x) < o.w / 2 + margin &&
      Math.abs(z - o.z) < o.d / 2 + margin
    ) {
      return true;
    }
  }
  return false;
}
