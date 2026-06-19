// サンプル外部モデル「ちくわ」(穴あきチューブ)をglTF形式で生成するスクリプト。
// 外部アセットに依存せず、ハイブリッド表示パイプラインの動作確認に使う。
//   node scripts/makeChikuwaModel.mjs
// 出力: public/models/chikuwa.gltf

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// --- トーラス(チューブ)ジオメトリを生成。ちくわなのでz方向に少し伸ばす ---
const R = 0.3; // リング半径
const r = 0.17; // チューブ半径
const radSeg = 24; // リング方向分割
const tubSeg = 18; // チューブ断面分割
const Z_STRETCH = 1.9; // ちくわ感を出すための奥行き伸長

const positions = [];
const normals = [];
const indices = [];

for (let j = 0; j <= tubSeg; j++) {
  const theta = (j / tubSeg) * Math.PI * 2;
  for (let i = 0; i <= radSeg; i++) {
    const phi = (i / radSeg) * Math.PI * 2;
    const cx = R * Math.cos(phi);
    const cy = R * Math.sin(phi);
    const x = (R + r * Math.cos(theta)) * Math.cos(phi);
    const y = (R + r * Math.cos(theta)) * Math.sin(phi);
    const z = r * Math.sin(theta) * Z_STRETCH;
    positions.push(x, y, z);
    // 法線はチューブ中心からの方向(z伸長は近似)
    const nx = x - cx;
    const ny = y - cy;
    const nz = (z / Z_STRETCH) * 1;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals.push(nx / len, ny / len, nz / len);
  }
}

for (let j = 0; j < tubSeg; j++) {
  for (let i = 0; i < radSeg; i++) {
    const a = j * (radSeg + 1) + i;
    const b = a + radSeg + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
}

// --- バイナリバッファを組み立て ---
const posArr = new Float32Array(positions);
const normArr = new Float32Array(normals);
const idxArr = new Uint16Array(indices);

const posBytes = Buffer.from(posArr.buffer);
const normBytes = Buffer.from(normArr.buffer);
const idxBytes = Buffer.from(idxArr.buffer);
const buffer = Buffer.concat([posBytes, normBytes, idxBytes]);

// POSITIONアクセサに必須のmin/max
const min = [Infinity, Infinity, Infinity];
const max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < positions.length; i += 3) {
  for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
}

const vertexCount = positions.length / 3;

const gltf = {
  asset: { version: "2.0", generator: "comment-game-generator sample model script" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0, name: "chikuwa" }],
  meshes: [
    {
      name: "chikuwa",
      primitives: [
        {
          attributes: { POSITION: 0, NORMAL: 1 },
          indices: 2,
          material: 0,
        },
      ],
    },
  ],
  materials: [
    {
      name: "chikuwaSkin",
      pbrMetallicRoughness: {
        baseColorFactor: [0.93, 0.78, 0.55, 1],
        metallicFactor: 0,
        roughnessFactor: 0.85,
      },
    },
  ],
  buffers: [
    {
      byteLength: buffer.length,
      uri: `data:application/octet-stream;base64,${buffer.toString("base64")}`,
    },
  ],
  bufferViews: [
    { buffer: 0, byteOffset: 0, byteLength: posBytes.length, target: 34962 },
    { buffer: 0, byteOffset: posBytes.length, byteLength: normBytes.length, target: 34962 },
    {
      buffer: 0,
      byteOffset: posBytes.length + normBytes.length,
      byteLength: idxBytes.length,
      target: 34963,
    },
  ],
  accessors: [
    { bufferView: 0, componentType: 5126, count: vertexCount, type: "VEC3", min, max },
    { bufferView: 1, componentType: 5126, count: vertexCount, type: "VEC3" },
    { bufferView: 2, componentType: 5123, count: indices.length, type: "SCALAR" },
  ],
};

const outDir = join(__dirname, "..", "public", "models");
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "chikuwa.gltf");
writeFileSync(outPath, JSON.stringify(gltf));
console.log(`written: ${outPath} (${buffer.length} bytes binary, ${vertexCount} verts)`);
