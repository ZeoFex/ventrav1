"use client";

import { Zap, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  acceptCameraDecode,
  EMPTY_CAMERA_ACCEPT_STATE,
  type CameraAcceptState,
} from "@/app/lib/pos/barcode-scanner/accept-scan";

export type PosBarcodeScanResult = {
  text: string;
  format?: string;
  confidence?: number;
};

type PosBarcodeCameraProps = {
  active: boolean;
  /** When false, camera stays on but decode/accept is paused (during lookup). */
  scanEnabled?: boolean;
  onScan: (decodedText: string, meta?: PosBarcodeScanResult) => void;
  className?: string;
};

type CameraConstraintSet = MediaTrackConstraintSet & {
  torch?: boolean;
  zoom?: number;
};

/** Frames per second handed to the decoder. */
const DECODE_INTERVAL_MS = 90;

function cameraErrorMessage(err: unknown): string {
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return "The camera only works on a secure (https) page.";
  }
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera permission is blocked. Allow the camera in your browser settings, or scan with your phone.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No camera found on this device. Scan with your phone or a barcode scanner instead.";
  }
  if (name === "NotReadableError") {
    return "The camera is busy in another app. Close it and try again.";
  }
  return "Could not start the camera on this device.";
}

/**
 * Live barcode camera. Reads EAN, UPC, Code 128 and Code 39 at any angle,
 * upside down included (see AnyAngleDecoder).
 */
