/** Statement and receipt files, and the values the browser and API routes share. No imports, so tests can load it. */
export const CATEGORIES = ["Bills", "Eating out", "Family", "Groceries", "Income", "Rent", "Top up", "Transfer", "Transport", "Utilities", "Other"];

/** Cells that a spreadsheet would run as a formula get a leading quote. Numbers stay numbers. */
const cell = (v: string | number) => {
  const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";

// The built-in PDF fonts only cover Latin-1.
const latin = (s: string) => s.replaceAll("→", "->").replaceAll("–", "-").replace(/[^\x20-\x7e\xa0-\xff]/g, "?");

/** A plain text PDF: A4, Courier 8pt (107 characters a line), as many pages as the lines need. */
export function toPdf(lines: string[]) {
  const PER_PAGE = 70;
  const pages = Math.max(1, Math.ceil(lines.length / PER_PAGE));
  // 1 catalog, 2 page tree, 3 font, then a page and its content for each page.
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages} /Kids [${Array.from({ length: pages }, (_, i) => `${4 + i * 2} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
  ];
  for (let p = 0; p < pages; p++) {
    const text = lines.slice(p * PER_PAGE, (p + 1) * PER_PAGE).map((l) => `(${latin(l).slice(0, 107).replace(/[\\()]/g, "\\$&")}) '`);
    const stream = `BT /F1 8 Tf 11 TL 40 812 Td\n${text.join("\n")}\nET`;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + p * 2} 0 R >>`);
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }
  let out = "%PDF-1.4\n";
  const offsets = objects.map((o, i) => {
    const at = out.length; // one byte per character: the output is Latin-1
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

/** A download the browser saves instead of showing. */
export const attachment = (body: BodyInit, name: string, type: string) =>
  new Response(body, { headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store" } });
