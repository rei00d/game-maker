import type React from "react";
import type { GameIdea, GameParams, GameTemplateId } from "./gameIdea";

export interface GameResult {
  outcome: "win" | "lose";
  score: number;
  timeRemainingSec: number;
  /** 結果画面に出す動画向けの一言コメント */
  comment: string;
}

export interface GameTemplateProps {
  idea: GameIdea;
  /** カウントダウン中・終了後はtrueになり、シミュレーションを止める */
  paused?: boolean;
  onFinish: (result: GameResult) => void;
}

export interface GameTemplateDefinition {
  id: GameTemplateId;
  name: string;
  description: string;
  defaultParams: GameParams;
  Component: React.FC<GameTemplateProps>;
}
