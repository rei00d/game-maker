import * as THREE from "three";
import { damp } from "./gameMath";

export interface FollowCameraOptions {
  height: number;
  distance: number;
  lookHeight: number;
  stiffness: number;
}

export const DEFAULT_FOLLOW: FollowCameraOptions = {
  height: 11,
  distance: 10,
  lookHeight: 0.6,
  stiffness: 6,
};

const desired = new THREE.Vector3();

/** プレイヤーの少し後ろ上空から追従するカメラ */
export function updateFollowCamera(
  camera: THREE.Camera,
  target: THREE.Vector3,
  dt: number,
  opts: FollowCameraOptions = DEFAULT_FOLLOW
): void {
  desired.set(target.x, target.y + opts.height, target.z + opts.distance);
  camera.position.lerp(desired, damp(opts.stiffness, dt));
  camera.lookAt(target.x, opts.lookHeight, target.z);
}
