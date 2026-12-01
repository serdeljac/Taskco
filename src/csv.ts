// One cell. A spreadsheet runs a cell that starts with one of these as a formula, and a title or a note was typed by
// whoever is in the project, so an apostrophe goes first: the cell then shows as the text it is
function cell(value: string | null): string {
    const text = value ?? "";
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

// The mark at the start tells Excel the file is UTF-8
export function toCsv(rows: (string | null)[][]): string {
    return "\uFEFF" + rows.map((row) => row.map(cell).join(",") + "\r\n").join("");
}
