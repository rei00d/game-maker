import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Grid } from "@react-three/drei";
import * as THREE from "three";
import type { GameTemplateProps } from "../../types/templates";
import { sanitizeParams, pickResultComment } from "../../utils/defaults";
import { resolveModifierEffects, modifierHintText } from "../../utils/modifiers";
import { useGameHudStore } from "../gameHudStore";
import { useKeyboardRef } from "../useKeyboard";
import { readMoveVector } from "../systems/movement";
import {
  circleHit,
  clampToArena,
  pointInsideObstacle,
  resolveObstacleCollision,
  type Obstacle,
} from "../systems/collision";
import { chaseStep } from "../systems/enemyAI";
import { updateFollowCamera } from "../systems/camera";
import { dirXZ, randomArenaPoint } from "../systems/gameMath";
import { resolveVisuals } from "../../utils/visualSpecGenerator";
import { PlayerAvatar } from "../visuals/PlayerAvatar";
import { EnemyAvatar } from "../visuals/EnemyAvatar";
import { ItemAvatar } from "../visuals/ItemAvatar";

const ARENA_HALF = 16;
const PLAYER_RADIUS = 0.55;
const ENEMY_RADIUS = 0.75;
const ITEM_RADIUS = 0.5;

// --- モディファイア用チューニング ---
const SWARM_INTERVAL = 6; // 何秒ごとに敵が1体湧くか
const FLEE_RANGE = 3.8; // アイテムが逃げ始める距離
const FLEE_SPEED = 5.0; // アイテムの逃げ速度
const SLIP_ACCEL_IN = 3.0; // 氷床: 入力中の追従の鈍さ（小さいほど滑る）
const SLIP_ACCEL_OUT = 1.6; // 氷床: 入力を離した後の減速の鈍さ

interface World {
  obstacles: Obstacle[];
  items: { x: number; z: number }[];
  enemySpawns: { x: number; z: number }[];
}

function buildWorld(obstacleCount: number, itemCount: number, enemyCount: number): World {
  const obstacles: Obstacle[] = [];
  for (let i = 0; i < obstacleCount; i++) {
    for (let tries = 0; tries < 20; tries++) {
      const p = randomArenaPoint(ARENA_HALF, 2.5, 4);
      const w = 1.4 + Math.random() * 2.2;
      const d = 1.4 + Math.random() * 2.2;
      if (!pointInsideObstacle(p.x, p.z, 2.5, obstacles)) {
        obstacles.push({ x: p.x, z: p.z, w, d, h: 1.2 + Math.random() * 1.4 });
        break;
      }
    }
  }

  const items: { x: number; z: number }[] = [];
  for (let i = 0; i < itemCount; i++) {
    for (let tries = 0; tries < 40; tries++) {
      const p = randomArenaPoint(ARENA_HALF, 2, 2.5);
      const nearOther = items.some(
        (it) => Math.hypot(it.x - p.x, it.z - p.z) < 3
      );
      if (!pointInsideObstacle(p.x, p.z, 1.2, obstacles) && !nearOther) {
        items.push(p);
        break;
      }
    }
  }
  while (items.length < itemCount) {
    items.push(randomArenaPoint(ARENA_HALF, 2, 2.5));
  }

  const corners = [
    { x: ARENA_HALF - 2, z: ARENA_HALF - 2 },
    { x: -(ARENA_HALF - 2), z: ARENA_HALF - 2 },
    { x: ARENA_HALF - 2, z: -(ARENA_HALF - 2) },
    { x: -(ARENA_HALF - 2), z: -(ARENA_HALF - 2) },
  ];
  const enemySpawns = Array.from({ length: enemyCount }, (_, i) => ({
    x: corners[i % 4].x + (i >= 4 ? Math.random() * 3 - 1.5 : 0),
    z: corners[i % 4].z + (i >= 4 ? Math.random() * 3 - 1.5 : 0),
  }));

  return { obstacles, items, enemySpawns };
}

/** アリーナ端で、かつプレイヤーから離れた湧き地点を選ぶ（増殖モディファイア用） */
function farEdgePoint(player: THREE.Vector3): { x: number; z: number } {
  const lim = ARENA_HALF - 2;
  for (let i = 0; i < 8; i++) {
    const edge = Math.floor(Math.random() * 4);
    const t = (Math.random() * 2 - 1) * lim;
    const p =
      edge === 0
        ? { x: t, z: -lim }
        : edge === 1
          ? { x: t, z: lim }
          : edge === 2
            ? { x: -lim, z: t }
            : { x: lim, z: t };
    if (Math.hypot(p.x - player.x, p.z - player.z) > 10) return p;
  }
  return { x: lim, z: lim };
}

