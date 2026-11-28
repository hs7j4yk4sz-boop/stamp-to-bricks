// Ethereum keccak256 (Keccak-f[1600], rate 136, 0x01 padding) with BigInt lanes, no dependency.
// The stamp generator draws every choice from keccak256(abi.encode(seed, index)).
const M64 = (1n << 64n) - 1n;
const RC = [
  0x1n, 0x8082n, 0x800000000000808an, 0x8000000080008000n, 0x808bn, 0x80000001n, 0x8000000080008081n,
  0x8000000000008009n, 0x8an, 0x88n, 0x80008009n, 0x8000000an, 0x8000808bn, 0x800000000000008bn,
  0x8000000000008089n, 0x8000000000008003n, 0x8000000000008002n, 0x8000000000000080n, 0x800an,
  0x800000008000000an, 0x8000000080008081n, 0x8000000000008080n, 0x80000001n, 0x8000000080008008n,
];
// rho offsets, lane index x + 5y
const RHO = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14];
const rot = (v: bigint, n: number) => (n ? ((v << BigInt(n)) | (v >> BigInt(64 - n))) & M64 : v);

function permute(s: bigint[]) {
  const c = new Array<bigint>(5), b = new Array<bigint>(25);
  for (const rc of RC) {
    for (let x = 0; x < 5; x++) c[x] = s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20];
    for (let x = 0; x < 5; x++) {
      const d = c[(x + 4) % 5] ^ rot(c[(x + 1) % 5], 1);
      for (let y = 0; y < 25; y += 5) s[x + y] ^= d;
    }
    for (let x = 0; x < 5; x++)
      for (let y = 0; y < 5; y++) b[y + 5 * ((2 * x + 3 * y) % 5)] = rot(s[x + 5 * y], RHO[x + 5 * y]);
    for (let y = 0; y < 25; y += 5)
      for (let x = 0; x < 5; x++) s[x + y] = b[x + y] ^ (~b[(x + 1) % 5 + y] & M64 & b[(x + 2) % 5 + y]);
    s[0] ^= rc;
  }
}

/** keccak256 of `bytes`, as a 256-bit bigint (big-endian reading of the digest). */
export function keccak256(bytes: Uint8Array): bigint {
  const R = 136, buf = new Uint8Array(Math.ceil((bytes.length + 1) / R) * R);
  buf.set(bytes);
  buf[bytes.length] ^= 0x01;
  buf[buf.length - 1] ^= 0x80;
  const s = new Array<bigint>(25).fill(0n);
  for (let o = 0; o < buf.length; o += R) {
    for (let i = 0; i < R / 8; i++) {
      let lane = 0n;
      for (let k = 7; k >= 0; k--) lane = (lane << 8n) | BigInt(buf[o + 8 * i + k]);
      s[i] ^= lane;
    }
    permute(s);
  }
  let out = 0n;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 8; k++) out = (out << 8n) | ((s[i] >> BigInt(8 * k)) & 0xffn);
  return out;
}

/** keccak256(abi.encode(uint256 a, uint256 b)) */
export function hashPair(a: bigint, b: bigint): bigint {
  const bytes = new Uint8Array(64);
  for (let k = 31; k >= 0; k--) {
    bytes[k] = Number(a & 0xffn); a >>= 8n;
    bytes[32 + k] = Number(b & 0xffn); b >>= 8n;
  }
  return keccak256(bytes);
}
