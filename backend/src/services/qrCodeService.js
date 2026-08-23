import QRCode from 'qrcode';

/**
 * Generates a Data URL containing a base64 encoded PNG of the given text
 * @param {string} text - The text/data to encode in the QR code
 * @returns {Promise<string>} Data URL
 */
export const generateQRCode = async (text) => {
  try {
    return await QRCode.toDataURL(text);
  } catch (err) {
    console.error('Failed to generate QR code', err);
    throw new Error('QR Code generation failed');
  }
};
