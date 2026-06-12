# Comment Game Generator

視聴者コメントを入力すると、**YouTube動画で使えるミニゲーム企画**と、**実際にブラウザで遊べる簡易3Dゲームプロトタイプ**を生成するWebアプリです。

「視聴者のコメントだけでゲームを作ってみた」「コメントで無茶ぶりされたゲームを作ったら地獄だった」のようなシリーズ動画を量産するための制作支援ツールとして設計されています。

## 起動方法

```bash
npm install
npm run dev      # 開発サーバー (http://localhost:5173)
npm run build    # 本番ビルド (型チェック込み)
```

**APIキーは不要です。** 何も設定しなくても LocalRuleProvider が動き、Generateできます。

## 使い方

1. 左の「視聴者コメント」欄に無茶ぶりコメントを入れる（サンプルチップをクリックしてもOK）
2. 動画尺（shorts / long）と難易度（easy / normal / chaos）を選ぶ
3. **Generate** を押す
4. 右側に企画書（Generated Idea）とYouTube Kit（タイトル案・サムネ文言・台本）が出る
5. 中央の **Play Prototype** で3Dミニゲームをプレイ（3秒カウントダウン後に開始）
6. 勝っても負けてもリスタート可能。履歴はlocalStorageに自動保存され、再表示・再プレイ・削除・お気に入り登録ができる
7. ヘッダーで **16:9 / 9:16** の録画モードを切り替えられる（Shorts収録用）

## YouTube企画としての使い方

- **冒頭**: YouTube Kitの「冒頭10秒の台本」をそのまま読む
- **プレイ中**: 「リアクション例」をネタ帳として使う。ゲーム内でもアイテム取得時のツッコミや「敵が本気を出した！」などの収録映えテキストが出ます
- **結果**: 勝利/敗北時に大きな演出テキストと「動画向け一言コメント」が表示されます
- **締め**: 「コメント誘導文」で次の無茶ぶりコメントを募集 → 次回動画のネタが集まる、というループを回せます

## Generateボタンの仕組み

**AIが毎回ゲームコードを書くわけではありません。** 構造は以下です。

```
視聴者コメント
  ↓ Generate
AIProvider または LocalRuleProvider
  ↓
GameIdea JSON （zodで検証・default補正）
  ↓
事前に作り込まれたゲームテンプレートに流し込む
  ↓
ブラウザ上でプレイ可能な3Dミニゲーム
```

この方式の利点:

- **APIキーがなくても動く**（LocalRuleProviderが常に動く）
- **AIモデルを後から差し替えられる**（ProviderはJSONを作るだけ）
- **YouTube収録時に安定する**（ゲーム本体はテスト済みのテンプレート）
- **ミニゲームを高速に量産できる**
- **特定のAIサービスの無料期間が終わっても、テンプレートという資産が残る**

## GameIdea JSON

生成の中心となるデータ構造です（[src/types/gameIdea.ts](src/types/gameIdea.ts)）。

| フィールド | 内容 |
|---|---|
| `title` / `genre` / `concept` | 企画の顔になる部分 |
| `template` | `collect-and-run` か `boss-dodge` |
| `enemy` / `item` | コメントから抽出した敵とアイテム（ゲーム内表示に使用） |
| `winCondition` / `loseCondition` / `specialRule` | ルール文 |
| `youtubeTitles` 等 | YouTube Kit一式（タイトル案5・サムネ文言5・台本など） |
| `gameParams` | 制限時間・敵数・速度・HPなど、テンプレートが読む数値 |

すべての生成結果は [src/schemas/gameIdeaSchema.ts](src/schemas/gameIdeaSchema.ts) のzodスキーマで検証され、**不正な値・欠けた値はdefault値で補正**されます。壊れたAIレスポンスはLocalRuleProviderの出力にフォールバックします。

## テンプレート方式

ゲーム本体は `src/game/templates/` にある作り込み済みのReact + @react-three/fiberコンポーネントです。テンプレートはGameIdea JSONを受け取り、敵の名前・アイテム名・難易度パラメータだけを差し替えて動きます。

登録は [src/game/templateRegistry.ts](src/game/templateRegistry.ts) で行います。

## AI_PROVIDERの切り替え方法

`.env`（または `.env.local`）で切り替えます。`.env.example` をコピーしてください。

```bash
AI_PROVIDER=local        # local | mock | openai | claude | gemini | openrouter
```

| Provider | 必要な環境変数 | モデル指定 |
|---|---|---|
| `local` | なし（**デフォルト・最重要**） | — |
| `mock` | なし（固定データを返す開発用） | — |
| `openai` | `OPENAI_API_KEY` | `OPENAI_MODEL` |
| `claude` | `ANTHROPIC_API_KEY` | `ANTHROPIC_MODEL` |
| `gemini` | `GEMINI_API_KEY` | `GEMINI_MODEL` |
| `openrouter` | `OPENROUTER_API_KEY` | `OPENROUTER_MODEL`（複数モデル切り替えの本命） |

**どのProviderでも、APIキー未設定・API失敗・壊れたレスポンスの場合はアプリを落とさずLocalRuleProviderにフォールバックします。** フォールバック状態はヘッダーに表示されます。

> ⚠️ これはクライアントだけで動くMVPなので、APIキーはブラウザのバンドルに埋め込まれます。本番公開する場合はプロキシサーバー経由にしてください。

