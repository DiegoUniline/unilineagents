const test = require("node:test");
const assert = require("node:assert");
const { cobrar } = require("../src/lib/cobro.js");

test("cobra en efectivo", () => {
  assert.equal(cobrar(100, "efectivo").monto, 100);
});
