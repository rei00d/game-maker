interface Props {
  count: number; // 3, 2, 1, 0(=GO!)
  title: string;
}

/** ゲーム開始前の3秒カウントダウン */
export function CountdownOverlay({ count, title }: Props) {
  return (
    <div className="overlay countdown-overlay">
      <div className="countdown-title">{title}</div>
      <div className="countdown-number">{count > 0 ? count : "GO!"}</div>
    </div>
  );
}
