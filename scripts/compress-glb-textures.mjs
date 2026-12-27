import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const targetGlb = process.argv[2] ?? join(process.cwd(), 'public', 'models', 'showcase', 'storefronts_shells.glb');
const maxDim = Number(process.argv[3] ?? '1024');
const qScale = Number(process.argv[4] ?? '4'); // ffmpeg mjpeg 2=best..31=worst
const tmpDir = join(process.cwd(), '.tmp_glb_opt');

mkdirSync(tmpDir, { recursive: true });
const raw = readFileSync(targetGlb);
const magic = raw.toString('ascii', 0, 4);
if (magic !== 'glTF') throw new Error(`Not a GLB: ${targetGlb}`);

const version = raw.readUInt32LE(4);
const jsonLen = raw.readUInt32LE(12);
const jsonChunkType = raw.readUInt32LE(16);
if (jsonChunkType !== 0x4e4f534a) throw new Error('Missing JSON chunk');
const gltf = JSON.parse(raw.toString('utf8', 20, 20 + jsonLen));

const binOffset = 20 + jsonLen;
const binLen = raw.readUInt32LE(binOffset);
const binChunkType = raw.readUInt32LE(binOffset + 4);
if (binChunkType !== 0x004e4942) throw new Error('Missing BIN chunk');
const binData = raw.subarray(binOffset + 8, binOffset + 8 + binLen);

const imageBufferViews = new Set((gltf.images || []).filter((i) => i.bufferView !== undefined).map((i) => i.bufferView));
const chunks = [];
let cursor = 0;
let compressedCount = 0;

for (let i = 0; i < (gltf.bufferViews || []).length; i++) {
    const bv = gltf.bufferViews[i];
    const start = bv.byteOffset ?? 0;
    const len = bv.byteLength;
    let slice = binData.subarray(start, start + len);

    if (imageBufferViews.has(i) && len > 200 * 1024) {
        const imgEntry = gltf.images.find((im) => im.bufferView === i);
        const ext = imgEntry?.mimeType === 'image/png' ? 'png' : 'jpg';
        const inFile = join(tmpDir, `in_${i}.${ext}`);
        const outFile = join(tmpDir, `out_${i}.jpg`);
        writeFileSync(inFile, slice);
        try {
            execFileSync(
                'ffmpeg',
                [
                    '-y', '-loglevel', 'error',
                    '-i', inFile,
                    '-vf', `scale='min(${maxDim},iw)':'min(${maxDim},ih)':force_original_aspect_ratio=decrease`,
                    '-q:v', String(qScale),
                    outFile,
                ],
                { stdio: 'pipe' },
            );
            const opt = readFileSync(outFile);
            if (opt.length > 0 && opt.length < slice.length) {
                slice = opt;
                if (imgEntry) imgEntry.mimeType = 'image/jpeg';
                compressedCount++;
            }
        } catch {
            // Keep original bytes if ffmpeg fails on an image
        }
    }

    // 4-byte align each bufferView inside BIN chunk
    const pad = (4 - (cursor % 4)) % 4;
    if (pad > 0) {
        chunks.push(Buffer.alloc(pad));
        cursor += pad;
    }
    bv.byteOffset = cursor;
    bv.byteLength = slice.length;
    chunks.push(Buffer.from(slice));
    cursor += slice.length;
}

const finalPad = (4 - (cursor % 4)) % 4;
if (finalPad > 0) {
    chunks.push(Buffer.alloc(finalPad));
    cursor += finalPad;
}
const newBin = Buffer.concat(chunks, cursor);
if (gltf.buffers?.[0]) gltf.buffers[0].byteLength = newBin.length;

let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
if (jsonPad > 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);

const totalLen = 12 + 8 + jsonBuf.length + 8 + newBin.length;
const header = Buffer.alloc(20);
header.write('glTF', 0, 'ascii');
header.writeUInt32LE(version, 4);
header.writeUInt32LE(totalLen, 8);
header.writeUInt32LE(jsonBuf.length, 12);
header.writeUInt32LE(0x4e4f534a, 16);

const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(newBin.length, 0);
binHeader.writeUInt32LE(0x004e4942, 4);

const beforeMB = (raw.length / 1048576).toFixed(2);
writeFileSync(targetGlb, Buffer.concat([header, jsonBuf, binHeader, newBin]));
const afterMB = (totalLen / 1048576).toFixed(2);
if (existsSync(tmpDir)) rmSync(tmpDir, { recursive: true, force: true });
console.log(`COMPRESSED ${targetGlb}: ${beforeMB} MB -> ${afterMB} MB (textures=${compressedCount}, maxDim=${maxDim}, q=${qScale})`);
