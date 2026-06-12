import { Header } from "./components/Header";
import { CommentInputPanel } from "./components/CommentInputPanel";
import { GeneratedIdeaPanel } from "./components/GeneratedIdeaPanel";
import { YouTubeKitPanel } from "./components/YouTubeKitPanel";
import { GamePreviewPanel } from "./components/GamePreviewPanel";
import { HistoryPanel } from "./components/HistoryPanel";
import { SampleIdeasPanel } from "./components/SampleIdeasPanel";
import { VisualTestLab } from "./components/VisualTestLab";

export default function App() {
  return (
    <div className="app">
      <Header />
      <main className="layout">
        <div className="col col-left">
          <CommentInputPanel />
          <HistoryPanel />
          <SampleIdeasPanel />
          <VisualTestLab />
        </div>
        <div className="col col-center">
          <GamePreviewPanel />
        </div>
        <div className="col col-right">
          <GeneratedIdeaPanel />
          <YouTubeKitPanel />
        </div>
      </main>
    </div>
  );
}
