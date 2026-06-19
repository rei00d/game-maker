/**
 * VisualSpecのparts群をプリミティブ形状で表現する小物コンポーネント集。
 * すべて「身長およそ1のユニット空間」(足元y=0)で配置する。
 */

export interface FaceMetrics {
  /** 体のてっぺんのy */
  topY: number;
  /** 顔面のz */
  frontZ: number;
  /** 目の高さ */
  eyeY: number;
  /** 体の半幅 */
  halfW: number;
}

export function Eyes({
  face,
  mood = "neutral",
}: {
  face: FaceMetrics;
  mood?: "angry" | "neutral";
}) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.17, face.eyeY, face.frontZ]}>
          <mesh>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 0, 0.055]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshBasicMaterial color="#15151c" />
          </mesh>
          {mood === "angry" && (
            <mesh position={[s * -0.02, 0.11, 0.05]} rotation={[0, 0, s * 0.55]}>
              <boxGeometry args={[0.17, 0.04, 0.03]} />
              <meshBasicMaterial color="#15151c" />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

export function Mouth({
  face,
  mood = "neutral",
}: {
  face: FaceMetrics;
  mood?: "angry" | "neutral";
}) {
  return (
    <mesh
      position={[0, face.eyeY - 0.21, face.frontZ + 0.02]}
      rotation={[0, 0, mood === "angry" ? 0.18 : 0]}
    >
      <boxGeometry args={[0.2, 0.045, 0.03]} />
      <meshBasicMaterial color="#15151c" />
    </mesh>
  );
}

export function Beak({ face }: { face: FaceMetrics }) {
  return (
    <mesh position={[0, face.eyeY - 0.06, face.frontZ + 0.1]} rotation={[Math.PI / 2, 0, 0]}>
      <coneGeometry args={[0.09, 0.26, 10]} />
      <meshStandardMaterial color="#f77f00" />
    </mesh>
  );
}

/** 脚。5本以上は横向き(カニ脚)、4本以下は下向きの立ち脚にする。 */
export function LegSet({
  count,
  face,
  color,
}: {
  count: number;
  face: FaceMetrics;
  color: string;
}) {
  const n = Math.max(1, Math.min(12, Math.round(count)));
  if (n >= 5) {
    // カニ脚: 左右に振り分けて外向きに生やす
    const rows = Math.ceil(n / 2);
    return (
      <group>
        {Array.from({ length: n }).map((_, i) => {
          const side = i % 2 === 0 ? -1 : 1;
          const row = Math.floor(i / 2);
          const z = (row - (rows - 1) / 2) * 0.26;
          return (
            <mesh
              key={i}
              position={[side * (face.halfW + 0.1), 0.24, z]}
              rotation={[0, 0, side * -1.15]}
            >
              <cylinderGeometry args={[0.04, 0.05, 0.34, 8]} />
              <meshStandardMaterial color={color} />
            </mesh>
          );
        })}
      </group>
    );
  }
  // 立ち脚
  const positions: [number, number][] =
    n === 1
      ? [[0, 0]]
      : n === 2
        ? [
            [-0.16, 0],
            [0.16, 0],
          ]
        : n === 3
          ? [
              [-0.2, -0.1],
              [0.2, -0.1],
              [0, 0.18],
            ]
          : [
              [-0.18, -0.16],
              [0.18, -0.16],
              [-0.18, 0.16],
              [0.18, 0.16],
            ];
  return (
    <group>
      {positions.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.1, z]}>
          <cylinderGeometry args={[0.055, 0.07, 0.2, 8]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

/** カニのハサミ */
export function Claws({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (face.halfW + 0.18), 0.52, 0.18]}>
          <mesh>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[s * 0.04, 0.12, 0.08]} rotation={[0.4, 0, s * -0.4]}>
            <boxGeometry args={[0.08, 0.16, 0.08]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 人型・ロボ用の腕 */
export function ArmsPair({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (face.halfW + 0.07), 0.55, 0]}
          rotation={[0, 0, s * 0.5]}
        >
          <capsuleGeometry args={[0.07, 0.26, 4, 8]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

/** 鳥の翼 */
export function Wings({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (face.halfW + 0.04), 0.62, -0.05]}
          rotation={[0, 0, s * 0.7]}
        >
          <boxGeometry args={[0.08, 0.36, 0.28]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

export function Wheels({
  count,
  face,
  color = "#22232e",
}: {
  count: number;
  face: FaceMetrics;
  color?: string;
}) {
  const n = Math.max(1, Math.min(8, Math.round(count)));
  const positions: [number, number][] =
    n <= 2
      ? [
          [-(face.halfW * 0.85), 0],
          [face.halfW * 0.85, 0],
        ]
      : [
          [-0.32, -0.28],
          [0.32, -0.28],
          [-0.32, 0.28],
          [0.32, 0.28],
        ];
  return (
    <group>
      {positions.slice(0, Math.max(2, n)).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.15, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.09, 14]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

export function Antenna({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <group position={[0, face.topY, 0]}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.02, 0.025, 0.24, 6]} />
        <meshStandardMaterial color="#5c5f6e" />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

/** 目覚まし時計のベル(左右2個) */
export function Bells({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <group position={[0, face.topY, 0]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.24, 0.06, 0]} rotation={[0, 0, s * -0.35]}>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.1, 6]} />
            <meshStandardMaterial color="#5c5f6e" />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial color={color} metalness={0.4} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 時計の文字盤+針 */
export function ClockFace({ face, secondary }: { face: FaceMetrics; secondary: string }) {
  // 球体ボディの膨らみに埋まらないよう、面より少し前に出す
  return (
    <group position={[0, 0.55, face.frontZ + 0.1]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.05, 24]} />
        <meshStandardMaterial color={secondary} />
      </mesh>
      {/* 12,3,6,9の目盛り */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0.035]}>
            <boxGeometry args={[0.04, 0.04, 0.01]} />
            <meshBasicMaterial color="#15151c" />
          </mesh>
        );
      })}
      {/* 長針 */}
      <mesh position={[0, 0.1, 0.04]}>
        <boxGeometry args={[0.035, 0.22, 0.012]} />
        <meshBasicMaterial color="#15151c" />
      </mesh>
      {/* 短針 */}
      <mesh position={[0.06, 0.04, 0.04]} rotation={[0, 0, -1.1]}>
        <boxGeometry args={[0.035, 0.16, 0.012]} />
        <meshBasicMaterial color="#15151c" />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshBasicMaterial color="#d62828" />
      </mesh>
    </group>
  );
}

/** 自販機の前面(商品窓・ボタン・投入口・取り出し口) */
export function VendingFace({
  face,
  accent,
  secondary,
}: {
  face: FaceMetrics;
  accent: string;
  secondary: string;
}) {
  const z = face.frontZ + 0.02;
  return (
    <group>
      {/* 商品ディスプレイ窓 */}
      <mesh position={[-0.1, 0.76, z]}>
        <boxGeometry args={[0.36, 0.42, 0.03]} />
        <meshStandardMaterial color={secondary} />
      </mesh>
      {/* 窓の中の商品 */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={i}
          position={[-0.2 + (i % 3) * 0.1, 0.86 - Math.floor(i / 3) * 0.16, z + 0.02]}
        >
          <boxGeometry args={[0.07, 0.11, 0.02]} />
          <meshBasicMaterial color={i % 2 === 0 ? accent : "#ff8c42"} />
        </mesh>
      ))}
      {/* ボタン列 */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.22, 0.88 - i * 0.1, z]}>
          <boxGeometry args={[0.1, 0.05, 0.03]} />
          <meshStandardMaterial color="#f1faee" />
        </mesh>
      ))}
      {/* コイン投入口 */}
      <mesh position={[0.22, 0.52, z]}>
        <boxGeometry args={[0.04, 0.1, 0.03]} />
        <meshStandardMaterial color="#15151c" />
      </mesh>
      {/* 取り出し口 */}
      <mesh position={[0, 0.22, z]}>
        <boxGeometry args={[0.42, 0.13, 0.03]} />
        <meshStandardMaterial color="#15151c" />
      </mesh>
    </group>
  );
}

