import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from "@zxing/library";
import { applyZxingCode128Fix } from "./zxing-code128-fix";

/**
 * Reads retail barcodes from live video at any angle, upside down included.
 *
 * - Uses the browser's own BarcodeDetector when it has one (Android Chrome,
 *   macOS Chrome): it already finds codes at any rotation.
 * - Otherwise rotates the frame and decodes with ZXing. 1D readers scan every
 *   row in both directions, so trying 0°, 45°, 90° and 135° covers every
 *   orientation (180° is 0° read backwards, 225° is 45° backwards, and so on),
 *   and no code is ever more than 22.5° off a tried angle. All four are tried
 *   on every frame, starting with the last angle that worked.
 */

export type FrameRead = { text: string; format: string };

/** Angles tried by the ZXing path on each frame. */
export const ZXING_SCAN_ANGLES = [0, 90, 45, 135] as const;

/** Widest upright frame handed to ZXing (pixels). */
const ZXING_MAX_FULL_WIDTH = 1280;
/** Largest centred square used for tilted reads (pixels). */
const ZXING_MAX_SQUARE = 720;
/** After this many misses in a row, stop favouring the last angle that worked. */
const ANGLE_LOCK_MISSES = 6;

const NATIVE_FORMATS = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
] as const;

const ZXING_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
];

const ZXING_FORMAT_NAME: Partial<Record<BarcodeFormat, string>> = {
  [BarcodeFormat.EAN_13]: "ean_13",
  [BarcodeFormat.EAN_8]: "ean_8",
  [BarcodeFormat.UPC_A]: "upc_a",
  [BarcodeFormat.UPC_E]: "upc_e",
  [BarcodeFormat.CODE_128]: "code_128",
  [BarcodeFormat.CODE_39]: "code_39",
};

type NativeDetector = {
  detect: (source: ImageBitmapSource) => Promise<{ rawValue: string; format: string }[]>;
};

type NativeDetectorCtor = {
  new (opts: { formats: string[] }): NativeDetector;
  getSupportedFormats?: () => Promise<string[]>;
};

/** Canvas size needed to hold a w×h image rotated by `deg` without clipping. */
export function rotatedCanvasSize(
  w: number,
  h: number,
  deg: number,
): { width: number; height: number } {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    width: Math.ceil(w * cos + h * sin - 1e-6),
    height: Math.ceil(w * sin + h * cos - 1e-6),
  };
}

async function createNativeDetector(): Promise<NativeDetector | null> {
  if (typeof window === "undefined") return null;
  const Ctor = (window as unknown as { BarcodeDetector?: NativeDetectorCtor })
    .BarcodeDetector;
  if (!Ctor) return null;
  try {
    const supported = (await Ctor.getSupportedFormats?.()) ?? [];
    const formats = NATIVE_FORMATS.filter((f) => supported.includes(f));
    if (!formats.includes("ean_13") || !formats.includes("code_128")) return null;
    return new Ctor({ formats: [...formats] });
  } catch {
    return null;
  }
}

export class AnyAngleDecoder {
  private native: NativeDetector | null = null;
  private reader: MultiFormatReader | null = null;
  private frame: HTMLCanvasElement | null = null;
  private square: HTMLCanvasElement | null = null;
  private rotated: HTMLCanvasElement | null = null;
  private lockedAngle: number | null = null;
  private misses = 0;

  /** "native" or "zxing", for diagnostics. */
  get engine(): "native" | "zxing" {
    return this.native ? "native" : "zxing";
  }

  static async create(options?: { allowNative?: boolean }): Promise<AnyAngleDecoder> {
    const decoder = new AnyAngleDecoder();
    if (options?.allowNative !== false) {
      decoder.native = await createNativeDetector();
    }
    if (!decoder.native) decoder.setupZxing();
    return decoder;
  }

