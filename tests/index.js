const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const html = readFileSync(join(__dirname, "..", "index.html"), "utf8");

for (const id of ["ca-pr", "ca-citizenship"]) {
  test(`${id} uses the Canadian 50 x 70 mm frame and 31 to 36 mm face range`, () => {
    const declaration = html.match(/const DOC_PRESETS = \{[\s\S]*?\n\};/);
    assert.ok(declaration, "Missing document presets");
    const presets = runInNewContext(declaration[0] + "\nDOC_PRESETS");
    const { w, h, faceMin, faceMax } = presets[id];
    assert.deepEqual([w, h, faceMin, faceMax], [50, 70, 31, 36]);
    assert.deepEqual([presets["ca-visa"].w, presets["ca-visa"].h], [35, 45]);
  });
}

test("automatic background removal is blocked for French and Canadian documents", () => {
  const rule = html.match(/function backgroundBlocked\(\) \{[\s\S]*?\n\}/);
  assert.ok(rule, "Missing document-specific background restriction");
  const state = { doc: "custom" };
  const blocked = runInNewContext(rule[0] + "\nbackgroundBlocked", { state });
  assert.equal(blocked(), false);
  for (const id of ["fr-std", "ca-passport", "ca-pr", "ca-citizenship", "ca-visa"]) {
    state.doc = id;
    assert.equal(blocked(), true, id);
  }
});

test("the import map protects Transformers.js and both ONNX Runtime modules", () => {
  const map = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(map, "Missing module integrity map");
  const { imports, integrity } = JSON.parse(map[1]);
  const transformers = imports["@huggingface/transformers"];
  const ort = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.26.0-dev.20260416-b7804b056c/dist/ort-wasm-simd-threaded";
  assert.equal(transformers, "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0/dist/transformers.min.js");
  for (const url of [transformers, ort + ".mjs", ort + ".asyncify.mjs"]) {
    assert.match(integrity[url], /^sha384-[A-Za-z0-9+/]{64}$/);
  }
});
