import assert from "node:assert";
import { normalizePhone, parsePayee, refuseSend, loosensLock } from "./phone.ts";

const card = { name: "Food", balance: 1000, min: null, lockOn: false, mode: 0, payees: [] };
const to = "+254722000111";
assert.equal(normalizePhone("254", "+254 722 000-111"), to);
const mama = { mode: "send", number: to, account: "", name: "Mama" };
const only = (...payees) => ({ ...card, lockOn: true, mode: 1, payees });
assert.equal(refuseSend(card, 1000, mama), null);
assert.match(refuseSend(card, 1001, mama), /Not enough/);
assert.match(refuseSend({ ...card, lockOn: true }, 1, mama), /locked/);
assert.equal(refuseSend(only(`send ${to}`), 1, mama), null);
assert.match(refuseSend(only(`pochi ${to}`), 1, mama), /listed payees/);
assert.equal(refuseSend(only("paybill 888880 rent 1"), 1, { mode: "paybill", number: "888880", account: "RENT 1", name: "" }), null);
assert.match(refuseSend(only("paybill 888880 2"), 1, { mode: "paybill", number: "888880", account: "1", name: "" }), /listed payees/);
assert.match(refuseSend(only("Mama"), 1, mama), /listed payees/); // a name alone no longer counts
assert.equal(refuseSend(only("0722 000 111"), 1, mama), null);
assert.match(refuseSend({ ...card, min: 500 }, 501, mama), /must keep/);
console.log("ok");

assert.equal(parsePayee("send", "0722 000 111", "x", " Mama ").number, to);
assert.deepEqual(parsePayee("paybill", "888880", " 1234 ", ""), { mode: "paybill", number: "888880", account: "1234", name: "" });
assert.equal(typeof parsePayee("paybill", "888880", "", ""), "string");
assert.equal(typeof parsePayee("till", "12", "", ""), "string");
assert.equal(typeof parsePayee("pochi", "123456", "", ""), "string");
assert.equal(typeof parsePayee("cash", "123456", "", ""), "string");
console.log("payee ok");

const lock = (lockOn, mode, payees = []) => ({ lockOn, mode, payees });
assert.equal(loosensLock(lock(false, 0), lock(true, 0)), false);
assert.equal(loosensLock(lock(true, 0), lock(true, 0)), false);
assert.equal(loosensLock(lock(true, 0), lock(false, 0)), true);
assert.equal(loosensLock(lock(true, 0), lock(true, 1, ["KPLC"])), true);
assert.equal(loosensLock(lock(true, 1, ["KPLC"]), lock(true, 1, ["KPLC", "Mama"])), true);
assert.equal(loosensLock(lock(true, 1, ["KPLC", "Mama"]), lock(true, 1, ["KPLC"])), false);
assert.equal(loosensLock(lock(true, 1, ["KPLC"]), lock(true, 0)), false);
console.log("lock ok");