const PICKUP_QUIPS = [
  "ゲット！",
  "え、敵近くない？",
  "順調順調",
  "これ収録映えするやつ",
  "まだ余裕です（フラグ）",
];

/**
 * collect-and-run: 敵から逃げながらアイテムを全部集めるテンプレート。
 * GameIdea JSONのenemy/item/gameParams/modifiersを読み込んで動く。
 */
export function CollectAndRunGame({ idea, paused, onFinish }: GameTemplateProps) {
  const params = useMemo(() => sanitizeParams(idea), [idea]);
  // 古い履歴データでvisualsが無くても、enemy/item名からここで自動生成される
  const visuals = useMemo(() => resolveVisuals(idea), [idea]);
  // コメント由来の特殊ルール（暗闇/氷床/倍速/増殖/逃げるアイテム）
  const effects = useMemo(
    () => resolveModifierEffects(idea.modifiers, "collect-and-run"),
    [idea.modifiers]
  );
  const modHint = useMemo(() => modifierHintText(idea.modifiers), [idea.modifiers]);

  // 増殖モディファイア時は敵スロットを増やし、時間経過で順次起動する
  const swarmExtra = effects.swarm ? Math.max(3, params.enemyCount + 2) : 0;
  const enemyTotal = Math.min(12, Math.max(1, params.enemyCount) + swarmExtra);

  const world = useMemo(
    () =>
      buildWorld(
        params.obstacleCount,
        Math.max(1, params.itemCount),
        enemyTotal
      ),
    [params, enemyTotal]
  );

  const keysRef = useKeyboardRef();
  const { camera } = useThree();

  const playerRef = useRef<THREE.Group>(null);
  const enemyRefs = useRef<(THREE.Group | null)[]>([]);
  const itemRefs = useRef<(THREE.Group | null)[]>([]);

  const sim = useRef({
    playerPos: new THREE.Vector3(0, 0, 0),
    playerVel: new THREE.Vector3(0, 0, 0), // 氷床の慣性用
    enemyPos: world.enemySpawns.map((s) => new THREE.Vector3(s.x, 0, s.z)),
    enemyActive: world.enemySpawns.map((_, i) => i < Math.max(1, params.enemyCount)),
    swarmTimer: SWARM_INTERVAL,
    elapsed: 0,
    hp: params.playerHp,
    iframeUntil: 0,
    // アイテム座標は逃げるモディファイアで動かすためミュータブルに持つ
    items: world.items.map((p) => ({ x: p.x, z: p.z })),
    collected: world.items.map(() => false),
    collectedCount: 0,
    rage: false,
    done: false,
    lastShownTime: -1,
    quipIndex: 0,
    bannerShown: false,
  });

  const hud = useGameHudStore;

  useEffect(() => {
    hud.getState().resetHud({
      timeLeft: params.timeLimit,
      hp: params.playerHp,
      maxHp: params.playerHp,
      itemsTotal: world.items.length,
      controlsHint: modHint
        ? `WASD / 矢印キーで移動　｜　🎲 ${modHint}`
        : "WASD / 矢印キーで移動",
    });
    camera.position.set(0, 11, 10);
    camera.lookAt(0, 0.6, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = (outcome: "win" | "lose", score: number, timeLeft: number) => {
    if (sim.current.done) return;
    sim.current.done = true;
    onFinish({
      outcome,
      score: Math.max(0, Math.round(score)),
      timeRemainingSec: Math.max(0, Math.round(timeLeft)),
      comment: pickResultComment(idea, outcome),
    });
  };

  useFrame((state, rawDt) => {
    // 倍速モディファイアでシミュレーション時間を加速する
    const dt = Math.min(rawDt, 0.05) * effects.timeScale;
    const s = sim.current;
    const now = state.clock.elapsedTime;

    // アイテムの回転・上下アニメは常に動かす（カウントダウン中も賑やかに）
    itemRefs.current.forEach((m, i) => {
      if (!m) return;
      const it = s.items[i];
      m.rotation.y += dt * 2.4;
      m.position.set(it.x, 0.45 + Math.sin(now * 2.5 + i) * 0.15, it.z);
    });
    // 未起動の敵（増殖待ち）はカウントダウン中から隠しておく
    enemyRefs.current.forEach((g, i) => {
      if (g) g.visible = s.enemyActive[i];
    });

    updateFollowCamera(camera, s.playerPos, dt);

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
      if (shown === 10) hud.getState().showMessage("残り10秒！", "warn");
    }
    if (timeLeft <= 0) {
      finish("lose", s.collectedCount * 100, 0);
      return;
    }

    // --- プレイヤー移動 ---
    const mv = readMoveVector(keysRef.current);
    let faceX = mv.x;
    let faceZ = mv.z;
    if (effects.slippery) {
      // 氷床: 目標速度へ鈍く追従し、離しても慣性で滑る
      const moving = mv.x !== 0 || mv.z !== 0;
      const k = Math.min(1, (moving ? SLIP_ACCEL_IN : SLIP_ACCEL_OUT) * dt);
      s.playerVel.x += (mv.x * params.playerSpeed - s.playerVel.x) * k;
      s.playerVel.z += (mv.z * params.playerSpeed - s.playerVel.z) * k;
      s.playerPos.x += s.playerVel.x * dt;
      s.playerPos.z += s.playerVel.z * dt;
      faceX = s.playerVel.x;
      faceZ = s.playerVel.z;
    } else {
      s.playerPos.x += mv.x * params.playerSpeed * dt;
      s.playerPos.z += mv.z * params.playerSpeed * dt;
    }
    resolveObstacleCollision(s.playerPos, PLAYER_RADIUS, world.obstacles);
    clampToArena(s.playerPos, ARENA_HALF, PLAYER_RADIUS);

    if (playerRef.current) {
      playerRef.current.position.set(s.playerPos.x, 0, s.playerPos.z);
      if (Math.abs(faceX) > 0.02 || Math.abs(faceZ) > 0.02) {
        playerRef.current.rotation.y = Math.atan2(faceX, faceZ);
      }
      // 無敵時間中は点滅
      const invincible = now < s.iframeUntil;
      playerRef.current.visible = !invincible || Math.sin(now * 30) > -0.3;
    }

    // --- 逃げるアイテム ---
    if (effects.fleeingItems) {
      for (let i = 0; i < s.items.length; i++) {
        if (s.collected[i]) continue;
        const it = s.items[i];
        const dx = it.x - s.playerPos.x;
        const dz = it.z - s.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < FLEE_RANGE && dist > 0.0001) {
          const push = (1 - dist / FLEE_RANGE) * FLEE_SPEED * dt;
          it.x += (dx / dist) * push;
          it.z += (dz / dist) * push;
          const lim = ARENA_HALF - 1;
          it.x = Math.min(lim, Math.max(-lim, it.x));
          it.z = Math.min(lim, Math.max(-lim, it.z));
        }
      }
    }

    // --- アイテム取得 ---
    const itemPos = new THREE.Vector3();
    s.items.forEach((it, i) => {
      if (s.collected[i]) return;
      itemPos.set(it.x, 0, it.z);
      if (circleHit(s.playerPos, itemPos, PLAYER_RADIUS, ITEM_RADIUS + 0.4)) {
        s.collected[i] = true;
        s.collectedCount += 1;
        const m = itemRefs.current[i];
        if (m) m.visible = false;

        const remaining = world.items.length - s.collectedCount;
        const score = s.collectedCount * 100;
        hud.getState().patch({ itemsCollected: s.collectedCount, score });

        if (remaining === 0) {
          finish("win", score + timeLeft * 10, timeLeft);
        } else if (remaining === 1) {
          s.rage = true;
          hud
            .getState()
            .showMessage(`残り1個！${idea.enemy}が本気を出した！`, "warn", 2200);
        } else {
          const quips = [
            `${idea.item}ゲット！`,
            ...(idea.reactionLines?.length ? [idea.reactionLines[s.quipIndex % idea.reactionLines.length]] : []),
            ...PICKUP_QUIPS,
          ];
          hud.getState().showMessage(quips[s.quipIndex % quips.length], "info", 1200);
          s.quipIndex += 1;
        }
      }
    });
    if (s.done) return;

    // --- 増殖モディファイア: 時間経過で敵を起動 ---
    if (effects.swarm) {
      s.swarmTimer -= dt;
      if (s.swarmTimer <= 0) {
        const idx = s.enemyActive.findIndex((a) => !a);
        if (idx !== -1) {
          s.enemyActive[idx] = true;
          const sp = farEdgePoint(s.playerPos);
          s.enemyPos[idx].set(sp.x, 0, sp.z);
          hud.getState().showMessage(`${idea.enemy}が増えた！`, "warn", 1200);
        }
        s.swarmTimer = SWARM_INTERVAL;
      }
    }

    // --- 敵AI ---
    // 特殊ルール: アイテムを取るたびに敵が少し速くなる。最後の1個で本気を出す。
    const chaosBoost = 1 + (params.chaosLevel ?? 0) * 0.05;
    const accelPerItem = 0.06 + (params.chaosLevel ?? 0) * 0.03;
    const rageMul = s.rage ? (params.chaosLevel >= 3 ? 1.75 : 1.5) : 1;
    const enemySpeed =
      params.enemySpeed * (1 + s.collectedCount * accelPerItem) * rageMul * chaosBoost;

    s.enemyPos.forEach((pos, i) => {
      const g = enemyRefs.current[i];
      if (!s.enemyActive[i]) {
        if (g) g.visible = false;
        return;
      }
      chaseStep(
        pos,
        s.playerPos,
        enemySpeed,
        dt,
        world.obstacles,
        s.enemyPos,
        i,
        ARENA_HALF,
        ENEMY_RADIUS,
        now
      );
      if (g) {
        g.visible = true;
        g.position.set(pos.x, 0, pos.z);
        const d = dirXZ(pos, s.playerPos);
        g.rotation.y = Math.atan2(d.x, d.z);
        const bounce = s.rage ? Math.abs(Math.sin(now * 10 + i)) * 0.25 : 0;
        g.position.y = bounce;
      }

      // --- 接触ダメージ ---
      if (now >= s.iframeUntil && circleHit(s.playerPos, pos, PLAYER_RADIUS, ENEMY_RADIUS)) {
        s.hp -= 1;
        s.iframeUntil = now + 1.2;
        hud.getState().patch({ hp: s.hp });
        // ノックバック
        const away = dirXZ(pos, s.playerPos);
        s.playerPos.x += away.x * 3;
        s.playerPos.z += away.z * 3;
        s.playerVel.set(0, 0, 0);
        resolveObstacleCollision(s.playerPos, PLAYER_RADIUS, world.obstacles);
        clampToArena(s.playerPos, ARENA_HALF, PLAYER_RADIUS);

        if (s.hp <= 0) {
          finish("lose", s.collectedCount * 100, timeLeft);
        } else {
          hud.getState().showMessage(`${idea.enemy}に捕まった！ 残りHP ${s.hp}`, "warn");
        }
      }
    });
  });

  return (
    <>
      <color attach="background" args={[effects.darkness ? "#05070d" : "#101826"]} />
      <fog
        attach="fog"
        args={effects.darkness ? ["#05070d", 12, 34] : ["#101826", 30, 70]}
      />
      {effects.darkness ? (
        <>
          <ambientLight intensity={0.13} />
          <directionalLight position={[12, 18, 8]} intensity={0.22} color="#9bb5ff" />
        </>
      ) : (
        <>
          <ambientLight intensity={0.6} />
          <directionalLight
            position={[12, 18, 8]}
            intensity={1.1}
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
        <meshStandardMaterial color="#1d2b3f" />
      </mesh>
      <Grid
        position={[0, 0.01, 0]}
        args={[ARENA_HALF * 2, ARENA_HALF * 2]}
        cellSize={2}
        cellColor="#33506e"
        sectionSize={8}
        sectionColor="#4a7bb0"
        fadeDistance={60}
      />

      {/* 外周の壁 */}
      {[
        { x: 0, z: -ARENA_HALF, w: ARENA_HALF * 2, d: 0.4 },
        { x: 0, z: ARENA_HALF, w: ARENA_HALF * 2, d: 0.4 },
        { x: -ARENA_HALF, z: 0, w: 0.4, d: ARENA_HALF * 2 },
        { x: ARENA_HALF, z: 0, w: 0.4, d: ARENA_HALF * 2 },
      ].map((wall, i) => (
        <mesh key={`wall-${i}`} position={[wall.x, 0.6, wall.z]}>
          <boxGeometry args={[wall.w, 1.2, wall.d]} />
          <meshStandardMaterial color="#2c3e57" />
        </mesh>
      ))}

      {/* 障害物 */}
      {world.obstacles.map((o, i) => (
        <mesh key={`obs-${i}`} position={[o.x, o.h / 2, o.z]} castShadow receiveShadow>
          <boxGeometry args={[o.w, o.h, o.d]} />
          <meshStandardMaterial color="#5d6b80" />
        </mesh>
      ))}

      {/* アイテム（item名に応じた見た目） */}
      {world.items.map((it, i) => (
        <group
          key={`item-${i}`}
          position={[it.x, 0.45, it.z]}
          ref={(el) => {
            itemRefs.current[i] = el;
          }}
        >
          <ItemAvatar spec={visuals.item} />
        </group>
      ))}

      {/* プレイヤー */}
      <group ref={playerRef}>
        <PlayerAvatar spec={visuals.player} size={1.6} />
        {effects.darkness && (
          <pointLight
            position={[0, 2.4, 0]}
            intensity={18}
            distance={13}
            decay={2}
            color="#ffe6b0"
          />
        )}
      </group>

      {/* 敵（enemy名に応じた見た目。複数体は色味・サイズが少し変わる） */}
      {world.enemySpawns.map((sp, i) => (
        <group
          key={`enemy-${i}`}
          position={[sp.x, 0, sp.z]}
          ref={(el) => {
            enemyRefs.current[i] = el;
          }}
        >
          <EnemyAvatar spec={visuals.enemy} variant={i} size={1.5} />
        </group>
      ))}
    </>
  );
}
