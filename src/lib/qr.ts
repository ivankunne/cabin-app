import "server-only";
import QRCode from "qrcode";

/**
 * QR output for screens and print. Files leave the design system (SVG/PNG
 * downloads), so the ink colour is resolved here; on-page rendering uses
 * currentColor and inherits the --color-fg token instead.
 */
const PRINT_INK = "#1c211f"; // = --ink-900

export async function qrSvg(url: string, { forPage = false } = {}): Promise<string> {
  const svg = await QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: PRINT_INK, light: "#ffffff" },
  });
  if (!forPage) return svg;
  return svg
    .replace(/fill="#ffffff"/gi, 'fill="transparent"')
    .replace(new RegExp(`stroke="${PRINT_INK}"`, "gi"), 'stroke="currentColor"')
    .replace("<svg ", '<svg role="img" aria-label="QR-kode" ');
}

export async function qrPng(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 1200,
    color: { dark: PRINT_INK, light: "#ffffff" },
  });
}
