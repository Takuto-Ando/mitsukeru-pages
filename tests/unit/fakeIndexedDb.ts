// Minimal in-memory IndexedDB for unit tests. It implements only what
// src/replica/storage.ts uses (open/upgrade, get/getKey/getAll/put, cursors, one
// compound index), with the browser guarantee that matters for concurrency
// tests: transactions run one at a time in creation order and a request
// issued from a success handler joins the same transaction. Two callers
// therefore interleave at transaction boundaries, exactly like two tabs
// sharing one database.

type Handler = (() => void) | null;
type FakeCursor = { value: Record<string, unknown>; continue(): void };

export class FakeRequest<T = unknown> {
  result!: T;
  error: unknown = null;
  onsuccess: Handler = null;
  onerror: Handler = null;
  onupgradeneeded: Handler = null;
}

type DbState = {
  stores: Map<string, Map<string, Record<string, unknown>>>;
  keyPaths: Map<string, string>;
  indexes: Map<string, string[]>;
  queue: FakeTransaction[];
  active: boolean;
};

const registry = new Map<string, DbState>();

export function resetFakeIndexedDb() {
  registry.clear();
}

function clone<T>(value: T): T {
  return value === undefined ? value : structuredClone(value);
}

function pump(state: DbState) {
  if (state.active) return;
  const tx = state.queue.shift();
  if (!tx) return;
  state.active = true;
  tx.start();
}

class FakeTransaction {
  oncomplete: Handler = null;
  onabort: Handler = null;
  onerror: Handler = null;
  error: unknown = null;
  private jobs: Array<() => void> = [];
  private stores = new Map<string, FakeObjectStore>();
  private finished = false;

  constructor(
    private state: DbState,
    readonly mode: string,
  ) {}

  objectStore(name: string) {
    let store = this.stores.get(name);
    if (!store) {
      store = new FakeObjectStore(this.state, this, name);
      this.stores.set(name, store);
    }
    return store;
  }

  enqueue<T>(run: () => T, request = new FakeRequest<T>()): FakeRequest<T> {
    this.jobs.push(() => {
      try {
        request.result = run();
        request.onsuccess?.();
      } catch (error) {
        request.error = error;
        this.error = error;
        request.onerror?.();
        this.finish(false);
      }
    });
    return request;
  }

  start() {
    const step = () => {
      if (this.finished) return;
      const job = this.jobs.shift();
      if (!job) {
        this.finish(true);
        return;
      }
      job();
      queueMicrotask(step);
    };
    queueMicrotask(step);
  }

  abort() {
    this.jobs = [];
    this.finish(false);
  }

  private finish(completed: boolean) {
    if (this.finished) return;
    this.finished = true;
    this.state.active = false;
    if (completed) this.oncomplete?.();
    else {
      this.onerror?.();
      this.onabort?.();
    }
    pump(this.state);
  }
}

class FakeIndex {
  constructor(
    private state: DbState,
    private tx: FakeTransaction,
    private storeName: string,
    private indexName: string,
  ) {}

  getAll(key: unknown[]) {
    return this.tx.enqueue(() => {
      const keyPath =
        this.state.indexes.get(`${this.storeName}:${this.indexName}`) ?? [];
      const values = [
        ...(this.state.stores.get(this.storeName)?.values() ?? []),
      ];
      return values
        .filter((value) => keyPath.every((field, i) => value[field] === key[i]))
        .map(clone);
    });
  }
}

class FakeObjectStore {
  constructor(
    private state: DbState,
    private tx: FakeTransaction | null,
    private name: string,
  ) {}

  private data() {
    let map = this.state.stores.get(this.name);
    if (!map) {
      map = new Map();
      this.state.stores.set(this.name, map);
    }
    return map;
  }

  private keyOf(value: Record<string, unknown>) {
    return String(value[this.state.keyPaths.get(this.name) ?? "id"]);
  }

  get(key: string) {
    return this.tx!.enqueue(() => clone(this.data().get(String(key))));
  }

  getKey(key: string) {
    return this.tx!.enqueue(() =>
      this.data().has(String(key)) ? key : undefined,
    );
  }

  getAll() {
    return this.tx!.enqueue(() => [...this.data().values()].map(clone));
  }

  openCursor() {
    const tx = this.tx!;
    let rows: IterableIterator<Record<string, unknown>> | undefined;
    const next = (): FakeCursor | null => {
      rows ??= this.data().values();
      const item = rows.next();
      if (item.done) return null;
      return {
        value: clone(item.value),
        continue: () => {
          tx.enqueue(next, request);
        },
      };
    };
    const request = tx.enqueue(next);
    return request;
  }

  put(value: Record<string, unknown>) {
    return this.tx!.enqueue(() => {
      const key = this.keyOf(value);
      this.data().set(key, clone(value));
      return key;
    });
  }

  index(indexName: string) {
    return new FakeIndex(this.state, this.tx!, this.name, indexName);
  }

  createIndex(indexName: string, keyPath: string[]) {
    this.state.indexes.set(`${this.name}:${indexName}`, keyPath);
    return {};
  }
}

class FakeDatabase {
  onversionchange: Handler = null;
  readonly objectStoreNames: { contains: (name: string) => boolean };

  constructor(private state: DbState) {
    this.objectStoreNames = {
      contains: (name: string) => this.state.keyPaths.has(name),
    };
  }

  createObjectStore(name: string, options: { keyPath: string }) {
    this.state.keyPaths.set(name, options.keyPath);
    if (!this.state.stores.has(name)) this.state.stores.set(name, new Map());
    return new FakeObjectStore(this.state, null, name);
  }

  transaction(_names: string | string[], mode = "readonly") {
    const tx = new FakeTransaction(this.state, mode);
    this.state.queue.push(tx);
    pump(this.state);
    return tx;
  }

  close() {}
}

export function installFakeIndexedDb() {
  return {
    open(name: string) {
      const request = new FakeRequest<FakeDatabase>();
      queueMicrotask(() => {
        let state = registry.get(name);
        const isNew = !state;
        if (!state) {
          state = {
            stores: new Map(),
            keyPaths: new Map(),
            indexes: new Map(),
            queue: [],
            active: false,
          };
          registry.set(name, state);
        }
        request.result = new FakeDatabase(state);
        if (isNew) request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  };
}
