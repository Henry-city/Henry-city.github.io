const section = document.querySelector('#cv');
const reader = section.querySelector('.cv-document');
const toolbar = section.querySelector('.cv-toolbar');
const zoomValue = section.querySelector('.cv-zoom-value');
const zoomIn = section.querySelector('[data-zoom="in"]');
const zoomOut = section.querySelector('[data-zoom="out"]');
const status = section.querySelector('.cv-status');
let page, pdfjs, textContent, annotations;
let zoom = 1;
let revision = 0;
let renderTask;
let loaded = false;
let lastWidth = 0;

async function render() {
  if (!page || !reader.clientWidth) return;
  const request = ++revision;
  renderTask?.cancel();
  const base = page.getViewport({ scale: 1 });
  const scale = reader.clientWidth / base.width * zoom;
  const viewport = page.getViewport({ scale });
  const sheet = document.createElement('div');
  sheet.className = 'cv-sheet';
  sheet.style.width = `${viewport.width}px`;
  sheet.style.height = `${Math.ceil(viewport.height)}px`;
  sheet.style.setProperty('--total-scale-factor', scale);
  sheet.style.setProperty('--scale-round-x', '1px');
  sheet.style.setProperty('--scale-round-y', '1px');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.ceil(viewport.width * pixelRatio);
  canvas.height = Math.ceil(viewport.height * pixelRatio);
  sheet.append(canvas);
  try {
    renderTask = page.render({ canvasContext: canvas.getContext('2d'), viewport,
      transform: [pixelRatio, 0, 0, pixelRatio, 0, 0] });
    await renderTask.promise;
    if (request !== revision) return;
    const textLayer = document.createElement('div');
    textLayer.className = 'cv-text-layer';
    sheet.append(textLayer);
    await new pdfjs.TextLayer({ textContentSource: textContent, container: textLayer, viewport }).render();
    for (const annotation of annotations) {
      if (!annotation.url || !/^(https?:|mailto:)/i.test(annotation.url)) continue;
      const [a, b, c, d, e, f] = viewport.transform;
      const [x1, y1, x2, y2] = annotation.rect;
      const rect = [a * x1 + c * y1 + e, b * x1 + d * y1 + f,
        a * x2 + c * y2 + e, b * x2 + d * y2 + f];
      const link = document.createElement('a');
      link.className = 'cv-link';
      link.href = annotation.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', annotation.url.replace(/^mailto:/, 'Email '));
      Object.assign(link.style, { left: `${Math.min(rect[0], rect[2])}px`, top: `${Math.min(rect[1], rect[3])}px`,
        width: `${Math.abs(rect[2] - rect[0])}px`, height: `${Math.abs(rect[3] - rect[1])}px` });
      sheet.append(link);
    }
    if (request !== revision) return;
    const previous = reader.firstElementChild;
    const relativeTop = reader.scrollTop / previous.offsetHeight;
    reader.replaceChildren(sheet);
    reader.scrollTop = relativeTop * viewport.height;
    toolbar.hidden = false;
    zoomValue.textContent = `${Math.round(zoom * 100)}%`;
    zoomOut.disabled = zoom <= 1;
    zoomIn.disabled = zoom >= 2.5;
    status.textContent = 'PDF · 1 page';
  } catch (error) {
    if (error.name !== 'RenderingCancelledException' && request === revision) {
      console.warn('CV preview rendering failed:', error);
      status.textContent = 'Preview available · Open PDF for full access';
    }
  }
}

toolbar.addEventListener('click', (event) => {
  const button = event.target.closest('[data-zoom]');
  if (!button || button.disabled) return;
  zoom = button.dataset.zoom === 'fit' ? 1 : Math.max(1, Math.min(2.5, zoom + (button.dataset.zoom === 'in' ? .25 : -.25)));
  render();
});

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    pdfjs = await import('./vendor/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
    const pdf = await pdfjs.getDocument({ url: new URL('./Haohan_Liu_CV.pdf', import.meta.url).href, isEvalSupported: false }).promise;
    page = await pdf.getPage(1);
    [textContent, annotations] = await Promise.all([page.getTextContent(), page.getAnnotations()]);
    await render();
  } catch (error) {
    console.warn('CV preview loading failed:', error);
    status.textContent = 'Preview available · Open PDF for full access';
  }
}

const observer = new IntersectionObserver((entries) => {
  if (entries.some(entry => entry.isIntersecting)) { load(); observer.disconnect(); }
}, { rootMargin: '200px' });
observer.observe(section);
let resizeTimer;
new ResizeObserver(() => {
  if (reader.clientWidth === lastWidth) return;
  lastWidth = reader.clientWidth;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(render, 150);
}).observe(reader);
