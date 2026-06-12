import { useMemo } from "react";
import * as THREE from "three";
import type { VisualSpec } from "../../types/visualSpec";
import { VisualAvatar } from "./VisualAvatar";

/**
 * collect-and-runの追跡敵用アバター。
 * 複数体出てもvariantごとに色味とサイズを少し変える。
 */
export function EnemyAvatar({
  spec,
  variant = 0,
  size = 1.5,
}: {
  spec: VisualSpec;
  variant?: number;
  size?: number;
}) {
  const varied = useMemo(() => {
    if (variant === 0) return spec;
    const c = new THREE.Color(spec.colorPalette?.primary ?? "#e63946");
    c.offsetHSL(((variant % 4) - 1.5) * 0.04, 0, variant % 2 === 0 ? 0.05 : -0.05);
    return {
      ...spec,
      colorPalette: {
        ...(spec.colorPalette ?? { secondary: "#7a1020", accent: "#ffd23f" }),
        primary: `#${c.getHexString()}`,
      },
    } as VisualSpec;
  }, [spec, variant]);

  const sizeMul = 0.92 + ((variant * 37) % 5) * 0.045;
  return <VisualAvatar spec={varied} size={size * sizeMul} animate mood="angry" />;
}
