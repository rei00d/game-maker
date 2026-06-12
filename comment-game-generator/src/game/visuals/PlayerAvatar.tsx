import type { VisualSpec } from "../../types/visualSpec";
import { createVisualSpecFromText } from "../../utils/visualSpecGenerator";
import { VisualAvatar } from "./VisualAvatar";

/**
 * プレイヤー用アバター。
 * 視認性優先で青系カプセルを基本とし、目・口・アクセント(アンテナ)を持つ。
 * 移動はテンプレート側の外側groupで制御されるため、内部アニメは切る。
 */
export function PlayerAvatar({
  spec,
  size = 1.6,
}: {
  spec?: VisualSpec;
  size?: number;
}) {
  const resolved = spec ?? createVisualSpecFromText("プレイヤー", "player");
  return <VisualAvatar spec={resolved} size={size} animate={false} mood="neutral" />;
}
