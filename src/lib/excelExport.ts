import * as XLSX from "xlsx";

export type ExcelCell = string | number | boolean | null | undefined;

/**
 * Builds an Excel workbook with one sheet (header row first) and downloads it.
 * Column widths fit the longest value in each column (capped so wide text stays readable).
 */
export function downloadXlsx(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: ExcelCell[][],
): void {
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  sheet["!cols"] = headers.map((header, col) => {
    const longest = rows.reduce((max, row) => Math.max(max, String(row[col] ?? "").length), header.length);
    return { wch: Math.min(Math.max(longest + 2, 10), 60) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName);
  XLSX.writeFile(workbook, filename);
}
