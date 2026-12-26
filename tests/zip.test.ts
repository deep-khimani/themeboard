/*
 * What: a test of the zip writer.
 * Why:  one wrong byte and the user's download cannot be opened.
 * How:  reads the archive the way an unzip program does, from the end, and compares checksums
 *       with the ones from Node.
 * Connected files: src/lib/zip.ts.
 * Imports:
 *   - crc32: Node's own checksum
 *   - vitest: test functions
 *   - zip: the function under test
 */
import { crc32 } from 'node:zlib';
import { expect, it } from 'vitest';
import { zip } from '../src/lib/zip.ts';

it('packs files so that they come out the same', async () => {
  const files = [
    { name: 'index.html', text: '<p>Grüße 🎉</p>\n' },
    { name: 'empty.css', text: '' },
    { name: 'größe.js', text: 'x'.repeat(70_000) },
  ];
  const bytes = Buffer.from(await zip(files, new Date(2026, 11, 26, 13, 45, 30)).arrayBuffer());

  // The last 22 bytes say how many files there are and where their list starts.
  const end = bytes.subarray(-22);
  expect(end.readUInt32LE(0)).toBe(0x06054b50);
  expect([end.readUInt16LE(8), end.readUInt16LE(10)]).toEqual([3, 3]);
  let at = end.readUInt32LE(16);
  expect(at + end.readUInt32LE(12)).toBe(bytes.length - 22);

  const unpacked = files.map(() => {
    expect(bytes.readUInt32LE(at)).toBe(0x02014b50);
    const [crc, packed, size] = [16, 20, 24].map((field) => bytes.readUInt32LE(at + field));
    const nameLength = bytes.readUInt16LE(at + 28);
    const start = bytes.readUInt32LE(at + 42);
    const name = bytes.subarray(at + 46, at + 46 + nameLength);
    // The time in the list: 26 December 2026, 13:45:30.
    expect([bytes.readUInt16LE(at + 12), bytes.readUInt16LE(at + 14)]).toEqual([(13 << 11) | (45 << 5) | 15, (46 << 9) | (12 << 5) | 26]);
    at += 46 + nameLength;

    // The record in front of the file has to say the same.
    expect(bytes.readUInt32LE(start)).toBe(0x04034b50);
    expect(bytes.readUInt32LE(start + 14)).toBe(crc);
    expect(bytes.subarray(start + 30, start + 30 + nameLength)).toEqual(name);
    const data = bytes.subarray(start + 30 + nameLength, start + 30 + nameLength + size);
    expect(packed).toBe(size);
    expect(crc32(data)).toBe(crc);
    return { name: name.toString(), text: data.toString() };
  });
  expect(unpacked).toEqual(files);
});
