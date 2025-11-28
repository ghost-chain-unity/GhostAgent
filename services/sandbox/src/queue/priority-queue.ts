import type { QueuedJob, JobPriorityLevel } from './types.js';

export interface PriorityComparator<T> {
  (a: T, b: T): number;
}

export class PriorityQueue<T> {
  private heap: T[] = [];
  private readonly comparator: PriorityComparator<T>;

  constructor(comparator: PriorityComparator<T>) {
    this.comparator = comparator;
  }

  get size(): number {
    return this.heap.length;
  }

  get isEmpty(): boolean {
    return this.heap.length === 0;
  }

  insert(item: T): void {
    this.heap.push(item);
    this.bubbleUp(this.heap.length - 1);
  }

  extractMin(): T | undefined {
    if (this.isEmpty) {
      return undefined;
    }

    const min = this.heap[0];
    const last = this.heap.pop();

    if (!this.isEmpty && last !== undefined) {
      this.heap[0] = last;
      this.bubbleDown(0);
    }

    return min;
  }

  peek(): T | undefined {
    return this.heap[0];
  }

  remove(predicate: (item: T) => boolean): T | undefined {
    const index = this.heap.findIndex(predicate);
    if (index === -1) {
      return undefined;
    }

    const item = this.heap[index];
    const last = this.heap.pop();

    if (index < this.heap.length && last !== undefined) {
      this.heap[index] = last;
      const parentIndex = this.getParentIndex(index);
      const current = this.heap[index];
      const parent = this.heap[parentIndex];
      if (index > 0 && current !== undefined && parent !== undefined && this.comparator(current, parent) < 0) {
        this.bubbleUp(index);
      } else {
        this.bubbleDown(index);
      }
    }

    return item;
  }

  find(predicate: (item: T) => boolean): T | undefined {
    return this.heap.find(predicate);
  }

  findAll(predicate: (item: T) => boolean): T[] {
    return this.heap.filter(predicate);
  }

  update(predicate: (item: T) => boolean, updater: (item: T) => T): boolean {
    const index = this.heap.findIndex(predicate);
    if (index === -1) {
      return false;
    }

    const currentItem = this.heap[index];
    if (currentItem === undefined) {
      return false;
    }

    this.heap[index] = updater(currentItem);
    
    const parentIndex = this.getParentIndex(index);
    const updated = this.heap[index];
    const parent = this.heap[parentIndex];
    if (index > 0 && updated !== undefined && parent !== undefined && this.comparator(updated, parent) < 0) {
      this.bubbleUp(index);
    } else {
      this.bubbleDown(index);
    }

    return true;
  }

  toArray(): T[] {
    return [...this.heap].sort(this.comparator);
  }

  clear(): void {
    this.heap = [];
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parentIndex = this.getParentIndex(index);
      const current = this.heap[index];
      const parent = this.heap[parentIndex];
      if (current === undefined || parent === undefined || this.comparator(current, parent) >= 0) {
        break;
      }
      this.swap(index, parentIndex);
      index = parentIndex;
    }
  }

  private bubbleDown(index: number): void {
    const length = this.heap.length;

    while (true) {
      const leftIndex = this.getLeftChildIndex(index);
      const rightIndex = this.getRightChildIndex(index);
      let smallest = index;

      const smallestItem = this.heap[smallest];
      const leftItem = this.heap[leftIndex];
      const rightItem = this.heap[rightIndex];

      if (leftIndex < length && leftItem !== undefined && smallestItem !== undefined && this.comparator(leftItem, smallestItem) < 0) {
        smallest = leftIndex;
      }

      const currentSmallest = this.heap[smallest];
      if (rightIndex < length && rightItem !== undefined && currentSmallest !== undefined && this.comparator(rightItem, currentSmallest) < 0) {
        smallest = rightIndex;
      }

      if (smallest === index) {
        break;
      }

      this.swap(index, smallest);
      index = smallest;
    }
  }

  private getParentIndex(index: number): number {
    return Math.floor((index - 1) / 2);
  }

  private getLeftChildIndex(index: number): number {
    return 2 * index + 1;
  }

  private getRightChildIndex(index: number): number {
    return 2 * index + 2;
  }

  private swap(i: number, j: number): void {
    const temp = this.heap[i];
    const itemJ = this.heap[j];
    if (temp !== undefined && itemJ !== undefined) {
      this.heap[i] = itemJ;
      this.heap[j] = temp;
    }
  }
}

export function createJobComparator(): PriorityComparator<QueuedJob> {
  return (a: QueuedJob, b: QueuedJob): number => {
    const effectivePriorityA = Math.max(0, a.priority - a.starvationScore);
    const effectivePriorityB = Math.max(0, b.priority - b.starvationScore);

    if (effectivePriorityA !== effectivePriorityB) {
      return effectivePriorityA - effectivePriorityB;
    }

    return a.queuedAt.getTime() - b.queuedAt.getTime();
  };
}

export class JobPriorityQueue {
  private readonly queue: PriorityQueue<QueuedJob>;

  constructor() {
    this.queue = new PriorityQueue<QueuedJob>(createJobComparator());
  }

  get size(): number {
    return this.queue.size;
  }

  get isEmpty(): boolean {
    return this.queue.isEmpty;
  }

  enqueue(job: QueuedJob): void {
    this.queue.insert(job);
  }

  dequeue(): QueuedJob | undefined {
    return this.queue.extractMin();
  }

  peek(): QueuedJob | undefined {
    return this.queue.peek();
  }

  remove(jobId: string): QueuedJob | undefined {
    return this.queue.remove((job) => job.id === jobId);
  }

  find(jobId: string): QueuedJob | undefined {
    return this.queue.find((job) => job.id === jobId);
  }

  findByPriority(priority: JobPriorityLevel): QueuedJob[] {
    return this.queue.findAll((job) => job.priority === priority);
  }

  updatePriority(jobId: string, newPriority: JobPriorityLevel): boolean {
    return this.queue.update(
      (job) => job.id === jobId,
      (job) => ({ ...job, priority: newPriority })
    );
  }

  updateStarvationScore(jobId: string, score: number): boolean {
    return this.queue.update(
      (job) => job.id === jobId,
      (job) => ({ ...job, starvationScore: score })
    );
  }

  boostStarvedJobs(thresholdMs: number, boostAmount: number): number {
    const now = Date.now();
    let boostedCount = 0;

    const jobs = this.queue.toArray();
    for (const job of jobs) {
      const waitTime = now - job.queuedAt.getTime();
      if (waitTime > thresholdMs && job.starvationScore < job.priority) {
        const newScore = Math.min(job.priority, job.starvationScore + boostAmount);
        if (this.updateStarvationScore(job.id, newScore)) {
          boostedCount++;
        }
      }
    }

    return boostedCount;
  }

  toArray(): QueuedJob[] {
    return this.queue.toArray();
  }

  clear(): void {
    this.queue.clear();
  }
}
