export class LuckyDraw {
  #values = [];
  #indexOf = new Map();

  add(id) {
    if (this.#indexOf.has(id)) return false;
    this.#indexOf.set(id, this.#values.length);
    this.#values.push(id);
    return true;
  }

  remove(id) {
    if (!this.#indexOf.has(id)) return false;
    const i = this.#indexOf.get(id);
    const last = this.#values[this.#values.length - 1];
    this.#values[i] = last;
    this.#indexOf.set(last, i);
    this.#values.pop();
    this.#indexOf.delete(id);
    return true;
  }

  draw() {
    return this.#values[Math.floor(Math.random() * this.#values.length)];
  }
}
