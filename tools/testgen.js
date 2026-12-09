// Test data generators for tests.json. Pure ES module: runs in Node and in a Web Worker.
// Any value in "args" / "expected" may be a generator object { "$gen": <name>, ...params }.
// Generators are deterministic (seeded), so a perf case always produces the same input.
//
//   { "$gen": "range", "start": 0, "end": 5, "step": 1 }          -> [0,1,2,3,4]
//   { "$gen": "repeat", "value": "ab", "count": 3 }                 -> "ababab"
//   { "$gen": "repeat", "value": 7, "count": 3 }                    -> [7,7,7]
//   { "$gen": "repeat", "value": "op", "count": 2, "as": "array" }  -> ["op","op"]
//   { "$gen": "cycle", "values": [1, -1], "n": 5 }                  -> [1,-1,1,-1,1]
//   { "$gen": "randomInts", "n": 4, "min": -9, "max": 9, "seed": 1 }
//   { "$gen": "randomString", "n": 6, "alphabet": "abc", "seed": 2 }
//   { "$gen": "shuffle", "of": <array|string|generator>, "seed": 3 }
//   { "$gen": "reverse", "of": <array|string|generator> }
//   { "$gen": "concat", "parts": [<array|string|generator>, ...] }
//   { "$gen": "zip", "of": [<array|generator>, ...] }               -> [[a0,b0],[a1,b1],...] (shortest length)

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray(arr, seed) {
  const rnd = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const generators = {
  range({ start = 0, end, step = 1 }) {
    const out = [];
    for (let x = start; step > 0 ? x < end : x > end; x += step) out.push(x);
    return out;
  },
  repeat({ value, count, as }) {
    const v = resolve(value);
    if (typeof v === 'string' && as !== 'array') return v.repeat(count);
    return Array.from({ length: count }, () => structuredClone(v));
  },
  cycle({ values, n }) {
    const vs = resolve(values);
    return Array.from({ length: n }, (_, i) => structuredClone(vs[i % vs.length]));
  },
  randomInts({ n, min, max, seed = 1 }) {
    const rnd = mulberry32(seed);
    return Array.from({ length: n }, () => min + Math.floor(rnd() * (max - min + 1)));
  },
  randomString({ n, alphabet = 'abcdefghijklmnopqrstuvwxyz', seed = 1 }) {
    const rnd = mulberry32(seed);
    let s = '';
    for (let i = 0; i < n; i++) s += alphabet[Math.floor(rnd() * alphabet.length)];
    return s;
  },
  shuffle({ of, seed = 1 }) {
    const value = resolve(of);
    if (typeof value === 'string') return shuffleArray([...value], seed).join('');
    return shuffleArray(value.slice(), seed);
  },
  reverse({ of }) {
    const value = resolve(of);
    if (typeof value === 'string') return [...value].reverse().join('');
    return value.slice().reverse();
  },
  zip({ of }) {
    const columns = of.map(resolve);
    const n = Math.min(...columns.map((c) => c.length));
    return Array.from({ length: n }, (_, i) => columns.map((c) => c[i]));
  },
  concat({ parts }) {
    const values = parts.map(resolve);
    if (typeof values[0] === 'string') return values.join('');
    return values.flat();
  },
};

/** Recursively replace every { $gen } object with generated data. */
export function resolve(value) {
  if (Array.isArray(value)) return value.map(resolve);
  if (value && typeof value === 'object') {
    if ('$gen' in value) {
      const gen = generators[value.$gen];
      if (!gen) throw new Error(`Unknown generator: ${value.$gen}`);
      return gen(value);
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v)]));
  }
  return value;
}

export const generatorNames = Object.keys(generators);
