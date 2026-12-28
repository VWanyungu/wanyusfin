import assert from "node:assert";
import { payoutRequest, statusOutcome } from "./payout-request.ts";

const c = { initiator: "api", credential: "x", shortcode: "600000", originatorId: "o1", resultUrl: "r", timeoutUrl: "t" };
const req = (mode, number, account = "") => payoutRequest({ mode, number, account, name: "" }, 100, c);

assert.equal(req("send", "+254722000111").path, "/mpesa/b2c/v3/paymentrequest");
assert.equal(req("send", "+254722000111").body.PartyB, "254722000111");
assert.equal(req("pochi", "+254722000111").body.CommandID, "BusinessPayToPochi");
assert.equal(req("till", "123456").body.CommandID, "BusinessBuyGoods");
assert.equal(req("till", "123456").body.AccountReference, "Wanyus");
assert.equal(req("paybill", "888880", "1234").body.CommandID, "BusinessPayBill");
assert.equal(req("paybill", "888880", "1234").body.AccountReference, "1234");
const answer = (code, status) => statusOutcome({ ResultCode: code, ResultParameters: { ResultParameter: [{ Key: "TransactionStatus", Value: status }, { Key: "ReceiptNo", Value: "ABC" }] } });
assert.deepEqual(answer(0, "Completed"), { outcome: "completed", receipt: "ABC" });
assert.equal(answer("0", "Failed").outcome, "failed");
assert.equal(answer(0, "Initiated").outcome, "pending");
assert.equal(answer(2001, "Failed").outcome, "pending");
assert.equal(statusOutcome({}).outcome, "pending");
console.log("ok");
