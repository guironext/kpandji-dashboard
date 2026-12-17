const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const filename = path.join(__dirname, "../lib/montage-readiness.ts");
const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const loaded = new Module(filename, module);
loaded.filename = filename;
loaded.paths = Module._nodeModulePaths(path.dirname(filename));
loaded._compile(compiled, filename);
const { evaluateMontageReadiness: evaluate } = loaded.exports;

const readyInput = () => ({
  orderId: "ordre-1", vehicleId: "vehicule-1", listVersionId: "version-1",
  requirements: [{ pieceReferenceId: "frein", quantity: 2 }],
  stocks: [{ pieceReferenceId: "frein", onHandQuantity: 4 }],
  reservations: [{ pieceReferenceId: "frein", vehicleId: "vehicule-1", quantity: 2 }],
});

test("stock et réservation suffisants", () => assert.equal(evaluate(readyInput()).ready, true));
test("pièce absente", () => {
  const input = readyInput(); input.stocks = [];
  assert.equal(evaluate(input).issues[0].reason, "PIECE_ABSENTE");
});
test("quantité physique insuffisante", () => {
  const input = readyInput(); input.stocks[0].onHandQuantity = 1;
  assert.equal(evaluate(input).issues[0].reason, "STOCK_INSUFFISANT");
});
test("réservation d'un autre véhicule non utilisable", () => {
  const input = readyInput();
  input.reservations = [{ pieceReferenceId: "frein", vehicleId: "autre", quantity: 4 }];
  assert.equal(evaluate(input).ready, false);
});
test("stock libre sans réservation pour le véhicule", () => {
  const input = readyInput(); input.reservations = [];
  assert.equal(evaluate(input).issues[0].reason, "RESERVATION_INSUFFISANTE");
});
test("liste absente", () => {
  const input = readyInput(); input.requirements = [];
  assert.equal(evaluate(input).reason, "LISTE_ABSENTE");
});
test("version absente", () => {
  const input = readyInput(); input.listVersionId = "";
  assert.equal(evaluate(input).ready, false);
});
test("quantité invalide et pièce dupliquée", () => {
  for (const bad of [0, -1, 1.5, Number.NaN]) {
    const input = readyInput(); input.requirements[0].quantity = bad;
    assert.equal(evaluate(input).reason, "DONNEES_INVALIDES");
  }
  const input = readyInput(); input.requirements.push({ ...input.requirements[0] });
  assert.equal(evaluate(input).reason, "DONNEES_INVALIDES");
});
