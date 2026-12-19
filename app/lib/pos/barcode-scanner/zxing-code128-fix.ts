import { Code128Reader, NotFoundException, OneDReader, type BitArray } from "@zxing/library";

/**
 * @zxing/library (0.22 and 0.23) has a bug in Code128Reader.findStartPattern:
 * when the first dark run in a row is not the start pattern, it shrinks its
 * counter array with `slice(2)`, so every later match fails. In a camera
 * picture the row almost always starts with something dark (a hand, the
 * shelf, the label edge), so Code 128 labels were close to unreadable.
 *
 * This replaces the method with the logic of the original Java ZXing.
 */

type Code128Statics = {
  findStartPattern: (row: BitArray) => Int32Array;
  MAX_AVG_VARIANCE: number;
  MAX_INDIVIDUAL_VARIANCE: number;
  CODE_START_A: number;
  CODE_START_C: number;
  CODE_PATTERNS: Int32Array[];
  __ventraStartPatternFix?: boolean;
};

type OneDStatics = {
  patternMatchVariance: (
    counters: Int32Array,
    pattern: Int32Array,
    maxIndividualVariance: number,
  ) => number;
};

export function applyZxingCode128Fix(): void {
  const reader = Code128Reader as unknown as Code128Statics;
  if (reader.__ventraStartPatternFix) return;
  const oneD = OneDReader as unknown as OneDStatics;

  reader.findStartPattern = function findStartPattern(row: BitArray): Int32Array {
    const width = row.getSize();
    const rowOffset = row.getNextSet(0);
    let counterPosition = 0;
    const counters = new Int32Array(6);
    let patternStart = rowOffset;
    let isWhite = false;
    const patternLength = 6;

    for (let i = rowOffset; i < width; i++) {
      if (row.get(i) !== isWhite) {
        counters[counterPosition]! += 1;
        continue;
      }
      if (counterPosition === patternLength - 1) {
        let bestVariance = reader.MAX_AVG_VARIANCE;
        let bestMatch = -1;
        for (let code = reader.CODE_START_A; code <= reader.CODE_START_C; code++) {
          const variance = oneD.patternMatchVariance(
            counters,
            reader.CODE_PATTERNS[code]!,
            reader.MAX_INDIVIDUAL_VARIANCE,
          );
          if (variance < bestVariance) {
            bestVariance = variance;
            bestMatch = code;
          }
        }
        // Quiet zone before the start pattern: at least half its width.
        if (
          bestMatch >= 0 &&
          row.isRange(
            Math.max(0, Math.floor(patternStart - (i - patternStart) / 2)),
            patternStart,
            false,
          )
        ) {
          return Int32Array.from([patternStart, i, bestMatch]);
        }
        patternStart += counters[0]! + counters[1]!;
        counters.copyWithin(0, 2, 2 + counterPosition - 1);
        counters[counterPosition - 1] = 0;
        counters[counterPosition] = 0;
        counterPosition--;
      } else {
        counterPosition++;
      }
      counters[counterPosition] = 1;
      isWhite = !isWhite;
    }
    throw new NotFoundException();
  };
  reader.__ventraStartPatternFix = true;
}
