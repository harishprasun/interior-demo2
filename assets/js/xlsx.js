/* xlsx.js - minimal .xlsx reader (first sheet -> CSV) using the browser's built-in DecompressionStream. No libraries. */
(function () {
  'use strict';
  function u16(d, o) { return d[o] | (d[o + 1] << 8); }
  function u32(d, o) { return (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0; }
  function inflate(bytes) { var ds = new DecompressionStream('deflate-raw'); return new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer(); }
  function unzip(buf) {
    var d = new Uint8Array(buf), eocd = -1, i;
    for (i = d.length - 22; i >= Math.max(0, d.length - 66000); i--) if (u32(d, i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('not an xlsx file');
    var n = u16(d, eocd + 10), off = u32(d, eocd + 16), files = {}, dec = new TextDecoder();
    for (i = 0; i < n; i++) {
      if (u32(d, off) !== 0x02014b50) throw new Error('bad zip');
      var method = u16(d, off + 10), csize = u32(d, off + 20), nlen = u16(d, off + 28), elen = u16(d, off + 30), clen = u16(d, off + 32), lho = u32(d, off + 42);
      var name = dec.decode(d.subarray(off + 46, off + 46 + nlen));
      var start = lho + 30 + u16(d, lho + 26) + u16(d, lho + 28);
      files[name] = { method: method, data: d.subarray(start, start + csize) };
      off += 46 + nlen + elen + clen;
    }
    return files;
  }
  function read(files, name) {
    var f = files[name]; if (!f) return Promise.resolve('');
    var p = f.method === 8 ? inflate(f.data) : Promise.resolve(f.data);
    return p.then(function (b) { return new TextDecoder().decode(b); });
  }
  function colIdx(ref) { var s = ref.replace(/\d+/g, ''), n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n - 1; }
  function esc(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  window.XLSXLite = {
    toCSV: function (file) {
      if (file.size > 5e6) return Promise.reject(new Error('file too large'));
      return file.arrayBuffer().then(function (buf) {
        var files = unzip(buf);
        return Promise.all([read(files, 'xl/sharedStrings.xml'), read(files, 'xl/worksheets/sheet1.xml')]);
      }).then(function (x) {
        var P = new DOMParser(), ss = [], rows = [];
        if (x[0]) P.parseFromString(x[0], 'application/xml').querySelectorAll('si').forEach(function (si) { ss.push(Array.prototype.map.call(si.querySelectorAll('t'), function (t) { return t.textContent; }).join('')); });
        P.parseFromString(x[1], 'application/xml').querySelectorAll('sheetData row').forEach(function (r) {
          var row = [];
          r.querySelectorAll('c').forEach(function (c) {
            var t = c.getAttribute('t'), v = c.querySelector('v'), is = c.querySelector('is t'), val = '';
            if (t === 's' && v) val = ss[+v.textContent] || ''; else if (t === 'inlineStr' && is) val = is.textContent; else if (v) val = v.textContent;
            row[colIdx(c.getAttribute('r') || 'A1')] = val;
          });
          rows.push(row);
        });
        var w = rows.length ? rows[0].length : 0;
        return rows.map(function (r) { var o = []; for (var i = 0; i < w; i++) o.push(esc(r[i])); return o.join(','); }).join('\n') + '\n';
      });
    }
  };
})();
