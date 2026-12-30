// A minimal PDF: each page is one full-page JPEG on A4.
export function makePdf(jpegs, width, height) {
  const enc = new TextEncoder(), parts = [], offsets = [];
  let length = 0;
  const push = data => { const bytes = typeof data === 'string' ? enc.encode(data) : data; parts.push(bytes); length += bytes.length; };
  const object = (n, ...body) => { offsets[n - 1] = length; push(`${n} 0 obj\n`); body.forEach(push); push('\nendobj\n'); };

  push('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${jpegs.length} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  jpegs.forEach((jpeg, i) => {
    const page = 3 + i * 3, content = page + 1, image = page + 2;
    const draw = 'q 595 0 0 842 0 0 cm /I Do Q';
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I ${image} 0 R >> >> /Contents ${content} 0 R >>`);
    object(content, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    object(image, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream');
  });
  const xref = length;
  push(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`);
  push(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);

  const out = new Uint8Array(length);
  parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
  return out;
}
