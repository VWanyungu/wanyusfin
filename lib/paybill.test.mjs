// node lib/paybill.test.mjs
import assert from "node:assert/strict";
import { ourDeposits, STK_ACCOUNT, wanyusName } from "./paybill.ts";

assert.equal(wanyusName("wanyus salo"), "salo");
assert.equal(wanyusName(" WANYUS-Saving "), "Saving");
assert.equal(wanyusName("wanyussaving"), "saving");
assert.equal(wanyusName("Wanyus"), "Wanyus");
assert.equal(wanyusName("Rent wanyus"), null);
assert.equal(wanyusName(""), null);

const row = (billreference, over = {}) => ({ transactionId: "R1", billreference, amount: "150.00", transactiontype: "c2b-pay-bill-debit", ...over });
assert.deepEqual(ourDeposits([row("wanyus salo"), row("INV-9"), row(undefined)]), [{ receipt: "R1", amount: 150, account: "wanyus salo" }]);
assert.deepEqual(ourDeposits([row(STK_ACCOUNT), row("WANYUSAPP")]), []); // credited by the STK flow
console.error = () => {};
assert.deepEqual(ourDeposits([row("wanyus", { transactiontype: "reversal" }), row("wanyus", { amount: "-5" }), row("wanyus", { transactionId: "" })]), []);
console.log("ok");
