import assert from "node:assert";
import { toCsv, toPdf } from "./statement.ts";

assert.equal(toCsv([["a,b", 'say "hi"', -5]]), '"a,b","say ""hi""",-5\r\n');
assert.equal(toCsv([["=1+1", "@x", "-2"]]), "'=1+1,'@x,'-2\r\n");

const pdf = toPdf(["Rent → Food (café)", ...Array(100).fill("x")]).toString("latin1");
assert.ok(pdf.startsWith("%PDF-1.4"));
assert.ok(pdf.includes("/Count 2"));
assert.ok(pdf.includes("Rent -> Food \\(café\\)"));
// Every xref offset must point at its own object, or readers reject the file.
const xref = Number(/startxref\n(\d+)/.exec(pdf)[1]);
assert.ok(pdf.slice(xref).startsWith("xref"));
[...pdf.slice(xref).matchAll(/(\d{10}) 00000 n/g)].forEach(([, at], i) => assert.ok(pdf.slice(Number(at)).startsWith(`${i + 1} 0 obj`)));
console.log("ok");
