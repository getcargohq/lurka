import 'server-only';
import { deflateSync } from 'node:zlib';

/** CRC-32 over PNG chunk bytes, from the standard polynomial. */
const CRC_TABLE = Array.from({ length: 256 }, (_, index) =>
  Array.from({ length: 8 }).reduce<number>(
    (value) => ((value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1),
    index
  )
);

/**
 * RGBA bytes as a PNG data URL, each pixel scaled up `scale` times without smoothing: the card
 * renderer has no canvas, so the sky and the faces are painted in code and encoded here.
 */
export function encodePixelPNG(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  scale: number
): string {
  const outWidth = width * scale;
  const rows = Array.from({ length: height * scale }, (_, outY) => {
    const y = Math.floor(outY / scale);
    const row = Buffer.alloc(1 + outWidth * 3);
    // A row repeating the one above is all zeros under the Up filter, which deflates to nothing.
    if (outY % scale !== 0) {
      row[0] = 2;
      return row;
    }
    Array.from({ length: outWidth }).forEach((__, outX) => {
      const from = (y * width + Math.floor(outX / scale)) * 4;
      row.set(rgba.subarray(from, from + 3), 1 + outX * 3);
    });
    return row;
  });
  const header = Buffer.alloc(13);
  header.writeUInt32BE(outWidth, 0);
  header.writeUInt32BE(height * scale, 4);
  header[8] = 8;
  header[9] = 2;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    getChunk('IHDR', header),
    getChunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })),
    getChunk('IEND', Buffer.alloc(0))
  ]);
  return `data:image/png;base64,${png.toString('base64')}`;
}

function getCrc(bytes: Buffer): number {
  return (
    (bytes.reduce((crc, byte) => getCrcEntry((crc ^ byte) & 0xff) ^ (crc >>> 8), 0xffffffff) ^
      0xffffffff) >>>
    0
  );
}

function getChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(getCrc(body));
  return Buffer.concat([length, body, crc]);
}

/** The table holds all 256 bytes, so a byte masked to 0xff always has an entry. */
function getCrcEntry(byte: number): number {
  const entry = CRC_TABLE[byte];
  if (entry === undefined) throw new RangeError(`No CRC entry for ${byte}.`);
  return entry;
}
