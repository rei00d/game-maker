import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import type { GameTemplateProps } from "../../types/templates";
import { sanitizeParams, pickResultComment } from "../../utils/defaults";
import { resolveModifierEffects, modifierHintText } from "../../utils/modifiers";
import { useGameHudStore } from "../gameHudStore";
import { useKeyboardRef } from "../useKeyboard";
import { readMoveVector } from "../systems/movement";
import { circleHit, clampToArena } from "../systems/collision";
import { updateFollowCamera } from "../systems/camera";
import { dirXZ, distXZ, pickRandom } from "../systems/gameMath";
import { getDifficultyTuning } from "../systems/difficulty";
import { resolveVisuals } from "../../utils/visualSpecGenerator";
import { PlayerAvatar } from "../visuals/PlayerAvatar";
import { BossAvatar, type BossVisualState } from "../visuals/BossAvatar";

const ARENA_HALF = 15;
const PLAYER_RADIUS = 0.55;
const BOSS_RADIUS = 2.3;
const MAX_BULLETS = 64;
const BULLET_RADIUS = 0.35;

type PatternId = "charge" | "aoe" | "bullets" | "jumps" | "fury";
type BossState = "idle" | "telegraph" | "attack" | "stagger";

interface Bullet {
  pos: THREE.Vector3;
  vx: number;
  vz: number;
  active: boolean;
  bornAt: number;
}

const PATTERN_LABEL: Record<PatternId, string> = {
  charge: "突進が来る！",
  aoe: "範囲攻撃が来る！",
  bullets: "弾をばら撒く気だ！",
  jumps: "連続ジャンプ！足元注意！",
  fury: "強化攻撃！！避けろ！！",
};

/**
 * boss-dodge: 大型ボスの攻撃（突進/範囲/弾幕/連続ジャンプ/強化攻撃）を
 * 予兆を見て避けながら、隙に攻撃してHPを削るテンプレート。
 */
