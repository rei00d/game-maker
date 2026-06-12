import type { GameTemplateId } from "../types/gameIdea";

/** 文字列から決定的な疑似乱数シードを作る */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function seededPick<T>(arr: T[], seed: number, salt = 0): T {
  return arr[(seed + salt) % arr.length];
}

/** 「〜ながら」「、」などで節に分割する */
export function splitClauses(comment: string): string[] {
  return comment
    .split(/ながら|、|。|！|!|？|\?|\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const ENEMY_PATTERNS: RegExp[] = [
  /([^、。!?！？\s]+?)から(?:逃げ|にげ)/,
  /([^、。!?！？\s]+?)に(?:追われ|襲われ|追いかけられ)/,
  /([^、。!?！？\s]+?)(?:と戦う|と戦っ|とたたかう|と勝負|に挑む)/,
  /([^、。!?！？\s]+?)を(?:倒す|たおす|討伐|退治|やっつけ|撃退)/,
  /([^、。!?！？\s]+?)が(?:追いかけて|襲って|攻めて|迫って)/,
];

const ITEM_PATTERNS: RegExp[] = [
  /([^、。!?！？\s]+?)を(?:集め|あつめ|回収|かき集め)/,
  /([^、。!?！？\s]+?)を(?:拾|ひろ)/,
  /([^、。!?！？\s]+?)を(?:取りまくる|取る|とる|ゲット)/,
];

function matchFirst(comment: string, patterns: RegExp[]): string | null {
  for (const clause of splitClauses(comment)) {
    for (const p of patterns) {
      const m = clause.match(p);
      if (m && m[1]) {
        const noun = m[1].trim();
        if (noun.length >= 1 && noun.length <= 24) return noun;
      }
    }
  }
  return null;
}

/** コメントから敵っぽい名詞を抽出する */
export function extractEnemy(comment: string): string | null {
  return matchFirst(comment, ENEMY_PATTERNS);
}

/** コメントからアイテムっぽい名詞を抽出する */
export function extractItem(comment: string): string | null {
  return matchFirst(comment, ITEM_PATTERNS);
}

const BOSS_KEYWORDS = [
  "倒す",
  "たおす",
  "戦う",
  "たたかう",
  "戦闘",
  "ボス",
  "討伐",
  "巨大",
  "攻撃",
  "退治",
  "バトル",
  "勝負",
  "挑む",
  "撃退",
];

const COLLECT_KEYWORDS = [
  "逃げ",
  "にげ",
  "集め",
  "あつめ",
  "取る",
  "とる",
  "拾",
  "ひろ",
  "避け",
  "よけ",
  "回収",
  "走り回",
  "追いかけられ",
  "追われ",
];

/**
 * テンプレート判定ルール:
 * ボス系キーワードと収集系キーワードの出現数を比べて多い方を採用。
 * 同点・判定不能なら collect-and-run。
 */
export function detectTemplate(comment: string): GameTemplateId {
  const bossScore = BOSS_KEYWORDS.filter((k) => comment.includes(k)).length;
  const collectScore = COLLECT_KEYWORDS.filter((k) => comment.includes(k)).length;
  if (bossScore > collectScore) return "boss-dodge";
  return "collect-and-run";
}

export const FALLBACK_ENEMIES = ["謎の生物", "暴走ロボ", "怒れる雲", "歩くバケツ"];
export const FALLBACK_ITEMS = ["コイン", "星のかけら", "お菓子", "ネジ"];
export const FALLBACK_WEAPONS = ["スプーン", "フライ返し", "ハリセン", "木の棒", "おたま"];
