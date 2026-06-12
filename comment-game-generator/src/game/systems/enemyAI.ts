import * as THREE from "three";
import type { Obstacle } from "./collision";
import { clampToArena, resolveObstacleCollision } from "./collision";
import { dirXZ } from "./gameMath";

/**
 * 追跡AIの1ステップ。
 * - プレイヤー方向へ移動
 * - 障害物の手前では回り込みベクトルを混ぜて自然に避ける
 * - 他の敵と重ならないよう分離
 * - 押し出し後も詰まっていたら時間ベースの揺らぎで脱出する
 */
export function chaseStep(
  enemyPos: THREE.Vector3,
  playerPos: THREE.Vector3,
  speed: number,
  dt: number,
  obstacles: Obstacle[],
  others: THREE.Vector3[],
  selfIndex: number,
  arenaHalf: number,
  enemyRadius: number,
  timeSec: number
): void {
  const dir = dirXZ(enemyPos, playerPos);
  let vx = dir.x;
  let vz = dir.z;

  // 障害物の事前回避: 近い障害物から離れる成分を混ぜる
  for (const o of obstacles) {
    const dx = enemyPos.x - o.x;
    const dz = enemyPos.z - o.z;
    const range = Math.max(o.w, o.d) / 2 + enemyRadius + 1.4;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < range && dist > 1e-4) {
      const push = (range - dist) / range;
      vx += (dx / dist) * push * 1.6;
      vz += (dz / dist) * push * 1.6;
    }
  }

  // 他の敵との分離
  for (let i = 0; i < others.length; i++) {
    if (i === selfIndex) continue;
    const dx = enemyPos.x - others[i].x;
    const dz = enemyPos.z - others[i].z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const minDist = enemyRadius * 2.2;
    if (dist < minDist && dist > 1e-4) {
      const push = (minDist - dist) / minDist;
      vx += (dx / dist) * push * 1.2;
      vz += (dz / dist) * push * 1.2;
    }
  }

  const len = Math.sqrt(vx * vx + vz * vz);
  if (len > 1e-4) {
    vx /= len;
    vz /= len;
  }

  const before = enemyPos.clone();
  enemyPos.x += vx * speed * dt;
  enemyPos.z += vz * speed * dt;

  resolveObstacleCollision(enemyPos, enemyRadius, obstacles);
  clampToArena(enemyPos, arenaHalf, enemyRadius);

  // 詰まり検出: ほとんど動けていなければ接線方向に揺らして脱出
  const moved = before.distanceTo(enemyPos);
  if (moved < speed * dt * 0.25) {
    const wiggle = Math.sin(timeSec * 5 + selfIndex * 2.1) > 0 ? 1 : -1;
    enemyPos.x += -dir.z * wiggle * speed * dt * 0.9;
    enemyPos.z += dir.x * wiggle * speed * dt * 0.9;
    resolveObstacleCollision(enemyPos, enemyRadius, obstacles);
    clampToArena(enemyPos, arenaHalf, enemyRadius);
  }
}