export function BossDodgeGame({ idea, paused, onFinish }: GameTemplateProps) {
  const params = useMemo(() => sanitizeParams(idea), [idea]);
  const tuning = useMemo(() => getDifficultyTuning(idea.difficulty), [idea.difficulty]);
  // 古い履歴データでvisualsが無くても、enemy名からここで自動生成される
  const visuals = useMemo(() => resolveVisuals(idea), [idea]);
  // コメント由来の特殊ルール（boss-dodgeでは暗闇/氷床/倍速が有効）
  const effects = useMemo(
    () => resolveModifierEffects(idea.modifiers, "boss-dodge"),
    [idea.modifiers]
  );
  const modHint = useMemo(() => modifierHintText(idea.modifiers), [idea.modifiers]);

  const keysRef = useKeyboardRef();
  const { camera, gl } = useThree();

  const playerRef = useRef<THREE.Group>(null);
  const bossRef = useRef<THREE.Group>(null);
  const bossVisualState = useRef<BossVisualState>({ mode: "normal", phase2: false });
  const ringRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const hitFlashRef = useRef<THREE.Mesh>(null);
  const swingRef = useRef<THREE.Mesh>(null);
  const bulletRefs = useRef<(THREE.Mesh | null)[]>([]);
  const clickQueuedRef = useRef(false);

  const sim = useRef({
    playerPos: new THREE.Vector3(0, 0, 7),
    playerVel: new THREE.Vector3(0, 0, 0), // 氷床の慣性用
    playerHp: params.playerHp,
    iframeUntil: 0,
    dodgeCdUntil: 0,
    attackCdUntil: 0,
    shiftWasDown: false,
    bannerShown: false,

    bossPos: new THREE.Vector3(0, 0, -6),
    bossHp: params.bossHp,
    bossMaxHp: params.bossHp,
    phase2: false,

    state: "idle" as BossState,
    stateTimer: 1.6,
    pattern: null as PatternId | null,
    lastPattern: null as PatternId | null,

    chargeDir: { x: 0, z: 1 },
    chargesLeft: 0,
    aoePrevRadius: 0,
    aoeMaxRadius: 6,
    jumpFrom: new THREE.Vector3(),
    jumpTo: new THREE.Vector3(),
    jumpT: 0,
    jumpsLeft: 0,

    bullets: Array.from({ length: MAX_BULLETS }, (): Bullet => ({
      pos: new THREE.Vector3(0, -5, 0),
      vx: 0,
      vz: 0,
      active: false,
      bornAt: 0,
    })),

    elapsed: 0,
    lastShownTime: -1,
    done: false,
    damageDealt: 0,
    score: 0,
    attackFlashT: 0,
    swingT: 0,
  });

  const hud = useGameHudStore;

  useEffect(() => {
    hud.getState().resetHud({
      timeLeft: params.timeLimit,
      hp: params.playerHp,
      maxHp: params.playerHp,
      bossHp: params.bossHp,
      bossMaxHp: params.bossHp,
      controlsHint: modHint
        ? `WASD移動 / Spaceかクリックで攻撃 / Shiftで回避　｜　🎲 ${modHint}`
        : "WASD移動 / Spaceかクリックで攻撃 / Shiftで回避",
    });
    camera.position.set(0, 12, 18);
    camera.lookAt(0, 1, 0);

    const dom = gl.domElement;
    const onPointerDown = () => {
      clickQueuedRef.current = true;
    };
    dom.addEventListener("pointerdown", onPointerDown);
    return () => dom.removeEventListener("pointerdown", onPointerDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = (outcome: "win" | "lose", timeLeft: number) => {
    const s = sim.current;
    if (s.done) return;
    s.done = true;
    const bonus = outcome === "win" ? Math.round(timeLeft * 5) + 500 : 0;
    onFinish({
      outcome,
      score: Math.max(0, Math.round(s.score + bonus)),
      timeRemainingSec: Math.max(0, Math.round(timeLeft)),
      comment: pickResultComment(idea, outcome),
    });
  };

  const damagePlayer = (now: number, sourcePos?: THREE.Vector3) => {
    const s = sim.current;
    if (now < s.iframeUntil || s.done) return;
    s.playerHp -= 1;
    s.iframeUntil = now + 1.0;
    hud.getState().patch({ hp: s.playerHp });
    if (sourcePos) {
      const away = dirXZ(sourcePos, s.playerPos);
      s.playerPos.x += away.x * 2.6;
      s.playerPos.z += away.z * 2.6;
      clampToArena(s.playerPos, ARENA_HALF, PLAYER_RADIUS);
    }
    if (s.playerHp <= 0) {
      finish("lose", params.timeLimit - s.elapsed);
    } else {
      hud.getState().showMessage(`くらった！ 残りHP ${s.playerHp}`, "warn", 1200);
    }
  };

  const spawnBullet = (
    now: number,
    x: number,
    z: number,
    vx: number,
    vz: number
  ) => {
    const s = sim.current;
    const b = s.bullets.find((bb) => !bb.active);
    if (!b) return;
    b.pos.set(x, 0.8, z);
    b.vx = vx;
    b.vz = vz;
    b.active = true;
    b.bornAt = now;
  };

  const fireRadialBullets = (now: number, count: number, speed: number) => {
    const s = sim.current;
    const offset = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = offset + (i / count) * Math.PI * 2;
      spawnBullet(
        now,
        s.bossPos.x,
        s.bossPos.z,
        Math.cos(a) * speed,
        Math.sin(a) * speed
      );
    }
  };

  const fireAimedSpread = (now: number, count: number, speed: number) => {
    const s = sim.current;
    const base = Math.atan2(
      s.playerPos.z - s.bossPos.z,
      s.playerPos.x - s.bossPos.x
    );
    const spread = Math.PI / 7;
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * (spread / Math.max(1, count - 1)) * 2;
      spawnBullet(
        now,
        s.bossPos.x,
        s.bossPos.z,
        Math.cos(a) * speed,
        Math.sin(a) * speed
      );
    }
  };

  const telegraphDuration = (pattern: PatternId): number => {
    const base =
      pattern === "charge"
        ? 0.85
        : pattern === "aoe"
          ? 0.95
          : pattern === "bullets"
            ? 0.7
            : pattern === "jumps"
              ? 0.75
              : 0.6;
    const phaseMul = sim.current.phase2 ? 0.8 : 1;
    return base * tuning.telegraphMul * phaseMul;
  };

  const pickPattern = (): PatternId => {
    const s = sim.current;
    const pool: PatternId[] = s.phase2
      ? ["charge", "aoe", "bullets", "jumps", "fury", "fury"]
      : ["charge", "aoe", "bullets", "jumps"];
    let p = pickRandom(pool);
    for (let i = 0; i < 4 && p === s.lastPattern; i++) p = pickRandom(pool);
    return p;
  };

  const startTelegraph = (pattern: PatternId) => {
    const s = sim.current;
    s.pattern = pattern;
    s.lastPattern = pattern;
    s.state = "telegraph";
    s.stateTimer = telegraphDuration(pattern);
    hud.getState().showMessage(PATTERN_LABEL[pattern], "warn", 1100);
  };

  const startAttack = (now: number) => {
    const s = sim.current;
    s.state = "attack";
    switch (s.pattern) {
      case "charge": {
        s.chargeDir = dirXZ(s.bossPos, s.playerPos);
        s.chargesLeft = 1;
        s.stateTimer = 0.62;
        break;
      }
      case "fury": {
        s.chargeDir = dirXZ(s.bossPos, s.playerPos);
        s.chargesLeft = 2;
        s.stateTimer = 0.55;
        break;
      }
      case "aoe": {
        s.aoePrevRadius = 0;
        s.aoeMaxRadius = (s.phase2 ? 7.5 : 6) + tuning.chaosLevel * 0.6;
        s.stateTimer = 0.55;
        break;
      }
      case "bullets": {
        const count = Math.round(10 * tuning.bulletMul) + (s.phase2 ? 6 : 0);
        const speed = s.phase2 ? 9.5 : 8;
        fireRadialBullets(now, count, speed);
        if (s.phase2) fireAimedSpread(now, 5, speed + 1.5);
        s.stateTimer = 0.3;
        break;
      }
      case "jumps": {
        s.jumpsLeft = s.phase2 ? 4 : 3;
        s.jumpFrom.copy(s.bossPos);
        s.jumpTo.copy(s.playerPos);
        clampToArena(s.jumpTo, ARENA_HALF, BOSS_RADIUS);
        s.jumpT = 0;
        s.stateTimer = 99; // ジャンプ完了で自前遷移する
        break;
      }
      default:
        s.stateTimer = 0.3;
    }
  };

  const startStagger = () => {
    const s = sim.current;
    s.state = "stagger";
    s.pattern = null;
    s.stateTimer = s.phase2 ? 1.15 : 1.6;
    hud.getState().showMessage("今だ！攻撃チャンス！", "info", 1300);
  };

  const applyBossDamage = (amount: number, timeLeft: number) => {
    const s = sim.current;
    s.bossHp -= amount;
    s.damageDealt += amount;
    s.score += amount * 50;
    s.attackFlashT = 0.18;
    hud.getState().patch({ bossHp: Math.max(0, s.bossHp), score: s.score });

    if (!s.phase2 && s.bossHp <= s.bossMaxHp / 2 && s.bossHp > 0) {
      s.phase2 = true;
      hud.getState().patch({ phase2: true });
      hud.getState().showMessage(`${idea.enemy}、第二形態！！`, "big", 2400);
      if (bossRef.current) bossRef.current.scale.setScalar(1.15);
    }
    if (s.bossHp <= 0) {
      hud.getState().showMessage("討伐成功！！", "big", 2500);
      finish("win", timeLeft);
    }
  };

  useFrame((state, rawDt) => {
    // 倍速モディファイアでシミュレーション時間を加速する
    const dt = Math.min(rawDt, 0.05) * effects.timeScale;
    const s = sim.current;
    const now = state.clock.elapsedTime;

    updateFollowCamera(camera, s.playerPos, dt, {
      height: 12,
      distance: 11,
      lookHeight: 1,
      stiffness: 6,
    });

    // ボスの待機アニメ（停止中も少し動かす）
    if (bossRef.current) {
      bossRef.current.position.set(
        s.bossPos.x,
        s.bossPos.y + Math.sin(now * 2) * 0.15,
        s.bossPos.z
      );
      const face = dirXZ(s.bossPos, s.playerPos);
      bossRef.current.rotation.y = Math.atan2(face.x, face.z);
    }

    if (paused || s.done) return;

    // 開始時に一度だけ特殊ルールを大きく表示
    if (!s.bannerShown && modHint) {
      s.bannerShown = true;
      hud.getState().showMessage(`特殊ルール: ${modHint}`, "big", 2600);
    }

    s.elapsed += dt;
    const timeLeft = params.timeLimit - s.elapsed;
    const shown = Math.max(0, Math.ceil(timeLeft));
    if (shown !== s.lastShownTime) {
      s.lastShownTime = shown;
      hud.getState().patch({ timeLeft: shown });
      if (shown === 15) hud.getState().showMessage("残り15秒！急げ！", "warn");
    }
    if (timeLeft <= 0) {
      finish("lose", 0);
      return;
    }

    // --- プレイヤー入力 ---
    const keys = keysRef.current;
    const mv = readMoveVector(keys);
    if (effects.slippery) {
      // 氷床: 目標速度へ鈍く追従し、離しても慣性で滑る
      const moving = mv.x !== 0 || mv.z !== 0;
      const k = Math.min(1, (moving ? 3.0 : 1.6) * dt);
      s.playerVel.x += (mv.x * params.playerSpeed - s.playerVel.x) * k;
      s.playerVel.z += (mv.z * params.playerSpeed - s.playerVel.z) * k;
      s.playerPos.x += s.playerVel.x * dt;
      s.playerPos.z += s.playerVel.z * dt;
    } else {
      s.playerPos.x += mv.x * params.playerSpeed * dt;
      s.playerPos.z += mv.z * params.playerSpeed * dt;
    }
    clampToArena(s.playerPos, ARENA_HALF, PLAYER_RADIUS);

    // 回避（Shift）: 短いダッシュ + 無敵時間
    const shiftDown = keys.has("ShiftLeft") || keys.has("ShiftRight");
    if (shiftDown && !s.shiftWasDown && now >= s.dodgeCdUntil) {
      const dashDir =
        mv.x !== 0 || mv.z !== 0
          ? mv
          : dirXZ(s.bossPos, s.playerPos);
      s.playerPos.x += dashDir.x * 4.5;
      s.playerPos.z += dashDir.z * 4.5;
      clampToArena(s.playerPos, ARENA_HALF, PLAYER_RADIUS);
      s.iframeUntil = Math.max(s.iframeUntil, now + 0.45);
      s.dodgeCdUntil = now + 1.4;
    }
    s.shiftWasDown = shiftDown;

    // 攻撃（Space / クリック）
    const wantAttack = keys.has("Space") || clickQueuedRef.current;
    clickQueuedRef.current = false;
    if (wantAttack && now >= s.attackCdUntil) {
      s.attackCdUntil = now + 0.55;
      s.swingT = 0.16;
      const range = BOSS_RADIUS + 2.6;
      if (distXZ(s.playerPos, s.bossPos) <= range) {
        const dmg = s.state === "stagger" ? 2 : 1;
        applyBossDamage(dmg, timeLeft);
        if (s.done) return;
      }
    }

    if (playerRef.current) {
      playerRef.current.position.set(s.playerPos.x, 0, s.playerPos.z);
      if (mv.x !== 0 || mv.z !== 0) {
        playerRef.current.rotation.y = Math.atan2(mv.x, mv.z);
      }
      const invincible = now < s.iframeUntil;
      playerRef.current.visible = !invincible || Math.sin(now * 30) > -0.3;
    }

    // --- ボス ステートマシン ---
    s.stateTimer -= dt;
    const moveSpeed = params.enemySpeed * (s.phase2 ? 1.35 : 1);

    switch (s.state) {
      case "idle": {
        // ゆっくりプレイヤーに接近
        const d = dirXZ(s.bossPos, s.playerPos);
        if (distXZ(s.bossPos, s.playerPos) > 4.5) {
          s.bossPos.x += d.x * moveSpeed * 0.6 * dt;
          s.bossPos.z += d.z * moveSpeed * 0.6 * dt;
          clampToArena(s.bossPos, ARENA_HALF, BOSS_RADIUS);
        }
        if (s.stateTimer <= 0) startTelegraph(pickPattern());
        break;
      }
      case "telegraph": {
        if (s.stateTimer <= 0) startAttack(now);
        break;
      }
      case "attack": {
        switch (s.pattern) {
          case "charge":
          case "fury": {
            const chargeSpeed = s.phase2 ? 30 : 26;
            s.bossPos.x += s.chargeDir.x * chargeSpeed * dt;
            s.bossPos.z += s.chargeDir.z * chargeSpeed * dt;
            clampToArena(s.bossPos, ARENA_HALF, BOSS_RADIUS);
            if (circleHit(s.playerPos, s.bossPos, PLAYER_RADIUS, BOSS_RADIUS + 0.4)) {
              damagePlayer(now, s.bossPos);
            }
            if (s.stateTimer <= 0) {
              s.chargesLeft -= 1;
              if (s.chargesLeft > 0) {
                // fury: 2回目の突進（軽い再照準）
                s.chargeDir = dirXZ(s.bossPos, s.playerPos);
                s.stateTimer = 0.5;
              } else {
                if (s.pattern === "fury") {
                  fireRadialBullets(now, Math.round(14 * tuning.bulletMul), 9);
                }
                startStagger();
              }
            }
            break;
          }
          case "aoe": {
            const progress = 1 - Math.max(0, s.stateTimer) / 0.55;
            const radius = s.aoeMaxRadius * progress;
            const playerDist = distXZ(s.playerPos, s.bossPos);
            if (
              s.aoePrevRadius < playerDist &&
              playerDist <= radius &&
              playerDist <= s.aoeMaxRadius
            ) {
              damagePlayer(now, s.bossPos);
            }
            s.aoePrevRadius = radius;
            if (s.stateTimer <= 0) startStagger();
            break;
          }
          case "bullets": {
            if (s.stateTimer <= 0) startStagger();
            break;
          }
          case "jumps": {
            const jumpDur = s.phase2 ? 0.5 : 0.6;
            s.jumpT += dt / jumpDur;
            if (s.jumpT >= 1) {
              s.bossPos.copy(s.jumpTo);
              s.bossPos.y = 0;
              // 着地衝撃
              if (distXZ(s.playerPos, s.bossPos) < BOSS_RADIUS + 1.2) {
                damagePlayer(now, s.bossPos);
              }
              s.jumpsLeft -= 1;
              if (s.jumpsLeft <= 0) {
                startStagger();
              } else {
                s.jumpFrom.copy(s.bossPos);
                s.jumpTo.copy(s.playerPos);
                clampToArena(s.jumpTo, ARENA_HALF, BOSS_RADIUS);
                s.jumpT = 0;
              }
            } else {
              const t = s.jumpT;
              s.bossPos.x = THREE.MathUtils.lerp(s.jumpFrom.x, s.jumpTo.x, t);
              s.bossPos.z = THREE.MathUtils.lerp(s.jumpFrom.z, s.jumpTo.z, t);
              s.bossPos.y = Math.sin(Math.PI * t) * 5.5;
            }
            break;
          }
          default:
            if (s.stateTimer <= 0) startStagger();
        }
        break;
      }
      case "stagger": {
        if (s.stateTimer <= 0) {
          s.state = "idle";
          s.stateTimer = s.phase2 ? 0.75 : 1.3;
        }
        break;
      }
    }

    // --- 弾の更新 ---
    s.bullets.forEach((b, i) => {
      const m = bulletRefs.current[i];
      if (!b.active) {
        if (m) m.visible = false;
        return;
      }
      b.pos.x += b.vx * dt;
      b.pos.z += b.vz * dt;
      const out =
        Math.abs(b.pos.x) > ARENA_HALF + 1 ||
        Math.abs(b.pos.z) > ARENA_HALF + 1 ||
        now - b.bornAt > 6;
      if (out) {
        b.active = false;
        if (m) m.visible = false;
        return;
      }
      if (circleHit(s.playerPos, b.pos, PLAYER_RADIUS, BULLET_RADIUS)) {
        b.active = false;
        if (m) m.visible = false;
        damagePlayer(now);
        return;
      }
      if (m) {
        m.visible = true;
        m.position.copy(b.pos);
      }
    });

    // --- ビジュアル更新（予兆・演出） ---
    // ボスの状態はBossAvatarがbossVisualStateを読んでオーラ表現する
    bossVisualState.current.mode =
      s.state === "telegraph" ? "telegraph" : s.state === "stagger" ? "stagger" : "normal";
    bossVisualState.current.phase2 = s.phase2;

    // 予兆リング（範囲攻撃・ジャンプ着地点）
    const ring = ringRef.current;
    if (ring) {
      if (s.state === "telegraph" && s.pattern === "aoe") {
        ring.visible = true;
        const r = (s.phase2 ? 7.5 : 6) + tuning.chaosLevel * 0.6;
        ring.position.set(s.bossPos.x, 0.05, s.bossPos.z);
        ring.scale.setScalar(r * (0.85 + Math.sin(now * 10) * 0.05));
      } else if (
        (s.state === "telegraph" && s.pattern === "jumps") ||
        (s.state === "attack" && s.pattern === "jumps")
      ) {
        ring.visible = true;
        const target = s.state === "telegraph" ? s.playerPos : s.jumpTo;
        ring.position.set(target.x, 0.05, target.z);
        ring.scale.setScalar(BOSS_RADIUS + 1.2);
      } else {
        ring.visible = false;
      }
    }

    // 突進予兆ビーム
    const beam = beamRef.current;
    if (beam) {
      if (s.state === "telegraph" && (s.pattern === "charge" || s.pattern === "fury")) {
        beam.visible = true;
        const d = dirXZ(s.bossPos, s.playerPos);
        const len = 26;
        beam.position.set(
          s.bossPos.x + (d.x * len) / 2,
          0.06,
          s.bossPos.z + (d.z * len) / 2
        );
        beam.scale.set(BOSS_RADIUS * 2, 1, len);
        beam.rotation.y = Math.atan2(d.x, d.z);
      } else {
        beam.visible = false;
      }
    }

    // 範囲攻撃の衝撃波
    const wave = shockwaveRef.current;
    if (wave) {
      if (s.state === "attack" && s.pattern === "aoe") {
        wave.visible = true;
        wave.position.set(s.bossPos.x, 0.1, s.bossPos.z);
        wave.scale.setScalar(Math.max(0.1, s.aoePrevRadius));
      } else {
        wave.visible = false;
      }
    }

    // プレイヤー攻撃ヒットのフラッシュ
    const flash = hitFlashRef.current;
    if (flash) {
      if (s.attackFlashT > 0) {
        s.attackFlashT -= dt;
        flash.visible = true;
        flash.position.set(s.bossPos.x, 2, s.bossPos.z);
        flash.scale.setScalar(1 + (0.18 - s.attackFlashT) * 14);
      } else {
        flash.visible = false;
      }
    }

    // プレイヤーの攻撃スイング表示
    const swing = swingRef.current;
    if (swing) {
      if (s.swingT > 0) {
        s.swingT -= dt;
        swing.visible = true;
        swing.position.set(s.playerPos.x, 1, s.playerPos.z);
        swing.scale.setScalar(1 + (0.16 - s.swingT) * 10);
      } else {
        swing.visible = false;
      }
    }
  });

  return (
    <>
      <color attach="background" args={["#0b0e1a"]} />
      <fog
        attach="fog"
        args={effects.darkness ? ["#04050c", 14, 40] : ["#0b0e1a", 35, 80]}
      />
      <Stars radius={60} depth={30} count={1500} factor={3} fade />
      {effects.darkness ? (
        <>
          <ambientLight intensity={0.12} />
          <directionalLight position={[10, 20, 6]} intensity={0.2} color="#9bb5ff" />
        </>
      ) : (
        <>
          <ambientLight intensity={0.55} />
          <directionalLight
            position={[10, 20, 6]}
            intensity={1.0}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-20}
            shadow-camera-right={20}
            shadow-camera-top={20}
            shadow-camera-bottom={-20}
          />
        </>
      )}

      {/* ステージ */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[ARENA_HALF * 2, ARENA_HALF * 2]} />
        <meshStandardMaterial color="#1a1f33" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <ringGeometry args={[ARENA_HALF - 0.4, ARENA_HALF, 64]} />
        <meshBasicMaterial color="#4a7bb0" transparent opacity={0.7} />
      </mesh>

      {/* ボス（enemy名に応じた見た目） */}
      <group ref={bossRef} position={[0, 0, -6]}>
        <BossAvatar
          spec={visuals.boss}
          size={BOSS_RADIUS * 2}
          stateRef={bossVisualState}
        />
      </group>

      {/* プレイヤー */}
      <group ref={playerRef} position={[0, 0, 7]}>
        <PlayerAvatar spec={visuals.player} size={1.6} />
        {effects.darkness && (
          <pointLight
            position={[0, 2.4, 0]}
            intensity={18}
            distance={14}
            decay={2}
            color="#ffe6b0"
          />
        )}
      </group>

      {/* 予兆リング（範囲攻撃・着地点） */}
      <mesh ref={ringRef} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.86, 1, 48]} />
        <meshBasicMaterial color="#ff3344" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* 突進予兆ビーム */}
      <mesh ref={beamRef} visible={false}>
        <boxGeometry args={[1, 0.05, 1]} />
        <meshBasicMaterial color="#ff3344" transparent opacity={0.3} />
      </mesh>

      {/* 範囲攻撃の衝撃波 */}
      <mesh ref={shockwaveRef} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.82, 1, 48]} />
        <meshBasicMaterial color="#ff8c42" transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>

      {/* プレイヤー攻撃ヒットフラッシュ */}
      <mesh ref={hitFlashRef} visible={false}>
        <sphereGeometry args={[0.5, 12, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.7} />
      </mesh>

      {/* 攻撃スイング表示 */}
      <mesh ref={swingRef} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.7, 1, 32]} />
        <meshBasicMaterial color="#9fd8ff" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* 弾プール */}
      {Array.from({ length: MAX_BULLETS }).map((_, i) => (
        <mesh
          key={`bullet-${i}`}
          visible={false}
          ref={(el) => {
            bulletRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[BULLET_RADIUS, 10, 10]} />
          <meshStandardMaterial
            color="#ff8c42"
            emissive="#ff5500"
            emissiveIntensity={0.9}
          />
        </mesh>
      ))}
    </>
  );
}