/** 冷蔵庫のドア線+取っ手 */
export function FridgeFace({ face, accent }: { face: FaceMetrics; accent: string }) {
  const z = face.frontZ + 0.02;
  return (
    <group>
      <mesh position={[0, 0.68, z]}>
        <boxGeometry args={[0.66, 0.025, 0.03]} />
        <meshStandardMaterial color={accent} />
      </mesh>
      <mesh position={[0.24, 0.85, z + 0.02]}>
        <boxGeometry args={[0.045, 0.18, 0.05]} />
        <meshStandardMaterial color={accent} />
      </mesh>
      <mesh position={[0.24, 0.48, z + 0.02]}>
        <boxGeometry args={[0.045, 0.14, 0.05]} />
        <meshStandardMaterial color={accent} />
      </mesh>
    </group>
  );
}

/** たこ焼き用: ソース線 + 青のり + つまようじ */
export function SauceTop({
  face,
  secondary,
  accent,
  seed,
  toppings,
}: {
  face: FaceMetrics;
  secondary: string;
  accent: string;
  seed: number;
  toppings: boolean;
}) {
  const topY = face.topY;
  return (
    <group>
      {/* ソース線 */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[0, topY - 0.08 + i * 0.012, (i - 1) * 0.14]}
          rotation={[0, ((seed % 7) - 3) * 0.12 + i * 0.35, 0]}
        >
          <boxGeometry args={[0.5, 0.03, 0.08]} />
          <meshStandardMaterial color={secondary} />
        </mesh>
      ))}
      {/* マヨ線 */}
      <mesh position={[0, topY - 0.06, 0.05]} rotation={[0, 0.9, 0]}>
        <boxGeometry args={[0.44, 0.02, 0.035]} />
        <meshStandardMaterial color="#fff3c4" />
      </mesh>
      {/* 青のり */}
      {toppings &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const a = ((seed + i * 53) % 360) * (Math.PI / 180);
          const r = 0.12 + ((seed + i * 31) % 18) / 100;
          return (
            <mesh key={i} position={[Math.cos(a) * r, topY - 0.04, Math.sin(a) * r]}>
              <sphereGeometry args={[0.035, 6, 6]} />
              <meshStandardMaterial color={accent} />
            </mesh>
          );
        })}
      {/* つまようじ */}
      <mesh position={[0.12, topY + 0.16, 0]} rotation={[0, 0, 0.22]}>
        <cylinderGeometry args={[0.015, 0.015, 0.4, 6]} />
        <meshStandardMaterial color="#d9b38c" />
      </mesh>
    </group>
  );
}

