// MinHeap — the single heap implementation shared by every problem.
// Min-heap by default; pass a comparator for a max-heap or custom order:
//   new MinHeap((a, b) => b - a)            // max-heap of numbers
//   new MinHeap((a, b) => a[0] - b[0])      // min-heap of [dist, node] pairs
// compare(a, b) < 0 means "a comes out first".

export class MinHeap {
  #data = [];
  #compare;

  constructor(compare = (a, b) => a - b) {
    this.#compare = compare;
  }

  /** Build a heap from an iterable in O(n) (bottom-up heapify). */
  static from(items, compare) {
    const heap = new MinHeap(compare);
    heap.#data = Array.from(items);
    for (let i = (heap.#data.length >> 1) - 1; i >= 0; i--) heap.#siftDown(i);
    return heap;
  }

  get size() {
    return this.#data.length;
  }

  isEmpty() {
    return this.#data.length === 0;
  }

  /** Smallest element without removing it; undefined if empty. O(1). */
  peek() {
    return this.#data[0];
  }

  /** O(log n). */
  push(value) {
    this.#data.push(value);
    this.#siftUp(this.#data.length - 1);
    return this.#data.length;
  }

  /** Remove and return the smallest element; undefined if empty. O(log n). */
  pop() {
    const data = this.#data;
    if (data.length === 0) return undefined;
    const top = data[0];
    const last = data.pop();
    if (data.length > 0) {
      data[0] = last;
      this.#siftDown(0);
    }
    return top;
  }

  /** push then pop in one sift — handy for "keep k best" loops. O(log n). */
  pushPop(value) {
    const data = this.#data;
    if (data.length > 0 && this.#compare(data[0], value) < 0) {
      const top = data[0];
      data[0] = value;
      this.#siftDown(0);
      return top;
    }
    return value;
  }

  /** Copy of the internal array (heap order, not sorted). */
  toArray() {
    return this.#data.slice();
  }

  #siftUp(i) {
    const data = this.#data;
    const item = data[i];
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.#compare(item, data[parent]) >= 0) break;
      data[i] = data[parent];
      i = parent;
    }
    data[i] = item;
  }

  #siftDown(i) {
    const data = this.#data;
    const n = data.length;
    const item = data[i];
    while (true) {
      const left = 2 * i + 1;
      if (left >= n) break;
      const right = left + 1;
      const child =
        right < n && this.#compare(data[right], data[left]) < 0 ? right : left;
      if (this.#compare(data[child], item) >= 0) break;
      data[i] = data[child];
      i = child;
    }
    data[i] = item;
  }
}
