"use client";

import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";

export type PhoneScanRelay = {
  /** QR image (data URL) that opens the phone scanner page. */
  qrDataUrl: string | null;
  /** The link inside the QR, for "copy link" or tests. */
  pairUrl: string | null;
  error: string | null;
  /** True once the phone has sent at least one scan. */
  phoneUsed: boolean;
};

const POLL_MS = 600;

/**
 * Pairs this computer with a phone: creates a short-lived relay session,
 * shows its link as a QR code, and hands every barcode the phone sends to
 * `onScan`. Runs only while `enabled`.
 */
export function usePhoneScanRelay(
  enabled: boolean,
  onScan: (barcode: string) => void,
): PhoneScanRelay {
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [pairUrl, setPairUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phoneUsed, setPhoneUsed] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let timer: number | null = null;
    setError(null);
    setPhoneUsed(false);

    const poll = async (sessionId: string, token: string) => {
      if (cancelled) return;
      try {
        const res = await fetch(
          `/api/pos/relay/${encodeURIComponent(sessionId)}/poll?token=${encodeURIComponent(token)}`,
          { cache: "no-store" },
        );
        if (res.ok && !cancelled) {
          const data = (await res.json()) as {
            scans: { id: string; barcode: string }[];
          };
          for (const scan of data.scans) {
            setPhoneUsed(true);
            onScanRef.current(scan.barcode);
          }
        }
      } catch {
        // Network blip: keep polling.
      }
      if (!cancelled) timer = window.setTimeout(() => void poll(sessionId, token), POLL_MS);
    };

    (async () => {
      try {
        const res = await fetch("/api/pos/relay", { method: "POST" });
        if (!res.ok) throw new Error("Could not start pairing");
        const data = (await res.json()) as { sessionId: string; token: string };
        if (cancelled) return;
        const url = `${window.location.origin}/pos-scan?s=${encodeURIComponent(
          data.sessionId,
        )}&t=${encodeURIComponent(data.token)}`;
        const dataUrl = await QRCode.toDataURL(url, {
          width: 240,
          margin: 2,
          color: { dark: "#0a0a0a", light: "#ffffff" },
        });
        if (cancelled) return;
        setPairUrl(url);
        setQrDataUrl(dataUrl);
        void poll(data.sessionId, data.token);
      } catch (err) {
        console.error("Phone scan pairing failed:", err);
        if (!cancelled) setError("Could not create the phone link. Check your connection.");
      }
    })();

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      setQrDataUrl(null);
      setPairUrl(null);
    };
  }, [enabled]);

  return { qrDataUrl, pairUrl, error, phoneUsed };
}
