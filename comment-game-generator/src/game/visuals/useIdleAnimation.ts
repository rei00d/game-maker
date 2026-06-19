import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { VisualAnimationStyle } from "../../types/visualSpec";

/**
 * animationStyleに応じた待機アニメ。
 * プリミティブアバターと外部モデルアバターの両方で共有する。
 */
export function useIdleAnimation(
  ref: React.MutableRefObject<THREE.Group | null>,
  style: VisualAnimationStyle,
  enabled: boolean,
  phase: number
): void {
  useFrame((state) => {
    if (!enabled) return;
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime + phase;
    switch (style) {
      case "bounce":
        g.position.y = Math.abs(Math.sin(t * 4)) * 0.09;
        break;
      case "wobble":
        g.scale.set(
          1 + Math.sin(t * 5) * 0.06,
          1 - Math.sin(t * 5) * 0.07,
          1 + Math.cos(t * 4.3) * 0.05
        );
        break;
      case "spin":
        g.rotation.y = t * 1.6;
        break;
      case "float":
        g.position.y = 0.08 + Math.sin(t * 2) * 0.07;
        g.rotation.y = Math.sin(t * 0.8) * 0.15;
        break;
      case "stomp":
        g.rotation.z = Math.sin(t * 3.2) * 0.06;
        g.position.y = Math.max(0, Math.sin(t * 6.4)) * 0.03;
        break;
      case "roll":
        g.rotation.x = Math.sin(t * 6) * 0.05;
        g.position.y = Math.abs(Math.sin(t * 6)) * 0.02;
        break;
      case "idle":
      default:
        g.scale.y = 1 + Math.sin(t * 2) * 0.02;
        break;
    }
  });
}
