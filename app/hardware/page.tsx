import type { Metadata } from "next";
import Link from "next/link";
import { Barcode, Laptop, Printer, ScanLine, Smartphone, Tag, type LucideIcon } from "lucide-react";
import { PublicShell } from "@/app/components/landing/public-shell";

export const metadata: Metadata = {
    title: "Hardware",
    description: "What you need to run VentraPOS: a phone, tablet or computer, plus an optional barcode scanner and 58 mm receipt printer.",
    alternates: { canonical: "/hardware" },
};

const items: { icon: LucideIcon; title: string; body: string; tip?: string }[] = [
    {
        icon: Laptop,
        title: "A computer, phone or tablet",
        body: "VentraPOS runs in any up-to-date browser. There is also a desktop app for Windows 10 or 11, macOS and Linux, and you can add it to the home screen of an iPhone, iPad or Android phone.",
        tip: "Any device you already own will do to start.",
    },
    {
        icon: Barcode,
        title: "Barcode scanner",
        body: "Any USB or Bluetooth scanner that types the code like a keyboard works with VentraPOS. Plug it in, open the till and scan. There is nothing to install.",
        tip: "Choose one that reads both 1D barcodes and QR codes.",
    },
    {
        icon: ScanLine,
        title: "No scanner? Use the camera",
        body: "On a phone, tablet or laptop with a camera, tap the scan button on the till and point the camera at the barcode.",
    },
    {
        icon: Printer,
        title: "Receipt printer",
        body: "Receipts are laid out for 58 mm thermal paper. Any receipt printer your computer or phone can print to will work, over USB, Bluetooth or Wi-Fi. Every receipt carries a QR code the customer can scan to check it online.",
        tip: "Set the printer's paper size to 58 mm and its margins to none.",
    },
    {
        icon: Tag,
        title: "Barcode labels",
        body: "For goods without a barcode, VentraPOS makes one. Print the labels from Products, then Barcodes, on a label printer or on normal paper and cut them out.",
    },
    {
        icon: Smartphone,
        title: "Mobile money",
        body: "Record MoMo payments at the till next to cash and card. You do not need a separate machine for this.",
    },
];

export default function HardwarePage() {
    return (
        <PublicShell>
            <main className="flex-1 px-4 pb-20 pt-12 sm:px-6">
                <div className="mx-auto max-w-5xl">
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">Hardware</h1>
                    <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
                        You can start selling with the phone in your pocket. Add a scanner and a receipt printer when the queue gets longer.
                    </p>

                    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map(({ icon: Icon, title, body, tip }) => (
                            <div key={title} className="flex flex-col rounded-2xl border border-border bg-card p-6">
                                <div className="flex size-11 items-center justify-center rounded-xl bg-[#006c49]/10 text-[#006c49] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]">
                                    <Icon className="size-5" />
                                </div>
                                <h2 className="mt-4 text-lg font-bold text-foreground">{title}</h2>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
                                {tip && <p className="mt-3 text-sm font-medium text-[#006c49] dark:text-[#6ffbbe]">{tip}</p>}
                            </div>
                        ))}
                    </div>

                    <div className="mt-12 rounded-2xl bg-[#003527] p-8 text-white">
                        <h2 className="text-2xl font-bold">Not sure what to buy?</h2>
                        <p className="mt-2 max-w-xl text-white/80">
                            Tell us what you sell and how busy you get, and we will tell you what is worth buying and what you can do without.
                        </p>
                        <Link href="/contact" className="mt-5 inline-flex rounded-full bg-[#6ffbbe] px-5 py-2.5 text-sm font-bold text-[#003527] hover:bg-[#6ffbbe]/90">
                            Ask us
                        </Link>
                    </div>
                </div>
            </main>
        </PublicShell>
    );
}