### APIキーなしでも使える理由

LocalRuleProviderが、コメントから敵/アイテムの名詞抽出・テンプレート判定・タイトル/台本生成までを全部ルールベースで行うためです。AIはあくまで「JSONの質を上げる」ためのオプションです。

### 特定モデルに依存していない理由

AIの仕事は「コメント → GameIdea JSON」の変換だけです。どのモデルでも同じJSONスキーマを返せばよく、zod検証+default補正があるため、モデルの出力品質に関わらずゲームは必ず動きます。

## collect-and-run の仕様

敵から逃げながらアイテムを集めるテンプレート。

- WASD / 矢印キーで移動、カメラはプレイヤーを追従
- 敵が障害物を避けながらプレイヤーを追跡（詰まり防止の揺らぎ付き）
- アイテムをすべて集めたら**勝利**、敵に触れるとHP減少（ノックバック+無敵時間）、HP 0 か時間切れで**敗北**
- 特殊ルール: アイテムを取るたびに敵が加速、**最後の1個で敵が本気を出す**（警告テキスト付き）
- アイテム取得時にツッコミテキスト表示
- chaos難易度: 敵数増加・加速強化
- 想定収録時間: 30〜90秒（shorts: 約45秒 / long: 約75秒）

## boss-dodge の仕様

大型ボスの攻撃を避けながら攻撃するテンプレート。

- WASD移動 / **Space または クリックで攻撃**（クールダウン0.55秒、ボス近接時のみヒット）/ **Shiftで回避**（短いダッシュ+0.45秒無敵、クールダウン1.4秒）
- ボス攻撃パターン **5種類**: ①突進 ②範囲攻撃 ③弾発射 ④連続ジャンプ ⑤強化攻撃（HP50%以下の第二形態専用: 2連突進+弾幕）
- すべての攻撃に**予兆表示**あり（点滅・床の赤いリング・突進ビーム）
- 攻撃後はボスが青くなる**攻撃チャンス**タイム（与ダメージ2倍）
- HP50%以下で**第二形態**: 巨大化・紫色化・攻撃頻度/速度アップ
- ボスHP 0で**勝利**（討伐演出）、プレイヤーHP 0 か時間切れで**敗北**
- chaos難易度: 弾数1.8倍・範囲拡大・予兆短縮
- 想定収録時間: 60〜180秒（shorts: 約90秒 / long: 約150秒）

## サンプルコメント一覧

アプリ内の「サンプル企画」パネルから1クリックで読み込めます。

**collect-and-run:**
- カニから逃げながらラーメンを集めるゲーム
- 巨大な掃除機から逃げながら靴下を集めるゲーム
- 怒った店長から逃げながらレシートを集めるゲーム
- 走る冷蔵庫から逃げながら卵を集めるゲーム
- 謎の鳥から逃げながらポテトを集めるゲーム

**boss-dodge:**
- 巨大プリンと戦うゲーム
- 怒った自販機を倒すゲーム
- 歩く冷蔵庫と戦うゲーム
- 巨大たこ焼きを倒すゲーム
- 暴走する目覚まし時計と戦うゲーム

## 今後追加予定のテンプレート

- `fixed-camera-horror` — 固定カメラの探索ホラー風
- `physics-chaos` — 物理演算で散らかるカオス系
- `stealth-escape` — 見つからずに逃げるステルス系

## 新しいテンプレートを追加する方法

1. [src/types/gameIdea.ts](src/types/gameIdea.ts) の `GameTemplateId` にidを追加
2. [src/schemas/gameIdeaSchema.ts](src/schemas/gameIdeaSchema.ts) の `GameTemplateIdSchema` にidを追加
3. [src/utils/defaults.ts](src/utils/defaults.ts) の `TEMPLATE_DEFAULT_PARAMS` にdefaultパラメータを追加
4. `src/game/templates/` に `GameTemplateProps`（`idea` / `paused` / `onFinish`）を受け取るコンポーネントを作成
   - `paused` 中はシミュレーションを止める（カウントダウン/終了後の停止に使われる）
   - 勝敗が決まったら `onFinish({ outcome, score, timeRemainingSec, comment })` を1回だけ呼ぶ
   - HUDは `useGameHudStore` に値をpatchすれば自動で表示される
5. [src/game/templateRegistry.ts](src/game/templateRegistry.ts) に登録
6. 必要なら [src/utils/textExtract.ts](src/utils/textExtract.ts) の `detectTemplate` に判定キーワードを追加

## ディレクトリ構成

```
src/
  types/        GameIdea / テンプレートの型
  schemas/      zodスキーマ（検証 + default補正 + AI出力マージ）
  providers/    AIProvider群（local / mock / openai / claude / gemini / openrouter）
  services/     生成・localStorage保存・サンプル
  store/        zustandアプリストア
  game/
    templates/  CollectAndRunGame / BossDodgeGame
    systems/    移動・衝突・敵AI・カメラ・難易度・数学
    その他      Canvas / HUD / カウントダウン / 結果演出 / レジストリ
  components/   画面パネル（Header / 入力 / 企画 / YouTube Kit / プレビュー / 履歴 / サンプル）
  utils/        名詞抽出・タイトル生成・YouTubeコピー生成・default値
```
