import type { VisualSpec } from "../../types/visualSpec";
import { VisualAvatar } from "./VisualAvatar";

type ItemKind =
  | "ramen"
  | "sock"
  | "receipt"
  | "egg"
  | "potato"
  | "spoon"
  | "generic";

export function detectItemKind(label: string): ItemKind {
  const l = label ?? "";
  if (/ラーメン|うどん|そば|丼/.test(l)) return "ramen";
  if (/靴下|ソックス/.test(l)) return "sock";
  if (/レシート|チケット|伝票/.test(l)) return "receipt";
  if (/卵|たまご|タマゴ|エッグ/.test(l)) return "egg";
  if (/ポテト|フライ/.test(l)) return "potato";
  if (/スプーン|フォーク|おたま|フライ返し/.test(l)) return "spoon";
  return "generic";
}

function Ramen({ spec }: { spec: VisualSpec }) {
  const bowl = spec.colorPalette?.primary ?? "#d62828";
  const noodle = spec.colorPalette?.secondary ?? "#f6e7b2";
  return (
    <group>
      {/* 丼 */}
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.2, 0.3, 20]} />
        <meshStandardMaterial color={bowl} />
      </mesh>
      {/* 麺の山 */}
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.29, 0.31, 0.08, 20]} />
        <meshStandardMaterial color={noodle} />
      </mesh>
      {/* 麺の線 */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.38, (i - 1) * 0.09]} rotation={[0, i * 0.6, 0]}>
          <boxGeometry args={[0.4, 0.025, 0.035]} />
          <meshStandardMaterial color="#e8cf8e" />
        </mesh>
      ))}
      {/* ナルト */}
      <mesh position={[0.1, 0.39, 0.05]}>
        <cylinderGeometry args={[0.07, 0.07, 0.03, 12]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.1, 0.41, 0.05]}>
        <cylinderGeometry args={[0.03, 0.03, 0.012, 8]} />
        <meshStandardMaterial color="#ff70a6" />
      </mesh>
      {/* 湯気 */}
      <mesh position={[-0.06, 0.56, 0]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <mesh position={[0.05, 0.7, 0.02]}>
        <sphereGeometry args={[0.09, 8, 8]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.28} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Sock({ spec }: { spec: VisualSpec }) {
  const fabric = spec.colorPalette?.primary ?? "#7d8cc4";
  const trim = spec.colorPalette?.secondary ?? "#f1f1f1";
  return (
    <group rotation={[0, 0.4, 0]}>
      {/* 足首部分 */}
      <mesh position={[0, 0.32, -0.02]} castShadow>
        <boxGeometry args={[0.16, 0.3, 0.14]} />
        <meshStandardMaterial color={fabric} />
      </mesh>
      {/* 履き口 */}
      <mesh position={[0, 0.47, -0.02]}>
        <boxGeometry args={[0.18, 0.06, 0.16]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      {/* つま先(L字) */}
      <mesh position={[0, 0.12, 0.1]} castShadow>
        <boxGeometry args={[0.16, 0.14, 0.3]} />
        <meshStandardMaterial color={fabric} />
      </mesh>
      <mesh position={[0, 0.12, 0.23]}>
        <boxGeometry args={[0.17, 0.15, 0.06]} />
        <meshStandardMaterial color={trim} />
      </mesh>
    </group>
  );
}

function Receipt({ spec }: { spec: VisualSpec }) {
  const ink = spec.colorPalette?.secondary ?? "#2b2d42";
  return (
    <group position={[0, 0.26, 0]} rotation={[-0.3, 0.3, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.3, 0.015, 0.48]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.012, -0.15 + i * 0.1]}>
          <boxGeometry args={[i === 3 ? 0.12 : 0.2, 0.006, 0.03]} />
          <meshBasicMaterial color={ink} />
        </mesh>
      ))}
    </group>
  );
}

function Egg({ spec }: { spec: VisualSpec }) {
  const shell = spec.colorPalette?.primary ?? "#fffdf5";
  const yolk = spec.colorPalette?.secondary ?? "#ffd23f";
  return (
    <group>
      <mesh position={[0, 0.3, 0]} scale={[1, 1.3, 1]} castShadow>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color={shell} />
      </mesh>
      {/* 黄身ワンポイント */}
      <mesh position={[0, 0.32, 0.19]}>
        <sphereGeometry args={[0.08, 10, 10]} />
        <meshStandardMaterial color={yolk} />
      </mesh>
    </group>
  );
}

function Potato({ spec }: { spec: VisualSpec }) {
  const fry = spec.colorPalette?.primary ?? "#ffd23f";
  const box = spec.colorPalette?.secondary ?? "#d62828";
  return (
    <group>
      <mesh position={[0, 0.13, 0]} castShadow>
        <boxGeometry args={[0.28, 0.22, 0.17]} />
        <meshStandardMaterial color={box} />
      </mesh>
      {[-0.09, -0.03, 0.03, 0.09].map((x, i) => (
        <mesh key={i} position={[x, 0.32, (i % 2) * 0.04 - 0.02]} rotation={[0, 0, (i - 1.5) * 0.1]}>
          <boxGeometry args={[0.06, 0.3, 0.06]} />
          <meshStandardMaterial color={fry} />
        </mesh>
      ))}
    </group>
  );
}

function Spoon({ spec }: { spec: VisualSpec }) {
  const metal = spec.colorPalette?.primary ?? "#cfd8dc";
  return (
    <group position={[0, 0.28, 0]} rotation={[0, 0, 0.7]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.45, 8]} />
        <meshStandardMaterial color={metal} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.27, 0]} scale={[1, 0.45, 1.4]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshStandardMaterial color={metal} metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

/**
 * collect-and-runの収集アイテム用アバター。
 * item名(spec.label)に応じてラーメン・靴下・レシート・卵・ポテト・スプーンを簡易表現。
 * 該当しない場合はVisualSpecから小さな汎用アバターを作る。
 */
export function ItemAvatar({ spec }: { spec: VisualSpec }) {
  switch (detectItemKind(spec?.label ?? "")) {
    case "ramen":
      return <Ramen spec={spec} />;
    case "sock":
      return <Sock spec={spec} />;
    case "receipt":
      return <Receipt spec={spec} />;
    case "egg":
      return <Egg spec={spec} />;
    case "potato":
      return <Potato spec={spec} />;
    case "spoon":
      return <Spoon spec={spec} />;
    default:
      return <VisualAvatar spec={spec} size={0.8} />;
  }
}
