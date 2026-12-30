import assert from "node:assert";
import { mpesaReason, payoutProblem, payoutRequest, statusOutcome } from "./payout-request.ts";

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
assert.deepEqual(answer(0, "Completed"), { outcome: "completed", receipt: "ABC", problem: null });
assert.equal(answer("0", "Failed").outcome, "failed");
assert.equal(answer(0, "Initiated").outcome, "pending");
assert.equal(answer(2001, "Failed").outcome, "pending");
assert.equal(statusOutcome({}).outcome, "pending");
assert.equal(answer(0, "Failed").problem, "M-Pesa lists this payment as Failed.");
assert.match(statusOutcome({ ResultCode: 2001, ResultDesc: "Bad initiator." }).problem, /: Bad initiator \(code 2001\)\.$/);
assert.equal(mpesaReason(undefined), "M-Pesa gave no reason.");
assert.equal(payoutProblem({ ResultCode: 2001, ResultDesc: "Bad initiator.", TransactionID: "ABC" }), "Bad initiator (code 2001, M-Pesa ID ABC).");
assert.match(payoutProblem({ ResultCode: "1", ResultDesc: "The balance is insufficient for the transaction." }), /^The balance is insufficient for the transaction \(code 1\)\. This is the paybill's own/);
console.log("ok");
