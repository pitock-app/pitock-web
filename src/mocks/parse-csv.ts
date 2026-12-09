export type ParsedCsv = { headers: string[]; rows: string[][] };

/** Separatore più frequente nella prima riga: le banche italiane usano `;`, Revolut `,`. */
function detectDelimiter(firstLine: string): string {
  const counts = [";", ",", "\t"].map((d) => [d, firstLine.split(d).length] as const);
  return counts.reduce((best, c) => (c[1] > best[1] ? c : best))[0];
}

/** CSV con campi tra virgolette (anche con separatori e a capo dentro) e virgolette raddoppiate. */
export function parseCsv(text: string): ParsedCsv {
  const src = text.replace(/^﻿/, "");
  const delimiter = detectDelimiter(src.slice(0, src.search(/\r?\n|$/)));
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      records.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  row.push(field);
  records.push(row);

  const [headers = [], ...rows] = records.filter((r) => r.some((c) => c.trim() !== ""));
  if (headers.length < 2) throw new Error("not a csv");
  return { headers: headers.map((h) => h.trim()), rows };
}
