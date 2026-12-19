"use client";

import { Camera, Loader2, ScanBarcode, Smartphone } from "lucide-react";
import { useCallback, useState } from "react";
import { PosBarcodeCamera, type PosBarcodeScanResult } from "./pos-barcode-camera";
import { useIsDesktopLayout, usePosKeyboardWedge } from "./use-pos-keyboard-wedge";
import { usePhoneScanRelay } from "./use-phone-scan-relay";

type BarcodeCameraOrPhoneProps = {
  active: boolean;
  /** When false, input is ignored (for example during a lookup). */
  scanEnabled?: boolean;
  onScan: (code: string, meta?: PosBarcodeScanResult) => void;
  className?: string;
};

/**
 * Barcode input that fits the device:
 * - Phone or tablet: the live camera.
 * - Laptop or desktop: a QR code to scan with a phone first (laptop webcams
 *   are poor at barcodes), with a plug-in scanner accepted at the same time
 *   and the computer's own camera one tap away.
 */
export function BarcodeCameraOrPhone({
  active,
  scanEnabled = true,
  onScan,
  className,
}: BarcodeCameraOrPhoneProps) {
  const isDesktop = useIsDesktopLayout();
  const [useComputerCamera, setUseComputerCamera] = useState(false);

  // Each time the scanner opens again, start from the phone QR.
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) setUseComputerCamera(false);
  }

  const showPhonePanel = active && isDesktop && !useComputerCamera;

  const emit = useCallback(
    (code: string, source: string) => {
      if (!scanEnabled) return;
      const text = code.trim();
      if (!text) return;
      onScan(text, { text, format: source, confidence: 1 });
    },
    [onScan, scanEnabled],
  );

  const relay = usePhoneScanRelay(showPhonePanel, (code) => emit(code, "phone"));

  // A plug-in (USB / Bluetooth) scanner types the code and presses Enter.
  usePosKeyboardWedge({
    enabled: active && isDesktop,
    onBarcode: (raw) => emit(raw, "scanner"),
  });

  if (!active) return null;

  if (!showPhonePanel) {
    return (
      <div className={`relative ${className ?? ""}`}>
        <PosBarcodeCamera
          active
          scanEnabled={scanEnabled}
          onScan={onScan}
          className="h-full w-full"
        />
        {isDesktop ? (
          <button
            type="button"
            onClick={() => setUseComputerCamera(false)}
            className="absolute right-3 bottom-24 z-20 flex items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3.5 py-2 text-[12px] font-medium text-white backdrop-blur-md hover:bg-black/70"
          >
            <Smartphone className="size-4" aria-hidden />
            Scan with phone
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 overflow-y-auto bg-[#0b1512] px-6 pt-16 pb-6 text-center text-white ${className ?? ""}`}
    >
      <div className="rounded-2xl bg-white p-2.5 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.6)]">
        {relay.qrDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={relay.qrDataUrl}
            alt="QR code that opens the barcode scanner on your phone"
            width={200}
            height={200}
            className="block size-[200px]"
          />
        ) : (
          <div className="flex size-[200px] items-center justify-center text-[#4b5563]">
            {relay.error ? (
              <span className="px-4 text-[13px]">{relay.error}</span>
            ) : (
              <Loader2 className="size-6 animate-spin" aria-label="Preparing QR code" />
            )}
          </div>
        )}
      </div>

      <div className="max-w-[20rem] space-y-1.5">
        <p className="font-[family-name:var(--font-display)] text-[16px] font-semibold">
          Scan with your phone
        </p>
        <p className="text-[13px] leading-relaxed text-white/70">
          Point your phone camera at this code and open the link. Every barcode
          your phone reads lands here on this computer.
        </p>
        {relay.phoneUsed ? (
          <p className="text-[12px] font-medium text-[#6ffbbe]">Phone connected</p>
        ) : null}
      </div>

      <div className="flex w-full max-w-[20rem] items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-left">
        <ScanBarcode className="mt-0.5 size-4 shrink-0 text-[#FFD60A]" aria-hidden />
        <p className="text-[12px] leading-snug text-white/70">
          Have a barcode scanner plugged in? Just scan, it works while this
          window is open.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setUseComputerCamera(true)}
        className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-[13px] font-medium text-white/90 hover:bg-white/10"
      >
        <Camera className="size-4" aria-hidden />
        Use this computer&apos;s camera
      </button>
    </div>
  );
}
