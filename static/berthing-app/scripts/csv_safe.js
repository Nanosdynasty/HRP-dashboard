/* Quote CSV fields and prevent imported text from becoming spreadsheet formulas. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CsvSafe = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function cell(value) {
    let text = value == null ? '' : String(value);
    if (typeof value !== 'number' && /^[\s\uFEFF]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return { cell };
});
