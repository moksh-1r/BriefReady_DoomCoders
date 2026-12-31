const SUPPORTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

let pdfjsPromise = null;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjsLib, workerMod]) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
      return pdfjsLib;
    });
  }
  return pdfjsPromise;
}

export async function extractTextFromPdf(file) {
  if (!file || (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'))) {
    throw new Error('Please choose a valid PDF file.');
  }

  const pdfjsLib = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pageTexts = [];

  const maxPages = Math.min(pdf.numPages, 20);
  for (let p = 1; p <= maxPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => (typeof item.str === 'string' ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (text) pageTexts.push(text);
  }

  const combined = pageTexts.join('\n\n').trim();
  if (combined.length < 10) {
    throw new Error(
      'This PDF looks like a scanned image (no selectable text). Take a screenshot and upload it as an image instead.',
    );
  }

  return {
    name: file.name,
    pageCount: pdf.numPages,
    text: combined,
  };
}

export async function prepareImageAttachment(file) {
  if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please choose a PNG, JPG, WebP, or GIF image.');
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  let finalMime = file.type;
  let finalDataUrl = dataUrl;

  if (file.type !== 'image/gif') {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not process this image.'));
      el.src = dataUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    if (scale < 1 || file.size > 1_200_000) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      finalMime = 'image/jpeg';
      finalDataUrl = canvas.toDataURL('image/jpeg', 0.86);
    }
  }

  const base64Data = String(finalDataUrl).split(',')[1];
  if (!base64Data) {
    throw new Error('Could not encode the selected image.');
  }

  return {
    id: `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: file.name,
    mimeType: finalMime,
    data: base64Data,
    previewUrl: finalDataUrl,
  };
}
