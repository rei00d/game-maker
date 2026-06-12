import type { GameTemplateId } from "../types/gameIdea";
import { seededPick } from "./textExtract";

export function generateGameTitle(
  template: GameTemplateId,
  enemy: string,
  item: string,
  seed: number
): string {
  if (template === "boss-dodge") {
    const patterns = [
      `${enemy}討伐戦`,
      `VS ${enemy}`,
      `${enemy}の逆襲`,
      `決戦！${enemy}`,
      `${enemy}を黙らせろ`,
    ];
    return seededPick(patterns, seed, 3);
  }
  const patterns = [
    `${item}パニック`,
    `${enemy}から逃げろ！${item}大回収`,
    `${item}ダッシュ`,
    `逃走${item}コレクター`,
    `${enemy}と${item}の大騒動`,
  ];
  return seededPick(patterns, seed, 1);
}
