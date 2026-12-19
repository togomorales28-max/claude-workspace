// Convierte una TTF a formato typeface de Three.js (para TextGeometry)
import fs from "fs";
import { TTFLoader } from "three/examples/jsm/loaders/TTFLoader.js";
const buf = fs.readFileSync(process.argv[2]);
const json = new TTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
fs.writeFileSync(process.argv[3], JSON.stringify(json));
console.log("glyphs:", Object.keys(json.glyphs).length);
