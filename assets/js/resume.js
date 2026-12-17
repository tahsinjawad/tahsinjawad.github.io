// Draws the resume PDF on the page. Replace the PDF file and this view updates too.
const PDF_URL = document.getElementById('resumeDownload').getAttribute('href');
const pagesEl = document.getElementById('resumePages');
const statusEl = document.getElementById('resumeStatus');

const renderPage = async (pdfjs, pdf, number) => {
  const page = await pdf.getPage(number);
  const base = page.getViewport({ scale: 1 });
  const sheet = document.createElement('div');
  sheet.className = 'resume-sheet';
  sheet.style.aspectRatio = `${base.width} / ${base.height}`;
  pagesEl.appendChild(sheet);

  // Draw at 2x or more so text stays sharp when zoomed on a phone
  const density = Math.max(2, window.devicePixelRatio || 1);
  const viewport = page.getViewport({ scale: (Math.max(sheet.clientWidth, 700) / base.width) * density });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  canvas.setAttribute('aria-hidden', 'true');
  sheet.appendChild(canvas);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;

  // Clickable links
  for (const a of await page.getAnnotations()) {
    if (a.subtype !== 'Link' || !a.url) continue;
    const [x1, y1, x2, y2] = base.convertToViewportRectangle(a.rect);
    const link = document.createElement('a');
    link.className = 'resume-link';
    link.href = a.url;
    link.setAttribute('aria-label', a.url.replace(/^mailto:/, 'Email '));
    if (!a.url.startsWith('mailto:')) { link.target = '_blank'; link.rel = 'noopener'; }
    link.style.left = (Math.min(x1, x2) / base.width) * 100 + '%';
    link.style.top = (Math.min(y1, y2) / base.height) * 100 + '%';
    link.style.width = (Math.abs(x2 - x1) / base.width) * 100 + '%';
    link.style.height = (Math.abs(y2 - y1) / base.height) * 100 + '%';
    sheet.appendChild(link);
  }

  // Selectable text, scaled with the sheet
  const text = document.createElement('div');
  text.className = 'textLayer';
  sheet.appendChild(text);
  await new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: text, viewport: base }).render();
  text.style.width = base.width + 'px';
  text.style.height = base.height + 'px';
  const fit = () => {
    text.style.setProperty('--scale-factor', 1);
    text.style.transform = `scale(${sheet.clientWidth / base.width})`;
  };
  fit();
  window.addEventListener('resize', fit, { passive: true });
};

try {
  const pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  const pdf = await pdfjs.getDocument({ url: PDF_URL, isEvalSupported: false }).promise;
  statusEl.remove();
  for (let n = 1; n <= pdf.numPages; n++) await renderPage(pdfjs, pdf, n);
} catch (err) {
  console.error(err);
  pagesEl.innerHTML = `<p class="resume-status">The preview couldn't load. <a class="hl" href="${PDF_URL}">Open the resume PDF</a> instead.</p>`;
}
