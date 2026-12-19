import JsBarcode from "jsbarcode";

export type Code128RenderOptions = {
  width?: number;
  height?: number;
  fontSize?: number;
  /** Force black bars — required for reliable printing (dark mode uses white text otherwise). */
  lineColor?: string;
};

/** Synchronously render Code 128 into an SVG element (safe to call before print). */
export function renderCode128Barcode(
  svg: SVGSVGElement,
  sku: string,
  options: Code128RenderOptions = {},
): boolean {
  const code = sku.trim();
  svg.innerHTML = "";
  if (!code) return false;

  const {
    width = 1,
    height = 26,
    fontSize = 9,
    lineColor = "#000000",
  } = options;

  try {
    JsBarcode(svg, code, {
      format: "CODE128",
      width,
      height,
      displayValue: true,
      fontSize,
      margin: 2,
      background: "transparent",
      lineColor,
      fontOptions: "bold",
      textMargin: 2,
    });

    // Tag rects so print CSS keeps bars black and any backdrop white.
    svg.querySelectorAll("rect").forEach((rect) => {
      const fill = (rect.getAttribute("fill") || "").toLowerCase();
      const isBackground =
        fill === "#ffffff" ||
        fill === "#fff" ||
        fill === "white" ||
        fill === "transparent" ||
        fill === "none";
      if (isBackground) {
        rect.classList.add("barcode-bg");
      } else {
        rect.setAttribute("fill", lineColor);
        rect.classList.add("barcode-bar");
      }
    });

    svg.classList.add("barcode-svg");
    return true;
  } catch {
    return false;
  }
}

/** GS1 mod-10 check: true when the last digit matches the rest. */
function hasGs1Check(code: string): boolean {
  let sum = 0;
  const body = code.slice(0, -1);
  for (let i = 0; i < body.length; i++) {
    sum += (body.charCodeAt(body.length - 1 - i) - 48) * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10 === Number(code[code.length - 1]);
}

/** Retail symbology for a code: EAN/UPC when the digits allow it, else Code 128. */
export function labelBarcodeFormat(code: string): "EAN13" | "UPC" | "EAN8" | "CODE128" {
  if (/^\d{13}$/.test(code) && hasGs1Check(code)) return "EAN13";
  if (/^\d{12}$/.test(code) && hasGs1Check(code)) return "UPC";
  if (/^\d{8}$/.test(code) && hasGs1Check(code)) return "EAN8";
  return "CODE128";
}

/**
 * Bar height as a share of the symbol's width. An EAN-13 at standard size is
 * about 31 mm of bars, 23 mm tall, so labels look like the barcodes on shop
 * shelves instead of a thin strip or a tall block.
 */
export const LABEL_BAR_HEIGHT_RATIO = 0.62;
/** Height limits in modules (narrowest bar widths). */
const MIN_BAR_HEIGHT_MODULES = 34;
const MAX_BAR_HEIGHT_MODULES = 66;

function decorate(svg: SVGSVGElement, lineColor: string) {
  svg.querySelectorAll("rect").forEach((rect) => {
    const fill = (rect.getAttribute("fill") || "").toLowerCase();
    if (fill === "#ffffff" || fill === "#fff" || fill === "white") {
      rect.classList.add("barcode-bg");
    } else {
      rect.setAttribute("fill", lineColor);
      rect.classList.add("barcode-bar");
    }
  });

  // Scale with the label instead of a fixed pixel size.
  const w = svg.getAttribute("width");
  const h = svg.getAttribute("height");
  if (w && h) {
    svg.setAttribute("viewBox", `0 0 ${parseFloat(w)} ${parseFloat(h)}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.removeAttribute("width");
    svg.removeAttribute("height");
  }
  svg.classList.add("barcode-svg");
}

/**
 * Render a printable product barcode with retail proportions: EAN-13 / UPC /
 * EAN-8 (guard bars and grouped digits) when the code is one, otherwise
 * Code 128. Bars are tall and the number underneath is large and readable.
 */
export function renderLabelBarcode(
  svg: SVGSVGElement,
  value: string,
  options: { lineColor?: string } = {},
): boolean {
  const code = value.trim();
  svg.innerHTML = "";
  if (!code) return false;

  const lineColor = options.lineColor ?? "#000000";
  const moduleWidth = 2;
  const margin = 10;
  const format = labelBarcodeFormat(code);
  const isRetail = format !== "CODE128";

  const draw = (heightModules: number) =>
    JsBarcode(svg, code, {
      format,
      width: moduleWidth,
      height: heightModules * moduleWidth,
      displayValue: true,
      font: "ui-monospace, Menlo, Consolas, monospace",
      fontOptions: isRetail ? "" : "bold",
      fontSize: isRetail ? 22 : 20,
      textMargin: 3,
      margin,
      marginTop: 6,
      marginBottom: 6,
      // EAN/UPC: long guard bars with the digits tucked between them.
      flat: false,
      background: "#ffffff",
      lineColor,
    });

  try {
    // First pass measures the symbol, second sets the height from its width.
    draw(MIN_BAR_HEIGHT_MODULES);
    const symbolModules =
      (parseFloat(svg.getAttribute("width") || "0") - margin * 2) / moduleWidth;
    const heightModules = Math.round(
      Math.min(
        MAX_BAR_HEIGHT_MODULES,
        Math.max(MIN_BAR_HEIGHT_MODULES, symbolModules * LABEL_BAR_HEIGHT_RATIO),
      ),
    );
    svg.innerHTML = "";
    draw(heightModules);
    decorate(svg, lineColor);
    return true;
  } catch {
    return false;
  }
}

/** Wait until barcode SVGs have non-empty content (JsBarcode runs after mount). */
export function waitForBarcodeRender(
  container: HTMLElement | null,
  timeoutMs = 800,
): Promise<void> {
  if (!container) return Promise.resolve();

  return new Promise((resolve) => {
    const started = performance.now();

    const check = () => {
      const svgs = container.querySelectorAll("svg");
      const ready =
        svgs.length > 0 &&
        Array.from(svgs).every((svg) => svg.querySelector("rect, path, g"));

      if (ready || performance.now() - started > timeoutMs) {
        resolve();
        return;
      }
      requestAnimationFrame(check);
    };

    requestAnimationFrame(check);
  });
}
