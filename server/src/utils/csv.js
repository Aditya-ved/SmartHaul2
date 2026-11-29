const escapeCsv = (value) => {
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replaceAll('"', '""')}"`;
};

const sendCsv = (res, filename, columns, rows) => {
    const csv = [
        columns.map((column) => escapeCsv(column.label)).join(","),
        ...rows.map((row) => columns.map((column) => escapeCsv(column.value(row))).join(","))
    ].join("\r\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.status(200).send(`\uFEFF${csv}`);
};

module.exports = { sendCsv };
