import * as THREE from "three";

export function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** XZ平面での距離 */
export function distXZ(a: THREE.Vector3, b: THREE.Vector3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

/** XZ平面での正規化方向ベクトル(aからbへ)。同一点なら(1,0)を返す。 */
export function dirXZ(
  from: THREE.Vector3,
  to: THREE.Vector3
): { x: number; z: number } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const len = Math.sqrt(dx * dx + dz * dz);
  if (len < 1e-6) return { x: 1, z: 0 };
  return { x: dx / len, z: dz / len };
}

/** フレームレート非依存の指数lerp係数 */
export function damp(lambda: number, dt: number): number {
  return 1 - Math.exp(-lambda * dt);
}

/** アリーナ内のランダム地点（中心マージン付き） */
export function randomArenaPoint(
  half: number,
  edgeMargin: number,
  centerClear = 0
): { x: number; z: number } {
  for (let i = 0; i < 30; i++) {
    const x = rand(-half + edgeMargin, half - edgeMargin);
    const z = rand(-half + edgeMargin, half - edgeMargin);
    if (Math.sqrt(x * x + z * z) >= centerClear) return { x, z };
  }
  return { x: half - edgeMargin, z: half - edgeMargin };
}
