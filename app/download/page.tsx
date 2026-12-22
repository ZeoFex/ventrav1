import { SiteFooter } from "@/app/components/landing/site-footer";
import { Metadata } from "next";
import { DownloadMatrix, DownloadPageContent } from "./download-page-content";
// Single source of truth for the desktop app version. Bumping
// package.json version automatically updates the badge below.
import pkg from "@/package.json";

export const metadata: Metadata = {
  title: "Download",
  description:
    "Download VentraPOS for Windows, macOS or Linux, or add it to your iPhone or iPad home screen. Published by ZeoFex Technologies.",
};

/**
 * Installers are built by .github/workflows/desktop.yml and attached to the
 * newest GitHub release under fixed names, so these links always give the
 * latest version. A NEXT_PUBLIC_* variable still overrides a link if set.
 */
const LATEST_RELEASE = "https://github.com/ZeoFex/ventrav1/releases/latest/download";

function buildDownloadMatrix(): DownloadMatrix {
  const winX64 =
    process.env.NEXT_PUBLIC_DESKTOP_INSTALLER_URL?.trim() || `${LATEST_RELEASE}/VentraPOS-Setup.exe`;
  return {
    windows: {
      x64: winX64,
      x86: process.env.NEXT_PUBLIC_WINDOWS_32_DESKTOP_DOWNLOAD_URL?.trim() || null,
    },
    macos: {
      arm64:
        process.env.NEXT_PUBLIC_MACOS_ARM64_DESKTOP_DOWNLOAD_URL?.trim() || `${LATEST_RELEASE}/VentraPOS-mac-arm64.dmg`,
      intel:
        process.env.NEXT_PUBLIC_MACOS_X64_DESKTOP_DOWNLOAD_URL?.trim() || `${LATEST_RELEASE}/VentraPOS-mac-x64.dmg`,
    },
    linux: {
      x64:
        process.env.NEXT_PUBLIC_LINUX_DESKTOP_DOWNLOAD_URL?.trim() || `${LATEST_RELEASE}/VentraPOS.AppImage`,
    },
  };
}

export default function DownloadPage() {
  const downloadMatrix = buildDownloadMatrix();
  const appVersion = pkg.version;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <main className="flex-1 pt-8">
        <DownloadPageContent downloadMatrix={downloadMatrix} appVersion={appVersion} />
      </main>
      <SiteFooter />
    </div>
  );
}
