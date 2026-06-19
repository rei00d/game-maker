import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import type { VisualRole } from "../types/visualSpec";
import { createVisualSpecFromText } from "../utils/visualSpecGenerator";
import { VisualAvatar } from "../game/visuals/VisualAvatar";
import { EnemyAvatar } from "../game/visuals/EnemyAvatar";
import { ItemAvatar } from "../game/visuals/ItemAvatar";

const TEST_ENTRIES: { label: string; role: VisualRole }[] = [
  { label: "カニ", role: "enemy" },
  { label: "巨大な掃除機", role: "enemy" },
  { label: "ちくわ", role: "enemy" }, // 外部glTFモデル表示のサンプル
  { label: "ラーメン", role: "item" },
  { label: "巨大プリン", role: "boss" },
  { label: "巨大たこ焼き", role: "boss" },
  { label: "暴走する目覚まし時計", role: "boss" },
  { label: "怒った自販機", role: "boss" },
  { label: "歩く冷蔵庫", role: "boss" },
  { label: "靴下", role: "item" },
  { label: "レシート", role: "item" },
  { label: "卵", role: "item" },
  { label: "ポテト", role: "item" },
];

function TestAvatar({ label, role }: { label: string; role: VisualRole }) {
  const spec = useMemo(() => createVisualSpecFromText(label, role), [label, role]);
  if (role === "item") return <ItemAvatar spec={spec} />;
  if (role === "enemy") return <EnemyAvatar spec={spec} size={1.3} />;
  return <VisualAvatar spec={spec} size={1.5} animate mood="angry" />;
}

/**
 * 開発確認用のVisual Test Lab。
 * 対応キーワードのアバターを一覧表示し、見た目を確認できる。
 */
export function VisualTestLab() {
  const [open, setOpen] = useState(false);

  return (
    <section className="panel">
      <h2 className="panel-title">
        🧪 Visual Test Lab
        <button
          className="btn btn-tiny btn-ghost"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "閉じる" : "開く"}
        </button>
      </h2>
      {!open ? (
        <p className="panel-hint">
          敵・ボス・アイテムの見た目生成を一覧確認できる開発用パネルです。
        </p>
      ) : (
        <div className="visual-test-stage">
          <Canvas shadows camera={{ position: [0, 10, 15], fov: 45 }}>
            <color attach="background" args={["#141a26"]} />
            <ambientLight intensity={0.7} />
            <directionalLight position={[6, 10, 5]} intensity={1.0} castShadow />
            <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 0]} receiveShadow>
              <planeGeometry args={[40, 40]} />
              <meshStandardMaterial color="#1d2433" />
            </mesh>
            {TEST_ENTRIES.map((e, i) => {
              const col = i % 4;
              const row = Math.floor(i / 4);
              const x = (col - 1.5) * 3.6;
              const z = (row - 1) * 4.2;
              return (
                <group key={e.label} position={[x, 0, z]}>
                  <TestAvatar label={e.label} role={e.role} />
                  <Html position={[0, -0.05, 1.6]} center distanceFactor={14}>
                    <div className="vt-label">{e.label}</div>
                  </Html>
                </group>
              );
            })}
            <OrbitControls target={[0, 0.5, 0]} maxPolarAngle={Math.PI / 2.1} />
          </Canvas>
        </div>
      )}
    </section>
  );
}
