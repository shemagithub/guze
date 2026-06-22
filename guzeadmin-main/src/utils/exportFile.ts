export type ExportFormat = "csv" | "excel" | "pdf";

export type ExportTableData = {
  filename: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
};

function cellValue(value: string | number | null | undefined): string {
  return String(value ?? "").replace(/"/g, '""');
}

function downloadBlob(content: string | Blob, mime: string, filename: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportTableData(format: ExportFormat, data: ExportTableData) {
  const { filename, headers, rows } = data;
  const safeName = filename.replace(/\.[^.]+$/, "");

  if (format === "csv") {
    const lines = [
      headers.map((h) => `"${cellValue(h)}"`).join(","),
      ...rows.map((row) => row.map((c) => `"${cellValue(c)}"`).join(",")),
    ];
    downloadBlob("\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8", `${safeName}.csv`);
    return;
  }

  if (format === "excel") {
    const lines = [
      headers.join("\t"),
      ...rows.map((row) => row.map((c) => cellValue(c)).join("\t")),
    ];
    downloadBlob("\uFEFF" + lines.join("\n"), "application/vnd.ms-excel;charset=utf-8", `${safeName}.xls`);
    return;
  }

  const tableRows = rows
    .map(
      (row) =>
        `<tr>${row.map((c) => `<td style="padding:8px;border:1px solid #e5e7eb">${cellValue(c)}</td>`).join("")}</tr>`
    )
    .join("");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safeName}</title>
    <style>body{font-family:Poppins,sans-serif;padding:24px;color:#2c2c6c}h1{font-size:20px}table{border-collapse:collapse;width:100%;margin-top:16px}th{background:#2c2c6c;color:#fff;padding:10px;text-align:left}td{font-size:13px}</style>
    </head><body><h1>${safeName}</h1><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${tableRows}</tbody></table>
    <script>window.onload=function(){window.print()}</script></body></html>`;
  const printWindow = window.open("", "_blank");
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
  }
}
