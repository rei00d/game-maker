import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { VisualSpec } from "../../types/visualSpec";
import { VisualAvatar } from "./VisualAvatar";

export interface BossVisualState {
  mode: "normal" | "telegraph" | "stagger";
  phase2: boolean;
}

/**
 * boss-dodgeのボス用アバター。
 * VisualSpecの造形をそのまま保ちながら、状態は半透明オーラで表現する:
 *  - telegraph(予兆): 黄色の点滅オーラ
 *  - stagger(攻撃チャンス): 水色オーラ
 *  - 第二形態: 紫の脈動オーラ(巨大化はテンプレート側のscaleで行う)
 */
export function BossAvatar({
  spec,
  size = 4.6,
  stateRef,
}: {
  spec: VisualSpec;
  size?: number;
  stateRef?: React.MutableRefObject<BossVisualState>;
}) {
  const auraMat = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state) => {
    const m = auraMat.current;
    if (!m) return;
    const st = stateRef?.current ?? { mode: "normal" as const, phase2: false };
    const t = state.clock.elapsedTime;
    if (st.mode === "telegraph") {
      m.color.set("#ffd23f");
      m.opacity = 0.15 + Math.max(0, Math.sin(t * 18)) * 0.3;
    } else if (st.mode === "stagger") {
      m.color.set("#3fd2ff");
      m.opacity = 0.3;
    } else if (st.phase2) {
      m.color.set("#b03cff");
      m.opacity = 0.16 + Math.sin(t * 4) * 0.06;
    } else {
      m.opacity = 0;
    }
  });

  return (
    <group>
      <VisualAvatar spec={spec} size={size} animate mood="angry" />
      <mesh position={[0, size * 0.55, 0]}>
        <sphereGeometry args={[size * 0.64, 24, 24]} />
        <meshBasicMaterial
          ref={auraMat}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}
