// Smoke test: load the client module with a minimal DOM stub and check that the
// factory returns the plugin shape without throwing. Not a rendering test.
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(process.argv[2], "utf8");

const styleStub = () => ({
  setProperty() {},
  removeProperty() {},
  getPropertyValue() {
    return "";
  },
});

const elementStub = () => {
  const el = {
    style: styleStub(),
    dataset: {},
    children: [],
    hidden: false,
    className: "",
    append(...nodes) {
      this.children.push(...nodes);
    },
    prepend(node) {
      this.children.unshift(node);
    },
    remove() {},
    setAttribute() {},
    getAttribute() {
      return null;
    },
    hasAttribute() {
      return false;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect() {
      return { width: 0, height: 0, left: 0, top: 0, x: 0, y: 0 };
    },
    setPointerCapture() {},
    hasPointerCapture() {
      return false;
    },
    releasePointerCapture() {},
    offsetWidth: 0,
    offsetHeight: 0,
    innerHTML: "",
    textContent: "",
  };
  el.classList = { add() {}, remove() {} };
  return el;
};

const documentStub = {
  baseURI: "http://127.0.0.1:3462/",
  body: Object.assign(elementStub(), {
    hasAttribute() {
      return false;
    },
    dataset: {},
  }),
  head: elementStub(),
  documentElement: { style: styleStub() },
  title: "",
  createElement: elementStub,
  addEventListener() {},
  removeEventListener() {},
  querySelector() {
    return null;
  },
  querySelectorAll() {
    return [];
  },
};

const React = {
  createElement(type, props, ...children) {
    return { type, props, children };
  },
  useEffect() {},
  useRef() {
    return { current: null };
  },
  useState(value) {
    return [value, () => {}];
  },
};

const windowStub = {
  __ModuleLoader__: { load(spec) { sandbox.__spec = spec; } },
  addEventListener() {},
  removeEventListener() {},
  innerWidth: 1440,
  innerHeight: 900,
  outerWidth: 1440,
  outerHeight: 900,
};

const sandbox = {
  window: windowStub,
  document: documentStub,
  navigator: { language: "zh-CN", windowControlsOverlay: undefined },
  localStorage: { getItem: () => null, setItem() {} },
  fetch: () => Promise.reject(new Error("offline")),
  requestAnimationFrame: () => 0,
  cancelAnimationFrame() {},
  setTimeout: () => 0,
  clearTimeout() {},
  MutationObserver: class {
    observe() {}
    disconnect() {}
  },
  ResizeObserver: class {
    observe() {}
    disconnect() {}
  },
  performance: { now: () => 0 },
  console,
};

vm.createContext(sandbox);
vm.runInContext(source, sandbox);

const spec = sandbox.__spec;
if (!spec || typeof spec.factory !== "function") throw new Error("module did not register a factory");
const expectedId = JSON.parse(fs.readFileSync(process.argv[3] || "package.json", "utf8")).name;
if (spec.id !== expectedId) throw new Error("unexpected id: " + spec.id + " (expected " + expectedId + ")");

const exportsObject = spec.factory((name) => {
  if (name === "react") return React;
  throw new Error("unexpected require: " + name);
});
if (typeof exportsObject.apply !== "function") throw new Error("factory returned no apply()");
if (!Array.isArray(exportsObject.inject) || !exportsObject.inject.includes("slots")) throw new Error("factory inject is wrong");

let registered = 0;
let effectRan = false;
exportsObject.apply({
  effect(fn) {
    effectRan = true;
    const dispose = fn();
    if (typeof dispose !== "function") throw new Error("ctx.effect callback must return a disposer");
    dispose();
  },
  slots: {
    inject(name, fn) {
      const result = fn();
      if (name === "settings.section" || name === "shell.overlay") {
        if (!result || typeof result.next !== "function") throw new Error("slot inject must return an iterator");
        const first = result.next();
        if (!first || !first.value) throw new Error("slot inject yielded nothing");
        registered += 1;
      }
      return () => {};
    },
    register() {
      return () => {};
    },
  },
});

if (!effectRan) throw new Error("apply() did not install via ctx.effect");
if (registered !== 2) throw new Error("expected 2 slot registrations, got " + registered);
console.log("ok: module registers pet + settings section and installs/disposes cleanly");
