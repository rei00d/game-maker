import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { VisualSpec } from "../../types/visualSpec";
import { hashString } from "../../utils/textExtract";
import { useIdleAnimation } from "./useIdleAnimation";
import { ModelAvatar } from "./ModelAvatar";
import {
  Antenna,
  ArmsPair,
  Beak,
  Bells,
  Claws,
  ClockFace,
  Eyes,
  FridgeFace,
  Hat,
  Horns,
  LegSet,
  Mouth,
  SauceTop,
  Spikes,
  Stripes,
  Tail,
  Tentacles,
  VendingFace,
  Wheels,
  Wings,
  type FaceMetrics,
} from "./VisualParts";

export interface VisualAvatarProps {
  spec: VisualSpec;
  /** ワールド単位での全体サイズ(およその身長) */
  size?: number;
  /** animationStyleに応じた待機アニメを再生するか */
  animate?: boolean;
  mood?: "angry" | "neutral";
}

const DEFAULT_PALETTE = { primary: "#ff4757", secondary: "#7a1020", accent: "#ffd23f" };

function isTallBox(spec: VisualSpec): boolean {
  return Boolean(spec.parts?.vendingButtons || spec.parts?.buttons);
}

function faceMetricsFor(spec: VisualSpec): FaceMetrics {
  switch (spec.bodyShape) {
    case "box":
      return isTallBox(spec)
        ? { topY: 1.1, frontZ: 0.32, eyeY: 0.86, halfW: 0.37 }
        : { topY: 0.93, frontZ: 0.45, eyeY: 0.62, halfW: 0.43 };
    case "capsule":
      return { topY: 1.12, frontZ: 0.27, eyeY: 0.82, halfW: 0.3 };
    case "cylinder":
      return { topY: 0.8, frontZ: 0.44, eyeY: 0.48, halfW: 0.52 };
    case "stack":
      return { topY: 1.2, frontZ: 0.25, eyeY: 0.95, halfW: 0.4 };
    case "flat":
      return { topY: 0.26, frontZ: 0.37, eyeY: 0.18, halfW: 0.46 };
    case "irregular":
      return { topY: 1.0, frontZ: 0.4, eyeY: 0.62, halfW: 0.45 };
    case "torus":
      return { topY: 1.0, frontZ: 0.2, eyeY: 0.74, halfW: 0.5 };
    case "sphere":
    default:
      return { topY: 1.05, frontZ: 0.42, eyeY: 0.66, halfW: 0.5 };
  }
}

/** bodyShapeに応じた本体メッシュ */
function Body({ spec, seed }: { spec: VisualSpec; seed: number }) {
  const c = spec.colorPalette ?? DEFAULT_PALETTE;
  switch (spec.bodyShape) {
    case "box":
      return isTallBox(spec) ? (
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[0.74, 1.1, 0.6]} />
          <meshStandardMaterial color={c.primary} />
        </mesh>
      ) : (
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[0.86, 0.86, 0.86]} />
          <meshStandardMaterial color={c.primary} />
        </mesh>
      );
    case "capsule":
      return (
        <mesh position={[0, 0.58, 0]} castShadow>
          <capsuleGeometry args={[0.28, 0.46, 6, 14]} />
          <meshStandardMaterial color={c.primary} />
        </mesh>
      );
    case "cylinder":
      return (
        <group>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.52, 0.78, 24]} />
            <meshStandardMaterial color={c.primary} />
          </mesh>
          {/* プリンのカラメルなど、food系円柱には上面キャップを乗せる */}
          {spec.archetype === "food" && (
            <mesh position={[0, 0.78, 0]} castShadow>
              <cylinderGeometry args={[0.3, 0.4, 0.14, 24]} />
              <meshStandardMaterial color={c.secondary} />
            </mesh>
          )}
        </group>
      );
    case "stack":
      return (
        <group>
          <mesh position={[0, 0.38, 0]} castShadow>
            <sphereGeometry args={[0.38, 18, 18]} />
            <meshStandardMaterial color={c.primary} />
          </mesh>
          <mesh position={[0, 0.92, 0]} castShadow>
            <sphereGeometry args={[0.28, 16, 16]} />
            <meshStandardMaterial color={c.primary} />
          </mesh>
        </group>
      );
    case "flat":
      return (
        <mesh position={[0, 0.15, 0]} castShadow>
          <boxGeometry args={[0.9, 0.2, 0.7]} />
          <meshStandardMaterial color={c.primary} />
        </mesh>
      );
    case "torus":
      // 正面向きのリング(ドーナツ・ちくわ・浮き輪系)
      return (
        <mesh position={[0, 0.5, 0]} castShadow>
          <torusGeometry args={[0.32, 0.18, 14, 28]} />
          <meshStandardMaterial color={c.primary} />
        </mesh>
      );
    case "irregular": {
      // seedで決まる3パーツの寄せ集め(雲・謎生物向け)
      const o1 = ((seed % 13) - 6) / 40;
      const o2 = ((seed % 17) - 8) / 40;
      return (
        <group>
          <mesh position={[0, 0.5, 0]} castShadow>
            <sphereGeometry args={[0.4, 14, 14]} />
            <meshStandardMaterial color={c.primary} />
          </mesh>
          <mesh position={[0.3 + o1, 0.42, 0.1]} castShadow>
            <sphereGeometry args={[0.28, 12, 12]} />
            <meshStandardMaterial color={c.primary} />
          </mesh>
          <mesh position={[-0.3 + o2, 0.6, -0.05]} castShadow>
            <sphereGeometry args={[0.3, 12, 12]} />
            <meshStandardMaterial color={c.primary} />
          </mesh>
        </group>
      );
    }
    case "sphere":
    default:
      return (
        <mesh position={[0, 0.55, 0]} castShadow>
          <sphereGeometry args={[0.5, 22, 22]} />
          <meshStandardMaterial color={c.primary} />
        </mesh>
      );
  }
}

