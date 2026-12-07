import QRCode from "qrcode";
import type { CodeType, EcLevel, QrOptions } from "./types";

const MARGIN = 4;
const SCALE = 8;

export function shortLink(id: string, origin: string): string {
  return `${origin}/r/${id}`;
}

export function directContent(
  type: CodeType,
  values: Record<string, string>,
  wifi: { ssid: string; pass: string; enc: string; hidden: boolean },
): string | null {
  const value = values[type]?.trim();
  switch (type) {
    case "url":
    case "text":
      return value || null;
    case "email":
      return value ? `mailto:${value}` : null;
    case "phone":
      return value ? `tel:${value}` : null;
    case "wifi": {
      if (!wifi.ssid.trim()) return null;
      let text = `WIFI:T:${wifi.enc};S:${wifi.ssid.trim()};`;
      if (wifi.enc !== "nopass" && wifi.pass) text += `P:${wifi.pass};`;
      if (wifi.hidden) text += "H:1;";
      return `${text};`;
    }
  }
}

function qrOptions(options: QrOptions) {
  return {
    errorCorrectionLevel: (options.logo !== "none" ? "H" : options.ec) as EcLevel,
    margin: MARGIN,
    color: { dark: options.fg, light: options.bg },
    scale: SCALE,
  };
}

export function canvasSize(modules: number): number {
  return (modules + MARGIN * 2) * SCALE;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load logo: ${src}`));
    image.src = src;
  });
}

function drawLogo(canvas: HTMLCanvasElement, image: HTMLImageElement, modules: number): void {
  const ctx = canvas.getContext("2d")!;
  const modulePx = canvas.width / (modules + MARGIN * 2);
  const logoMax = modules * modulePx * 0.3;
  const padding = Math.max(4, modulePx * 0.35);
  const box = logoMax + padding * 2;
  const centre = canvas.width / 2;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(centre - box / 2, centre - box / 2, box, box);

  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  const width = logoMax * (image.naturalWidth / longest);
  const height = logoMax * (image.naturalHeight / longest);
  ctx.drawImage(image, centre - width / 2, centre - height / 2, width, height);
}

export async function renderQr(
  canvas: HTMLCanvasElement,
  text: string,
  options: QrOptions,
): Promise<void> {
  // Size the backing store to an integer number of modules per pixel so
  // nearest-neighbour scaling keeps every module edge crisp at any width.
  const units = options.modules + MARGIN * 2;
  const target = canvasSize(options.modules);
  const frame = canvas.parentElement;
  const stage = frame?.parentElement;
  let available = target;
  if (frame && stage) {
    const style = getComputedStyle(frame);
    const inset =
      parseFloat(style.paddingLeft) +
      parseFloat(style.paddingRight) +
      parseFloat(style.borderLeftWidth) +
      parseFloat(style.borderRightWidth);
    available = Math.max(units, Math.min(target, stage.clientWidth - inset));
  }
  const scale = Math.max(1, Math.floor(available / units));
  const pixels = scale * units;
  canvas.width = pixels;
  canvas.height = pixels;
  const settings = { ...qrOptions(options), width: pixels };
  await QRCode.toCanvas(canvas, text, settings);
  if (options.logoImage) drawLogo(canvas, options.logoImage, options.modules);
}

function embedLogo(svg: string, image: HTMLImageElement, modules: number, dataUrl: string): string {
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  const logoMax = modules * 0.3;
  const padding = 0.35;
  const box = logoMax + padding * 2;
  const centre = modules / 2 + MARGIN;
  const width = logoMax * (image.naturalWidth / longest);
  const height = logoMax * (image.naturalHeight / longest);
  const overlay =
    `<rect x="${centre - box / 2}" y="${centre - box / 2}" width="${box}" height="${box}" fill="#ffffff"/>` +
    `<image x="${centre - width / 2}" y="${centre - height / 2}" width="${width}" height="${height}" href="${dataUrl}"/>`;
  return svg.replace("</svg>", `${overlay}</svg>`);
}

export async function renderSvg(
  text: string,
  options: QrOptions,
  logoDataUrl: string | null,
): Promise<string> {
  let svg = await QRCode.toString(text, {
    errorCorrectionLevel: qrOptions(options).errorCorrectionLevel,
    margin: MARGIN,
    color: { dark: options.fg, light: options.bg },
  });
  if (options.logoImage && logoDataUrl) {
    svg = embedLogo(svg, options.logoImage, options.modules, logoDataUrl);
  }
  return svg;
}

export function downloadPng(canvas: HTMLCanvasElement, filename: string): void {
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = filename;
  link.click();
}

export function downloadSvg(svg: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function effectiveEc(options: QrOptions): EcLevel {
  return options.logo !== "none" ? "H" : options.ec;
}
