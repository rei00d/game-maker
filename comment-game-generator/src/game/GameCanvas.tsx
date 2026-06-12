import { Canvas } from "@react-three/fiber";
import type { GameIdea } from "../types/gameIdea";
import type { GameResult } from "../types/templates";
import { getTemplateDefinition } from "./templateRegistry";

interface Props {
  idea: GameIdea;
  paused: boolean;
  onFinish: (result: GameResult) => void;
}

/** GameIdeaのtemplateに対応するゲームをThree.js Canvasで描画する */
export function GameCanvas({ idea, paused, onFinish }: Props) {
  const def = getTemplateDefinition(idea.template);
  const TemplateComponent = def.Component;
  return (
    <Canvas
      shadows
      camera={{ position: [0, 12, 14], fov: 50 }}
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      <TemplateComponent idea={idea} paused={paused} onFinish={onFinish} />
    </Canvas>
  );
}