/**
 * VisualSpecをプリミティブ形状の組み合わせとして描画する。
 * 足元がy=0、身長がおよそ size になる。
 */
export function ProceduralAvatar({
  spec,
  size = 1,
  animate = false,
  mood = "neutral",
}: VisualAvatarProps) {
  const seed = useMemo(() => hashString(spec?.label || "x"), [spec?.label]);
  const animRef = useRef<THREE.Group>(null);
  useIdleAnimation(
    animRef,
    spec?.animationStyle ?? "idle",
    animate,
    (seed % 100) * 0.0628
  );

  if (!spec) return null;
  const c = spec.colorPalette ?? DEFAULT_PALETTE;
  const p = spec.parts ?? {};
  const face = faceMetricsFor(spec);
  const isVacuum =
    spec.archetype === "machine" && spec.bodyShape === "cylinder" && (p.wheels ?? 0) > 0;

  return (
    <group scale={size * (spec.scale || 1)}>
      <group ref={animRef}>
        <Body spec={spec} seed={seed} />

        {p.eyes && <Eyes face={face} mood={mood} />}
        {p.mouth && <Mouth face={face} mood={mood} />}
        {p.beak && <Beak face={face} />}

        {(p.legs ?? 0) > 0 && <LegSet count={p.legs!} face={face} color={c.secondary} />}

        {/* 腕: 鳥は翼、動物はハサミ、それ以外は普通の腕 */}
        {(p.arms ?? 0) > 0 &&
          (p.beak ? (
            <Wings face={face} color={c.secondary} />
          ) : spec.archetype === "animal" ? (
            <Claws face={face} color={c.primary} />
          ) : (
            <ArmsPair face={face} color={c.secondary} />
          ))}

        {(p.wheels ?? 0) > 0 && <Wheels count={p.wheels!} face={face} />}

        {/* アンテナ: 時計はベルとして描く */}
        {p.clockFace && <ClockFace face={face} secondary={c.secondary} />}
        {p.antenna &&
          (p.clockFace ? (
            <Bells face={face} color={c.accent} />
          ) : (
            <Antenna face={face} color={c.accent} />
          ))}

        {p.vendingButtons && <VendingFace face={face} accent={c.accent} secondary={c.secondary} />}
        {p.buttons && !p.vendingButtons && <FridgeFace face={face} accent={c.accent} />}

        {p.sauceLines && (
          <SauceTop
            face={face}
            secondary={c.secondary}
            accent={c.accent}
            seed={seed}
            toppings={Boolean(p.foodToppings)}
          />
        )}

        {p.stripes && <Stripes face={face} color={c.secondary} />}
        {p.tail && <Tail face={face} color={c.secondary} />}
        {p.hat && <Hat face={face} color={c.accent} />}

        {p.spikes && <Spikes face={face} color={c.accent} />}
        {(p.tentacles ?? 0) > 0 && <Tentacles count={p.tentacles!} color={c.primary} />}
        {p.horns && <Horns face={face} color={c.secondary} />}

        {/* 掃除機: 前方ノズル */}
        {isVacuum && (
          <mesh position={[0, 0.08, face.frontZ + 0.18]} castShadow>
            <boxGeometry args={[0.34, 0.1, 0.3]} />
            <meshStandardMaterial color={c.secondary} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/**
 * アバター描画の入口(ハイブリッド)。
 * spec.modelUrl があれば外部glTFモデルを使い、
 * ロード中・失敗時・未指定時はプリミティブ生成(ProceduralAvatar)を描く。
 */
export function VisualAvatar(props: VisualAvatarProps) {
  if (props.spec?.modelUrl) {
    return (
      <ModelAvatar
        spec={props.spec}
        size={props.size}
        animate={props.animate}
        fallback={<ProceduralAvatar {...props} />}
      />
    );
  }
  return <ProceduralAvatar {...props} />;
}