  private setupZxing() {
    applyZxingCode128Fix();
    const hints = new Map<DecodeHintType, unknown>();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, ZXING_FORMATS);
    // No TRY_HARDER: it scans every row and is too slow to try four angles a
    // frame. The default reads 15 rows around the middle, where the guide is.
    this.reader = new MultiFormatReader();
    this.reader.setHints(hints);
    this.frame = document.createElement("canvas");
    this.square = document.createElement("canvas");
    this.rotated = document.createElement("canvas");
  }

  async read(video: HTMLVideoElement): Promise<FrameRead | null> {
    if (!video.videoWidth || !video.videoHeight) return null;

    if (this.native) {
      try {
        const hits = await this.native.detect(video);
        const hit = hits.find((h) => h.rawValue?.trim());
        return hit ? { text: hit.rawValue.trim(), format: hit.format } : null;
      } catch {
        // Some devices drop the native detector mid-stream; fall back for good.
        this.native = null;
        this.setupZxing();
        return null;
      }
    }

    return this.readWithZxing(video);
  }

  /** Angles to try this frame: the last one that worked first, then the rest. */
  private anglesForFrame(): number[] {
    if (this.lockedAngle === null) return [...ZXING_SCAN_ANGLES];
    return [this.lockedAngle, ...ZXING_SCAN_ANGLES.filter((a) => a !== this.lockedAngle)];
  }

  private readWithZxing(video: HTMLVideoElement): FrameRead | null {
    const reader = this.reader;
    const frame = this.frame;
    const square = this.square;
    const rotated = this.rotated;
    if (!reader || !frame || !square || !rotated) return null;

    const vw = video.videoWidth;
    const vh = video.videoHeight;

    // Upright (and upside down): the whole frame, so wide codes are not cut.
    const fullScale = Math.min(1, ZXING_MAX_FULL_WIDTH / vw);
    const fw = Math.round(vw * fullScale);
    const fh = Math.round(vh * fullScale);
    if (frame.width !== fw || frame.height !== fh) {
      frame.width = fw;
      frame.height = fh;
    }
    const fctx = frame.getContext("2d", { willReadFrequently: true });
    if (!fctx) return null;
    fctx.imageSmoothingQuality = "high";
    fctx.drawImage(video, 0, 0, fw, fh);

    // Tilted: a centred square, so the rotated canvas stays small.
    const side = Math.min(vw, vh);
    const sq = Math.min(side, ZXING_MAX_SQUARE);
    if (square.width !== sq) {
      square.width = sq;
      square.height = sq;
    }
    const sctx = square.getContext("2d", { willReadFrequently: true });
    if (!sctx) return null;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(video, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, sq, sq);

    for (const angle of this.anglesForFrame()) {
      const hit =
        angle === 0
          ? decodeAtAngle(reader, frame, rotated, 0)
          : decodeAtAngle(reader, square, rotated, angle);
      if (hit) {
        this.lockedAngle = angle;
        this.misses = 0;
        return hit;
      }
    }
    if (this.lockedAngle !== null) {
      this.misses += 1;
      if (this.misses >= ANGLE_LOCK_MISSES) {
        this.lockedAngle = null;
        this.misses = 0;
      }
    }
    return null;
  }
}

/** Draw `source` rotated by `deg` onto `target` (resized to fit) and decode it. */
export function decodeAtAngle(
  reader: MultiFormatReader,
  source: HTMLCanvasElement,
  target: HTMLCanvasElement,
  deg: number,
): FrameRead | null {
  const { width: sw, height: sh } = source;
  let canvas = source;

  if (deg % 360 !== 0) {
    const size = rotatedCanvasSize(sw, sh, deg);
    if (target.width !== size.width || target.height !== size.height) {
      target.width = size.width;
      target.height = size.height;
    }
    const tctx = target.getContext("2d", { willReadFrequently: true });
    if (!tctx) return null;
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    // White fill so the corners outside the photo read as quiet zone, not bars.
    tctx.fillStyle = "#ffffff";
    tctx.fillRect(0, 0, size.width, size.height);
    tctx.translate(size.width / 2, size.height / 2);
    tctx.rotate((deg * Math.PI) / 180);
    tctx.drawImage(source, -sw / 2, -sh / 2);
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    canvas = target;
  }

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const { width, height } = canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const luma = new Uint8ClampedArray(width * height);
  const px = image.data;
  for (let i = 0, j = 0; j < luma.length; i += 4, j += 1) {
    luma[j] = (px[i]! * 77 + px[i + 1]! * 150 + px[i + 2]! * 29) >> 8;
  }

  try {
    const source = new RGBLuminanceSource(luma, width, height);
    const result = reader.decodeWithState(new BinaryBitmap(new HybridBinarizer(source)));
    const text = result.getText()?.trim();
    if (!text) return null;
    return {
      text,
      format: ZXING_FORMAT_NAME[result.getBarcodeFormat()] ?? "unknown",
    };
  } catch {
    return null;
  } finally {
    reader.reset();
  }
}
