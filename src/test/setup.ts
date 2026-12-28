import "@testing-library/jest-dom/vitest";

/*
 * React Flow measures its container and nodes with browser APIs that jsdom
 * does not implement. These stand-ins report a fixed size, which is enough for
 * it to render nodes in tests. Nothing here affects the app itself.
 */
class ResizeObserverStub implements ResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}

  // Reported asynchronously, as in a browser: React Flow is not ready to
  // receive measurements until it has finished mounting.
  observe(target: Element) {
    queueMicrotask(() =>
      this.callback([{ target } as ResizeObserverEntry], this),
    );
  }
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub;

class DOMMatrixReadOnlyStub {
  m22: number;

  constructor(transform?: string) {
    const scale = transform?.match(/scale\(([0-9.]+)\)/)?.[1];
    this.m22 = scale === undefined ? 1 : Number(scale);
  }
}
globalThis.DOMMatrixReadOnly =
  DOMMatrixReadOnlyStub as unknown as typeof DOMMatrixReadOnly;

Object.defineProperties(HTMLElement.prototype, {
  offsetWidth: { configurable: true, get: () => 200 },
  offsetHeight: { configurable: true, get: () => 60 },
});
