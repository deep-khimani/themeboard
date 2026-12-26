/*
 * What: packs text files into one .zip file.
 * Why:  an export can have several files, and browsers offer no way to write a zip.
 * How:  stores the files without compressing them, which needs only three kinds of records: one
 *       before each file, one per file in the list at the end, and one that closes the archive.
 * Connected files: studio/ExportDialog.tsx (downloads), tests/zip.test.ts (checks the bytes).
 * Imports: none.
 */

/** Part of every checksum: the result for each of the 256 possible bytes, worked out once. */
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

/** The checksum (CRC-32) that zip programs compare after unpacking. */
function checksum(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  // ">>> 0" makes the result a positive number.
  return (crc ^ 0xffffffff) >>> 0;
}

/** Writes numbers as bytes, lowest byte first. Each comes with its size in bytes. */
function pack(...numbers: [size: 2 | 4, value: number][]): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(numbers.flatMap(([size, value]) => Array.from({ length: size }, (_, at) => (value >>> (8 * at)) & 0xff)));
}

/** Packs files into a zip archive. */
export function zip(files: readonly { name: string; text: string }[], now = new Date()): Blob {
  // Zip counts years from 1980 and seconds in steps of two.
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

  const contents: Uint8Array<ArrayBuffer>[] = [];
  const list: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const data = new TextEncoder().encode(file.text);
    // Needs version 2.0, names are UTF-8 (0x800), not compressed (0), then time and sizes.
    const shared = pack([2, 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, checksum(data)], [4, data.length], [4, data.length], [2, name.length], [2, 0]);
    const head = pack([4, 0x04034b50]);
    contents.push(head, shared, name, data);
    // The list repeats this and adds where the file starts; the zeros are fields nobody needs here.
    list.push(pack([4, 0x02014b50], [2, 20]), shared, pack([2, 0], [2, 0], [2, 0], [4, 0], [4, offset]), name);
    offset += head.length + shared.length + name.length + data.length;
  }
  const listSize = list.reduce((sum, part) => sum + part.length, 0);
  const end = pack([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, listSize], [4, offset], [2, 0]);
  return new Blob([...contents, ...list, end], { type: 'application/zip' });
}
