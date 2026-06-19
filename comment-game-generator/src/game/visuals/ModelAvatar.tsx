import { Component, Suspense, useMemo, useRef, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { VisualSpec } from "../../types/visualSpec";
import { hashString } from "../../utils/textExtract";
import { useIdleAnimation } from "./useIdleAnimation";

/** モデル読み込み失敗(404等)時にプリミティブ生成へフォールバックする */
class ModelErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(err: unknown) {
    console.warn("[CommentGameGenerator] 3Dモデルの読み込みに失敗したためプリミティブ生成にフォールバックします:", err);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function LoadedModel({
  spec,
  size,
  animate,
}: {
  spec: VisualSpec;
  size: number;
  animate: boolean;
}) {
  const { scene } = useGLTF(spec.modelUrl!);
  const seed = useMemo(() => hashString(spec.label || "model"), [spec.label]);
  const animRef = useRef<THREE.Group>(null);
  useIdleAnimation(animRef, spec.animationStyle ?? "idle", animate, (seed % 100) * 0.0628);

  // 身長1に正規化して足元をy=0に接地させる
  const normalized = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = false;
      }
    });
    const box = new THREE.Box3().setFromObject(cloned);
    const dims = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(dims.x, dims.y, dims.z) || 1;
    const s = (1 / maxDim) * (spec.modelScale ?? 1);
    cloned.scale.setScalar(s);
    const box2 = new THREE.Box3().setFromObject(cloned);
    cloned.position.set(
      -(box2.min.x + box2.max.x) / 2,
      -box2.min.y,
      -(box2.min.z + box2.max.z) / 2
    );
    return cloned;
  }, [scene, spec.modelScale]);

  return (
    <group scale={size * (spec.scale || 1)}>
      <group ref={animRef}>
        <primitive object={normalized} />
      </group>
    </group>
  );
}

/**
 * 外部glTF/glbモデルでアバターを描画する。
 * ロード中・ロード失敗時はfallback(プリミティブ生成)を表示するため、
 * モデルファイルが消えていてもゲームは絶対に止まらない。
 */
export function ModelAvatar({
  spec,
  size = 1,
  animate = false,
  fallback,
}: {
  spec: VisualSpec;
  size?: number;
  animate?: boolean;
  fallback: ReactNode;
}) {
  if (!spec.modelUrl) return <>{fallback}</>;
  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedModel spec={spec} size={size} animate={animate} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
