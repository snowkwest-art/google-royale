/**
 * Prefix sums with a leading zero. Constructor O(n), query O(1).
 */
export class LevelLedger {
  #prefix;

  /** @param {number[]} changes */
  constructor(changes) {
    this.#prefix = new Array(changes.length + 1);
    this.#prefix[0] = 0;
    for (let i = 0; i < changes.length; i++) {
      this.#prefix[i + 1] = this.#prefix[i] + changes[i];
    }
  }

  /**
   * @param {number} from
   * @param {number} to
   * @returns {number}
   */
  netChange(from, to) {
    return this.#prefix[to + 1] - this.#prefix[from];
  }
}