export function PosBarcodeCamera({
  active,
  scanEnabled = true,
  onScan,
  className,
}: PosBarcodeCameraProps) {
  const onScanRef = useRef(onScan);
  const scanEnabledRef = useRef(scanEnabled);
  const acceptStateRef = useRef<CameraAcceptState>(EMPTY_CAMERA_ACCEPT_STATE);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);

  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoomSupported, setZoomSupported] = useState(false);
  const [zoomValue, setZoomValue] = useState(1);
  const [zoomRange, setZoomRange] = useState({ min: 1, max: 1, step: 0.1 });
  const [cameraError, setCameraError] = useState<string | null>(null);

  onScanRef.current = onScan;
  scanEnabledRef.current = scanEnabled;

  const getCameraTrack = useCallback(() => trackRef.current, []);

  const toggleTorch = useCallback(async () => {
    const track = getCameraTrack();
    if (!track) return;
    try {
      const newState = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: newState } as CameraConstraintSet],
      });
      setTorchOn(newState);
    } catch (err) {
      console.error("Failed to toggle torch:", err);
    }
  }, [torchOn, getCameraTrack]);

  const changeZoom = useCallback(
    async (delta: number) => {
      const track = getCameraTrack();
      if (!track) return;
      try {
        const nextZoom = Math.max(
          zoomRange.min,
          Math.min(zoomRange.max, zoomValue + delta),
        );
        await track.applyConstraints({
          advanced: [{ zoom: nextZoom } as CameraConstraintSet],
        });
        setZoomValue(nextZoom);
      } catch (err) {
        console.error("Failed to change zoom:", err);
      }
    },
    [zoomRange, zoomValue, getCameraTrack],
  );

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let timer: number | null = null;
    const video = videoRef.current;
    setCameraError(null);
    acceptStateRef.current = EMPTY_CAMERA_ACCEPT_STATE;

    const openStream = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new DOMException("getUserMedia missing", "NotFoundError");
      }
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "SecurityError") throw err;
        return navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      }
    };

    const start = async () => {
      try {
        const { AnyAngleDecoder } = await import(
          "@/app/lib/pos/barcode-scanner/any-angle-decoder"
        );
        stream = await openStream();
        if (cancelled) return;

        if (!video) return;
        video.srcObject = stream;
        await video.play().catch(() => undefined);

        const track = stream.getVideoTracks()[0] ?? null;
        trackRef.current = track;
        if (track && typeof track.getCapabilities === "function") {
          const caps = track.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
            zoom?: { min?: number; max?: number; step?: number } | number;
          };
          if (caps.torch) setTorchSupported(true);
          if (caps.zoom && typeof caps.zoom !== "number" && (caps.zoom.max ?? 1) > (caps.zoom.min ?? 1)) {
            setZoomSupported(true);
            setZoomRange({
              min: caps.zoom.min || 1,
              max: caps.zoom.max || 1,
              step: caps.zoom.step || 0.1,
            });
            setZoomValue(caps.zoom.min || 1);
          }
        }

        const decoder = await AnyAngleDecoder.create();
        if (cancelled) return;

        const tick = async () => {
          if (cancelled) return;
          const started = performance.now();
          if (scanEnabledRef.current && video.readyState >= 2) {
            const hit = await decoder.read(video);
            if (hit && !cancelled && scanEnabledRef.current) {
              const decision = acceptCameraDecode({
                code: hit.text,
                format: hit.format,
                // Native and ZXing reads are already checksum-validated per symbol.
                errors: [0],
                now: Date.now(),
                state: acceptStateRef.current,
              });
              acceptStateRef.current = decision.state;
              if (decision.emit) {
                onScanRef.current(decision.emit, {
                  text: decision.emit,
                  format: hit.format,
                  confidence: 1,
                });
              }
            }
          }
          if (cancelled) return;
          const spent = performance.now() - started;
          timer = window.setTimeout(tick, Math.max(16, DECODE_INTERVAL_MS - spent));
        };
        void tick();
      } catch (err) {
        console.error("Barcode camera failed to start:", err);
        if (!cancelled) {
          const message = cameraErrorMessage(err);
          setCameraError(message);
          toast.error(message);
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      if (video) video.srcObject = null;
      trackRef.current = null;
      setTorchSupported(false);
      setTorchOn(false);
      setZoomSupported(false);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      <div className="absolute inset-0 bg-black">
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          muted
          playsInline
          autoPlay
          aria-label="Barcode camera preview"
        />
      </div>

      {cameraError ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 px-6">
          <p className="max-w-xs text-center text-[13px] leading-relaxed text-white/90">
            {cameraError}
          </p>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4">
        <div className="relative aspect-[4/3] max-h-[70%] w-[78%] max-w-[360px]">
          <div className="absolute top-0 left-0 h-8 w-8 rounded-tl-2xl border-t-[3px] border-l-[3px] border-[#FFD60A] drop-shadow-[0_0_8px_rgba(255,214,10,0.45)]" />
          <div className="absolute top-0 right-0 h-8 w-8 rounded-tr-2xl border-t-[3px] border-r-[3px] border-[#FFD60A] drop-shadow-[0_0_8px_rgba(255,214,10,0.45)]" />
          <div className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-[3px] border-l-[3px] border-[#FFD60A] drop-shadow-[0_0_8px_rgba(255,214,10,0.45)]" />
          <div className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-[3px] border-r-[3px] border-[#FFD60A] drop-shadow-[0_0_8px_rgba(255,214,10,0.45)]" />
          <div className="absolute inset-x-4 top-1/2 h-[1px] -translate-y-1/2 bg-gradient-to-r from-transparent via-[#FFD60A] to-transparent opacity-60 shadow-[0_0_12px_#FFD60A] animate-pulse" />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-[4.5rem] px-4 sm:bottom-[5rem]">
        <p className="text-center text-[12px] leading-snug text-white/80 drop-shadow-sm">
          Hold the barcode in frame, any way up
        </p>
      </div>

      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-full border border-white/10 bg-black/40 p-2 backdrop-blur-md sm:bottom-8">
        {torchSupported ? (
          <button
            type="button"
            onClick={toggleTorch}
            className={`flex size-11 items-center justify-center rounded-full transition-all active:scale-90 ${
              torchOn
                ? "bg-[#00ff9d] text-black shadow-[0_0_15px_#00ff9d]"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
            aria-label={torchOn ? "Turn torch off" : "Turn torch on"}
          >
            <Zap className={`size-5 ${torchOn ? "fill-current" : ""}`} />
          </button>
        ) : null}

        {zoomSupported ? (
          <div className="flex items-center gap-1 px-1">
            <button
              type="button"
              onClick={() => changeZoom(-0.5)}
              disabled={zoomValue <= zoomRange.min}
              className="flex size-10 items-center justify-center rounded-full text-white hover:bg-white/10 disabled:opacity-30 active:scale-90"
              aria-label="Zoom out"
            >
              <ZoomOut className="size-5" />
            </button>
            <div className="flex w-10 flex-col items-center">
              <span className="text-center text-[11px] font-bold uppercase tracking-tighter text-white/50">
                Zoom
              </span>
              <span className="font-mono text-[13px] font-bold text-white">
                {zoomValue.toFixed(1)}x
              </span>
            </div>
            <button
              type="button"
              onClick={() => changeZoom(0.5)}
              disabled={zoomValue >= zoomRange.max}
              className="flex size-10 items-center justify-center rounded-full text-white hover:bg-white/10 disabled:opacity-30 active:scale-90"
              aria-label="Zoom in"
            >
              <ZoomIn className="size-5" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
