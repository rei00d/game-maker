import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// AI_PROVIDER / 各種APIキーを VITE_ プレフィックスなしでも読めるようにする。
// 注意: ここに列挙した環境変数はクライアントバンドルに埋め込まれます。
// 本番公開時はAPIキーをクライアントに置かず、プロキシサーバー経由にしてください。
export default defineConfig({
  plugins: [react()],
  envPrefix: [
    "VITE_",
    "AI_PROVIDER",
    "OPENAI_",
    "ANTHROPIC_",
    "GEMINI_",
    "OPENROUTER_",
    "MESHY_",
  ],
});
