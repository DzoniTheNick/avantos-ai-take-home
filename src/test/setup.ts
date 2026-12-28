import "@testing-library/jest-dom/vitest";

/*
 * React Flow measures its canvas and nodes with browser APIs that jsdom does
 * not implement. These stand-ins give the canvas a window-like size and every
 * node a card-like size, so React Flow lays the graph out in tests much as it
 * would in a browser. Nothing here affects the app itself.
 */
const CANVAS_SIZE = { width: 1200, height: 400 };
const NODE_SIZE = { width: 240, height: 70 };

function stubbedSize(element: HTMLElement) {
  if (element.matches(".react-flow, .react-flow__renderer")) return CANVAS_SIZE;
  if (element.matches(".react-flow__node")) return NODE_SIZE;
  return { width: 0, height: 0 };
}

Object.defineProperties(HTMLElement.prototype, {
  offsetWidth: {
    configurable: true,
    get(this: HTMLElement) {
      return stubbedSize(this).width;
    },
  },
  offsetHeight: {
    configurable: true,
    get(this: HTMLElement) {
      return stubbedSize(this).height;
    },
  },
});

class ResizeObserverStub implements ResizeObserver {
  private pending: Element[] = [];

  constructor(private readonly callback: ResizeObserverCallback) {}

  // As in a browser, everything observed in the same tick is reported in one
  // batch, and only after React Flow has finished mounting. Reporting nodes
  // one by one would make it fit the view to the first node alone.
  observe(target: Element) {
    if (this.pending.length === 0) queueMicrotask(() => this.report());
    this.pending.push(target);
  }
  unobserve() {}
  disconnect() {}

  private report() {
    const entries = this.pending.map(
      (target) =>
        ({
          target,
          contentRect: stubbedSize(target as HTMLElement),
        }) as ResizeObserverEntry,
    );
    this.pending = [];
    this.callback(entries, this);
  }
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
