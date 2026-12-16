class Queue {
  #items = [];
  #head = 0;

  enqueue(x) { this.#items.push(x); }
  dequeue() { return this.#items[this.#head++]; }
  front() { return this.#items[this.#head]; }
  get size() { return this.#items.length - this.#head; }
}

export class StackFromQueue {
  #q = new Queue();

  push(x) {
    this.#q.enqueue(x);
    for (let i = 1; i < this.#q.size; i++) this.#q.enqueue(this.#q.dequeue());
  }

  pop() { return this.#q.dequeue(); }

  top() { return this.#q.front(); }

  empty() { return this.#q.size === 0; }
}
