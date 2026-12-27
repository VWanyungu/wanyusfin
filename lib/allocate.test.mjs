// node lib/allocate.test.mjs
import assert from "node:assert/strict";
import { allocate, canUndo, recommend } from "./allocate.ts";

assert.deepEqual(recommend(["Rent", "Food", "Transport", "Savings", "Emergency"]), [40, 20, 10, 20, 10]);
assert.equal(recommend(["Rent", "Travel", "Fees"]).reduce((a, b) => a + b), 100);
assert.deepEqual(recommend([]), []);

const ids = ["a", "b"];
const rules = [
  { name: "Salary", paused: false, shares: { a: 33, b: 33, archived: 34 } },
  { name: "Gifts", paused: true, shares: { a: 100 } },
];
const none = { parts: [], unallocated: 100 };
assert.deepEqual(allocate(100, " SALARY ", rules, ids), { parts: [{ id: "a", amount: 33 }, { id: "b", amount: 33 }], unallocated: 34 });
assert.deepEqual(allocate(100, "Gifts", rules, ids), none); // paused
assert.deepEqual(allocate(100, "Rent", rules, ids), none); // no rule
assert.equal(canUndo({ a: 40, b: 10 }, { a: 40, b: 99 }), true);
assert.equal(canUndo({ a: 40 }, { a: 39 }), false); // spent some
assert.equal(canUndo({ gone: 1 }, {}), false); // card archived
console.log("allocate ok");
