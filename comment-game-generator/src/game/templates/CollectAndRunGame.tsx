import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Grid } from "@react-three/drei";
import * as THREE from "three";
import type { GameTemplateProps } from "../../types/templates";
import { sanitizeParams, pickResultComment } from "../../utils/defaults";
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

const ARENA_HALF = 16;
const PLAYER_RADIUS = 0.55;
const ENEMY_RADIUS = 0.75;
const ITEM_RADIUS = 0.5;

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

const PICKUP_QUIPS = [
  "ゲット！",
  "え、敵近くない？",
  "順調順調",
  "これ収録映えするやつ",
  "まだ余裕です（フラグ）",
];

/**
 * collect-and-run: 敵から逃げながらアイテムを全部集めるテンプレート。
 * GameIdea JSONのenemy/item/gameParamsを読み込んで動く。
 */
export function CollectAndRunGame({ idea, paused, onFinish }: GameTemplateProps) {
  const params = useMemo(() => sanitizeParams(idea), [idea]);
  const world = useMemo(
    () =>
      buildWorld(
        params.obstacleCount,
        Math.max(1, params.itemCount),
        Math.max(1, params.enemyCount)
      ),
    [params]
  );

  const keysRef = useKeyboardRef();
  const { camera } = useThree();

  const playerRef = useRef<THREE.Group>(null);
  const enemyRefs = useRef<(THREE.Group | null)[]>([]);
  const itemRefs = useRef<(THREE.Mesh | null)[]>([]);

  const sim = useRef({
    playerPos: new THREE.Vector3(0, 0, 0),
    enemyPos: world.enemySpawns.map((s) => new THREE.Vector3(s.x, 0, s.z)),
    elapsed: 0,
    hp: params.playerHp,
    iframeUntil: 0,
    collected: world.items.map(() => false),
    collectedCount: 0,
    rage: false,
    done: false,
    lastShownTime: -1,
    quipIndex: 0,
  });

  const hud = useGameHudStore;

  useEffect(() => {
    hud.getState().resetHud({
      timeLeft: params.timeLimit,
      hp: params.playerHp,
      maxHp: params.playerHp,
      itemsTotal: world.items.length,
      controlsHint: "WASD / 矢印キーで移動",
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
    const dt = Math.min(rawDt, 0.05);
    const s = sim.current;
    const now = state.clock.elapsedTime;

    // アイテムの回転・上下アニメは常に動かす（カウントダウン中も賑やかに）
    itemRefs.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.y += dt * 2.4;
      m.position.y = 0.7 + Math.sin(now * 2.5 + i) * 0.18;
    });

    updateFollowCamera(camera, s.playerPos, dt);

    if (paused || s.done) return;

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
    s.playerPos.x += mv.x * params.playerSpeed * dt;
    s.playerPos.z += mv.z * params.playerSpeed * dt;
    resolveObstacleCollision(s.playerPos, PLAYER_RADIUS, world.obstacles);
    clampToArena(s.playerPos, ARENA_HALF, PLAYER_RADIUS);

    if (playerRef.current) {
      playerRef.current.position.set(s.playerPos.x, 0, s.playerPos.z);
      if (mv.x !== 0 || mv.z !== 0) {
        playerRef.current.rotation.y = Math.atan2(mv.x, mv.z);
      }
      // 無敵時間中は点滅
      const invincible = now < s.iframeUntil;
      playerRef.current.visible = !invincible || Math.sin(now * 30) > -0.3;
    }

    // --- アイテム取得 ---
    const itemPos = new THREE.Vector3();
    world.items.forEach((it, i) => {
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

    // --- 敵AI ---
    // 特殊ルール: アイテムを取るたびに敵が少し速くなる。最後の1個で本気を出す。
    const chaosBoost = 1 + (params.chaosLevel ?? 0) * 0.05;
    const accelPerItem = 0.06 + (params.chaosLevel ?? 0) * 0.03;
    const rageMul = s.rage ? (params.chaosLevel >= 3 ? 1.75 : 1.5) : 1;
    const enemySpeed =
      params.enemySpeed * (1 + s.collectedCount * accelPerItem) * rageMul * chaosBoost;

    s.enemyPos.forEach((pos, i) => {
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
      const g = enemyRefs.current[i];
      if (g) {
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

  const rageColor = "#ff2e4d";

  return (
    <>
      <color attach="background" args={["#101826"]} />
      <fog attach="fog" args={["#101826", 30, 70]} />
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

      {/* アイテム（黄色い球） */}
      {world.items.map((it, i) => (
        <mesh
          key={`item-${i}`}
          position={[it.x, 0.7, it.z]}
          castShadow
          ref={(el) => {
            itemRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[ITEM_RADIUS, 16, 16]} />
          <meshStandardMaterial
            color="#ffd23f"
            emissive="#b8860b"
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}

      {/* プレイヤー（青いカプセル） */}
      <group ref={playerRef}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <capsuleGeometry args={[0.45, 0.7, 6, 14]} />
          <meshStandardMaterial color="#3b9bff" />
        </mesh>
        <mesh position={[0.18, 1.15, 0.38]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.18, 1.15, 0.38]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>

      {/* 敵（赤い球） */}
      {world.enemySpawns.map((sp, i) => (
        <group
          key={`enemy-${i}`}
          position={[sp.x, 0, sp.z]}
          ref={(el) => {
            enemyRefs.current[i] = el;
          }}
        >
          <mesh position={[0, ENEMY_RADIUS, 0]} castShadow>
            <sphereGeometry args={[ENEMY_RADIUS, 18, 18]} />
            <meshStandardMaterial color={rageColor} emissive="#7a0015" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0.26, ENEMY_RADIUS + 0.25, 0.55]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[-0.26, ENEMY_RADIUS + 0.25, 0.55]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
    </>
  );
}