export function Spikes({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.26, face.topY - 0.05, Math.sin(a) * 0.26]}
            rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]}
          >
            <coneGeometry args={[0.07, 0.2, 8]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );
      })}
    </group>
  );
}

/** 幽霊の裾・タコ足 */
export function Tentacles({
  count,
  color,
}: {
  count: number;
  color: string;
}) {
  const n = Math.max(2, Math.min(10, Math.round(count)));
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.3, 0.12, Math.sin(a) * 0.3]}
            rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}
          >
            <capsuleGeometry args={[0.06, 0.2, 4, 8]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );
      })}
    </group>
  );
}

/** 体に巻く横縞(焼き色・模様)。円柱状の帯を体に重ねる。 */
export function Stripes({ face, color }: { face: FaceMetrics; color: string }) {
  const r = face.halfW + 0.03;
  return (
    <group>
      {[0.35, 0.6].map((f, i) => (
        <mesh key={i} position={[0, face.topY * f, 0]}>
          <cylinderGeometry args={[r, r, 0.07, 20]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

/** 後ろ向きのしっぽ */
export function Tail({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <mesh
      position={[0, face.topY * 0.45, -(face.halfW + 0.16)]}
      rotation={[-Math.PI / 2 - 0.4, 0, 0]}
    >
      <coneGeometry args={[0.09, 0.32, 8]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

/** 頭の上の帽子 */
export function Hat({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <group position={[0, face.topY, 0]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[face.halfW * 0.62, face.halfW * 0.62, 0.04, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[face.halfW * 0.36, face.halfW * 0.4, 0.2, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

/** ツノ(動物の耳としても使う) */
export function Horns({ face, color }: { face: FaceMetrics; color: string }) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * 0.2, face.topY + 0.04, 0]}
          rotation={[0, 0, s * -0.3]}
        >
          <coneGeometry args={[0.08, 0.22, 8]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}
