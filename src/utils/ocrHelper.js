import { createWorker } from 'tesseract.js';

/**
 * Perform OCR on a captcha image URL or data URI.
 * @param {string} imageUrl - The URL or base64 of the captcha image.
 * @returns {Promise<string>} - The detected text.
 */
export const solveCaptcha = async (imageUrl) => {
    if (!imageUrl) return '';

    try {
        const worker = await createWorker('eng', 1, {
            logger: m => {
                if (m.progress > 0) {
                    console.log(`[OCR] ${m.status} — ${Math.round(m.progress * 100)}%`);
                }
            }
        });

        console.log('[OCR] Inisialisasi worker...');
        // Configuration to optimize for alphanumeric captchas
        await worker.setParameters({
            tessedit_char_whitelist: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
            tessjs_create_hocr: '0',
            tessjs_create_tsv: '0',
        });

        console.log('[OCR] Memproses gambar...');
        const { data: { text } } = await worker.recognize(imageUrl);
        console.log(`[OCR] Deteksi selesai: "${text.trim()}"`);

        await worker.terminate();

        // Clean up text (remove whitespace, special characters)
        return text.replace(/\s/g, '').trim();
    } catch (error) {
        console.error('[OCR] Error:', error);
        return '';
    }
};

/**
 * Pre-processes image using Canvas to improve OCR accuracy.
 * (Optional but recommended for noisy captchas)
 */
export const preprocessImage = (imageElement) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = imageElement.naturalWidth;
    canvas.height = imageElement.naturalHeight;

    ctx.drawImage(imageElement, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Simple grayscale + thresholding
    for (let i = 0; i < data.length; i += 4) {
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const threshold = 120;
        const color = avg > threshold ? 255 : 0;
        data[i] = data[i + 1] = data[i + 2] = color;
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL();
};
