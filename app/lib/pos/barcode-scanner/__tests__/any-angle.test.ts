import { BitArray, Code128Reader } from "@zxing/library";
import JsBarcode from "jsbarcode";
import { describe, expect, it } from "vitest";
import { rotatedCanvasSize } from "../any-angle-decoder";
import { applyZxingCode128Fix } from "../zxing-code128-fix";
import { labelBarcodeFormat } from "@/app/lib/barcode-render";

/** Code 128 modules for "483920", as JsBarcode prints them. */
function code128Modules(text: string): string {
  const out: { encodings?: { data: string }[] } = {};
  JsBarcode(out, text, { format: "CODE128" });
  return (out.encodings ?? []).map((e) => e.data).join("");
}
const CODE128_483920 = code128Modules("483920");

function row(leadingDark: number): BitArray {
  const bits: number[] = [];
  for (let i = 0; i < leadingDark; i++) bits.push(1);
  for (let i = 0; i < 60; i++) bits.push(0);
  for (const ch of CODE128_483920) for (let k = 0; k < 3; k++) bits.push(ch === "1" ? 1 : 0);
  for (let i = 0; i < 60; i++) bits.push(0);
  const out = new BitArray(bits.length);
  bits.forEach((b, i) => {
    if (b) out.set(i);
  });
  return out;
}

describe("rotatedCanvasSize", () => {
  it("swaps sides at 90 and 270 degrees", () => {
    expect(rotatedCanvasSize(1280, 720, 90)).toEqual({ width: 720, height: 1280 });
    expect(rotatedCanvasSize(1280, 720, 270)).toEqual({ width: 720, height: 1280 });
  });

  it("grows to hold a 45 degree turn without clipping", () => {
    const { width, height } = rotatedCanvasSize(100, 100, 45);
    expect(width).toBe(142);
    expect(height).toBe(142);
  });
});

describe("Code 128 start pattern fix", () => {
  it("reads a Code 128 row that starts with something dark", () => {
    applyZxingCode128Fix();
    for (const lead of [0, 40, 300]) {
      const result = new Code128Reader().decodeRow(0, row(lead), new Map());
      expect(result.getText()).toBe("483920");
    }
  });
});

describe("labelBarcodeFormat", () => {
  it("uses EAN/UPC symbols only when the check digit is right", () => {
    expect(labelBarcodeFormat("5901234123457")).toBe("EAN13");
    expect(labelBarcodeFormat("5901234123458")).toBe("CODE128");
    expect(labelBarcodeFormat("036000291452")).toBe("UPC");
    expect(labelBarcodeFormat("96385074")).toBe("EAN8");
    expect(labelBarcodeFormat("483920")).toBe("CODE128");
    expect(labelBarcodeFormat("VTR-MX5OUTUS-3MS8WQ")).toBe("CODE128");
  });
});
