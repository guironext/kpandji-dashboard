const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const filename = path.join(__dirname, "../lib/piece-reservation-policy.ts");
const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const loaded = new Module(filename, module);
loaded.filename = filename;
loaded.paths = Module._nodeModulePaths(path.dirname(filename));
loaded._compile(compiled, filename);
const { planPieceReservations: plan } = loaded.exports;

const sample = () => ({ orderId: "ordre-1", requirements: [{ pieceReferenceId: "frein", quantity: 2 }],
  stocks: [{ pieceReferenceId: "frein", quantity: 4 }], activeReservations: [] });

test("réserve quand le stock suffit", () => assert.deepEqual(plan(sample()).changes[0], { pieceReferenceId: "frein", quantity: 2, alreadyReserved: false }));
test("bloque une quantité insuffisante", () => {
  const input = sample(); input.stocks[0].quantity = 1;
  assert.equal(plan(input).reason, "INSUFFICIENT_STOCK");
});
test("bloque une référence absente", () => {
  const input = sample(); input.stocks = [];
  assert.equal(plan(input).shortages[0].available, 0);
});
test("soustrait les réservations d'autres ordres", () => {
  const input = sample(); input.activeReservations = [{ orderId: "ordre-2", pieceReferenceId: "frein", quantity: 3 }];
  assert.equal(plan(input).reason, "INSUFFICIENT_STOCK");
});
test("un second appel avec la même réservation ne réserve rien de plus", () => {
  const input = sample(); input.activeReservations = [{ orderId: "ordre-1", pieceReferenceId: "frein", quantity: 2 }];
  assert.equal(plan(input).changes[0].alreadyReserved, true);
});
test("complète une réservation partielle sans additionner deux fois", () => {
  const input = sample(); input.activeReservations = [{ orderId: "ordre-1", pieceReferenceId: "frein", quantity: 1 }];
  assert.deepEqual(plan(input).changes[0], { pieceReferenceId: "frein", quantity: 2, alreadyReserved: false });
});
test("bloque une liste absente et des quantités invalides", () => {
  const input = sample(); input.requirements = [];
  assert.equal(plan(input).reason, "MISSING_LIST");
  for (const bad of [0, -1, 1.5, Number.NaN]) {
    const next = sample(); next.requirements[0].quantity = bad;
    assert.equal(plan(next).reason, "INVALID_DATA");
  }
});
