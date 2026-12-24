"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useRef,
  useMemo,
  useState,
  useEffect,
  type FormEvent,
} from "react";
import { ArrowLeft, ImageIcon, Loader2, RefreshCw, X, Camera } from "lucide-react";
import { toast } from "sonner";
import { BarcodeCameraOrPhone } from "../pos/sale/barcode-camera-or-phone";
import { ProductItemPhotoCapture } from "./product-item-photo-capture";
import { generateProductSku } from "./product-catalog-codes";
import { ProductsPageShell } from "./products-page-shell";
import { useCategories, useTags } from "./products-data-hooks";
import { SearchableCombobox, type ComboboxOption } from "@/components/ui/searchable-combobox";
import { useUploadThing } from "@/app/lib/uploadthing";
import { useSWRConfig } from "swr";
import {
  PRODUCT_UNITS,
  DEFAULT_PRODUCT_UNIT,
  getUnit,
  isDecimalUnit,
} from "@/app/lib/product-units";
import { parseAmountInput, formatAmountGrouping } from "@/app/lib/parse-amount";
import { AmountInput } from "@/app/components/dashboard/ui/amount-input";

export type ProductFormInitialValues = {
  name: string;
  sku: string;
  /** Retail barcode (EAN/UPC/Code128) — separate from internal SKU. */
  barcode?: string;
  description: string;
  price: number | "";
  /** Cost per unit (GHS); optional — used for COGS / P&L. */
  costPrice?: number | "" | null;
  stock: number;
  reorderAt: number | "";
  categoryId: string;
  tagIds: string[];
  status: string;
  imageSrc: string | null;
  /** Unit of measure; omit to default to "piece". */
  unit?: string;
  /** Optional expiry day, "YYYY-MM-DD"; blank means none. */
  expiryDate?: string | null;
  variations: any[];
};

import { useSession } from "@/app/components/auth/use-session";
import { Plus, Trash2 } from "lucide-react";

type ProductFormProps = {
  mode: "new" | "edit";
  productId: string;
  initial: ProductFormInitialValues;
  title: string;
  shellDescription: string;
  /** Open the item camera when a scanned barcode was not found in any catalog. */
  promptItemPhoto?: boolean;
  /** Category label from a barcode lookup, matched to an existing category when possible. */
  suggestedCategoryName?: string | null;
};

type ScanFieldPatch = {
  name?: string | null;
  description?: string | null;
  brand?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  unit?: string | null;
};

function matchKnownUnit(raw: string | null | undefined): string | null {
  const value = raw?.trim().toLowerCase();
  if (!value) return null;
  const hit = PRODUCT_UNITS.find(
    (unit) =>
      unit.value === value ||
      unit.short.toLowerCase() === value ||
      unit.label.toLowerCase() === value,
  );
  return hit?.value ?? null;
}

export function ProductForm({
  mode,
  productId,
  initial,
  title,
  shellDescription,
  promptItemPhoto = false,
  suggestedCategoryName = null,
}: ProductFormProps) {
  const router = useRouter();
  const { mutate: revalidateProductCaches } = useSWRConfig();
  const [isSaving, setIsSaving] = useState(false);

  const [name, setName] = useState(initial.name);
  const [sku, setSku] = useState(initial.sku);
  const [barcode, setBarcode] = useState(initial.barcode ?? "");
  const [description, setDescription] = useState(initial.description);
  const [price, setPrice] = useState(
    initial.price === "" ? "" : formatAmountGrouping(String(initial.price)),
  );
  const [costPrice, setCostPrice] = useState(
    initial.costPrice === undefined || initial.costPrice === null || initial.costPrice === ""
      ? ""
      : formatAmountGrouping(String(initial.costPrice)),
  );
  const [stock, setStock] = useState<number | "">(
    initial.stock === 0 ? "" : initial.stock,
  );
  const [reorderAt, setReorderAt] = useState<number | "">(initial.reorderAt);
  const [expiryDate, setExpiryDate] = useState<string>(initial.expiryDate ?? "");
  const [categoryId, setCategoryId] = useState(
    initial.categoryId === "all" ? "" : initial.categoryId,
  );
  const [categorySearch, setCategorySearch] = useState("");
  const [nameSuggestions, setNameSuggestions] = useState<ComboboxOption[]>([]);
  const [nameSearchLoading, setNameSearchLoading] = useState(false);
  const [tagIds, setTagIds] = useState<string[]>(initial.tagIds);
  const [status, setStatus] = useState<string>(initial.status);
  const [variations, setVariations] = useState<any[]>(initial.variations || []);

  // Unit of measure. If the saved value isn't one of our presets (i.e. the
  // user typed a custom unit last time), surface it via the "Other" path.
  const initialUnit = (initial.unit || DEFAULT_PRODUCT_UNIT).toLowerCase();
  const initialUnitIsPreset = PRODUCT_UNITS.some((u) => u.value === initialUnit);
  const [unitSelect, setUnitSelect] = useState<string>(
    initialUnitIsPreset ? initialUnit : "other",
  );
  const [unitCustom, setUnitCustom] = useState<string>(
    initialUnitIsPreset ? "" : initial.unit || "",
  );
  const unit = unitSelect === "other" ? unitCustom.trim().toLowerCase() : unitSelect;
  const unitMeta = getUnit(unit);
  // Stock is an integer in the database. For weight/volume units, we still
  // keep step=1 to avoid silent truncation and instead tip the user to stock
  // in a smaller unit (grams, mL) when they need fractional precision.
  const needsSmallerUnitTip = isDecimalUnit(unit);
  const [isScanningMode, setIsScanningMode] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [pendingCategoryName, setPendingCategoryName] = useState<string | null>(null);

  const { user } = useSession();

  const suggestedTypes = useMemo(() => {
    const bType = user?.businessType || "general_retail_store";
    if (bType === "boutique_fashion" || bType === "boutique") return ["Size", "Color"];
    if (bType === "agrochemical_shop" || bType === "agro_chemicals")
      return ["Pack size", "Volume / weight", "Concentration"];
    if (bType === "pharmacy") return ["Dosage", "Pack Size"];
    if (bType === "electronics_store" || bType === "electronics")
      return ["Storage", "Color", "Model"];
    if (bType === "cold_store") return ["Cut", "Weight", "Pack Size"];
    return ["Size", "Color", "Material", "Style"];
  }, [user?.businessType]);

  const addVariation = (type: string) => {
    setVariations((prev) => [
      ...prev,
      { id: Math.random().toString(36).substr(2, 9), name: "", type, priceGhs: price, stock: "", sku: "", barcode: "" },
    ]);
  };

  const removeVariation = (id: string) => {
    setVariations((prev) => prev.filter((v) => v.id !== id));
  };

  const updateVariation = (id: string, updates: any) => {
    setVariations((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...updates } : v)),
    );
  };

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(initial.imageSrc);

  const { categories, mutate: mutateCategories } = useCategories(categorySearch);

  useEffect(() => {
    if (mode === "new" && promptItemPhoto) setPhotoOpen(true);
  }, [mode, promptItemPhoto]);

  useEffect(() => {
    if (suggestedCategoryName) setPendingCategoryName(suggestedCategoryName);
  }, [suggestedCategoryName]);

  useEffect(() => {
    if (!pendingCategoryName || categoryId) return;
    const match = (Array.isArray(categories) ? categories : []).find(
      (category: { id: string; name: string }) =>
        category.name.trim().toLowerCase() === pendingCategoryName.trim().toLowerCase(),
    );
    if (match) setCategoryId(match.id);
  }, [pendingCategoryName, categories, categoryId]);
  const { tags = [] } = useTags();

  const categoryOptions: ComboboxOption[] = useMemo(
    () =>
      (Array.isArray(categories) ? categories : []).map(
        (c: { id: string; name: string }) => ({ value: c.id, label: c.name }),
      ),
    [categories],
  );

  const handleCreateCategory = useCallback(
    async (catName: string): Promise<ComboboxOption | null> => {
      const res = await fetch("/api/products/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: catName }),
      });
      if (!res.ok) return null;
      const created = await res.json();
      await mutateCategories();
      return { value: created.id, label: created.name };
    },
    [mutateCategories],
  );

  const searchProductNames = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setNameSuggestions([]);
      return;
    }
    setNameSearchLoading(true);
    try {
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(q)}&limit=8`);
      if (!res.ok) return;
      const data = await res.json();
      setNameSuggestions(
        (data.results ?? []).map((p: { id: string; name: string; sku: string }) => ({
          value: p.id,
          label: `${p.name} (${p.sku})`,
        })),
      );
    } finally {
      setNameSearchLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => searchProductNames(name), 200);
    return () => window.clearTimeout(t);
  }, [name, searchProductNames]);
  const { startUpload, isUploading } = useUploadThing("productImage");

  const attachItemPhoto = (file: File) => {
    setSelectedFile(file);
    setImagePreview((current) => {
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setPhotoOpen(false);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) attachItemPhoto(file);
  };

  const applyScanFields = useCallback((patch: ScanFieldPatch, replace = false): boolean => {
    const nextName = patch.name?.trim();
    if (nextName) {
      setName((current) => (replace || !current.trim() ? nextName : current));
    }

    const brand = patch.brand?.trim() ?? "";
    const notes = patch.description?.trim() ?? "";
    const nextDescription =
      notes && brand && !notes.toLowerCase().includes(brand.toLowerCase())
        ? `${brand} · ${notes}`
        : notes || (brand ? `Brand: ${brand}` : "");
    if (nextDescription) {
      setDescription((current) => (replace || !current.trim() ? nextDescription : current));
    }

    const knownUnit = matchKnownUnit(patch.unit);
    if (knownUnit) {
      setUnitSelect((current) => (current === DEFAULT_PRODUCT_UNIT ? knownUnit : current));
    }

    if (patch.category?.trim()) setPendingCategoryName(patch.category.trim());

    const imageUrl = patch.imageUrl?.trim();
    if (imageUrl) {
      setImagePreview((current) => (replace || !current ? imageUrl : current));
      if (replace) setSelectedFile(null);
      return true;
    }
    return false;
  }, []);

  const clearImage = () => {
    setSelectedFile(null);
    setImagePreview(null);
  };

  const toggleTag = (id: string) => {
    setTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );
  };

  const handleBarcodeScan = useCallback(
    async (scannedCode: string) => {
      const code = scannedCode.trim().replace(/\s+/g, "");
      setIsScanningMode(false);
      setBarcode(code);

      if (mode === "edit") {
        setIsLookingUp(true);
        toast.success("Barcode updated.");
        setIsLookingUp(false);
        return;
      }

      setIsLookingUp(true);
      toast.info("Looking up product details…");

      try {
        const ventraRes = await fetch(
          `/api/products/barcodes/lookup?sku=${encodeURIComponent(code)}`,
        );
        const ventraResult = await ventraRes.json();

        if (ventraRes.ok && ventraResult.found) {
          applyScanFields(
            {
              name: ventraResult.data.name,
              description: ventraResult.data.description,
              imageUrl: ventraResult.data.imageUrl,
            },
            true,
          );
          toast.success("Details loaded from your barcode label. Set your prices and save.");
          return;
        }

        const globalRes = await fetch(
          `/api/barcodes/global/lookup?barcode=${encodeURIComponent(code)}`,
        );
        if (globalRes.ok) {
          const global = await globalRes.json();
          if (global.found && global.productName) {
            applyScanFields(
              {
                name: global.productName,
                description: global.description,
                imageUrl: global.imageSrc,
                unit: global.unit,
              },
              true,
            );
            toast.success("Loaded from Ventra shared catalog. Set your prices and save.");
            return;
          }
        }

        const res = await fetch(
          `/api/products/lookup?barcode=${encodeURIComponent(code)}`,
        );
        const result = await res.json();
        const data = result.data ?? {};
        const hasImage = applyScanFields(
          {
            name: data.name,
            description: data.description,
            brand: data.brand,
            category: data.category,
            imageUrl: data.imageUrl,
            unit: data.unit,
          },
          Boolean(result.found),
        );

        if (res.ok && result.found) {
          toast.success(
            hasImage
              ? "Product details found. Review them and save."
              : "Product details found. Add a photo, then save.",
          );
          if (!hasImage) setPhotoOpen(true);
          return;
        }

        toast.info("Not in any catalog. Take a photo of the item, then complete the details and save.");
        setPhotoOpen(true);
      } catch {
        toast.error("Lookup failed. Take a photo, then enter the details and save.");
        setPhotoOpen(true);
      } finally {
        setIsLookingUp(false);
      }
    },
    [mode, applyScanFields],
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving || isUploading) return;
    setIsSaving(true);

    const priceNum = parseAmountInput(price);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      alert("Enter a valid price.");
      setIsSaving(false);
      return;
    }
    const stockNum = stock === "" ? 0 : Math.max(0, Math.round(Number(stock)));
    const cleanUnit = unit && unit.length > 0 ? unit : DEFAULT_PRODUCT_UNIT;
    if (costPrice !== "" && parseAmountInput(costPrice) < 0) {
      alert("Cost price cannot be negative.");
      setIsSaving(false);
      return;
    }
    const costParsed = costPrice === "" ? NaN : parseAmountInput(costPrice);
    const costStr =
      costPrice === "" || !Number.isFinite(costParsed)
        ? null
        : String(Math.max(0, costParsed));
    const productData = {
      name,
      sku,
      barcode: barcode.trim() || null,
      description,
      priceGhs: String(priceNum),
      costPriceGhs: costStr,
      stock: stockNum,
      reorderAt: Number(reorderAt) || 0,
      unit: cleanUnit,
      expiryDate: expiryDate || null,
      categoryId: categoryId || null,
      tagIds,
      status,
      imageSrc: imagePreview,
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      variations: variations.map((v) => ({
        ...v,
        stock: v.stock === "" || v.stock === undefined ? 0 : Number(v.stock),
        priceGhs:
          v.priceGhs == null || v.priceGhs === ""
            ? v.priceGhs
            : String(parseAmountInput(v.priceGhs)),
      })),
    };

    try {
      if (navigator.onLine) {
        // Online: upload image + save to server
        let finalImageSrc = imagePreview;

        if (selectedFile) {
          const uploadRes = await startUpload([selectedFile]);
          if (uploadRes?.[0]?.url) {
            finalImageSrc = uploadRes[0].url;
          } else {
            throw new Error("Image upload failed");
          }
        }

        const res = await fetch("/api/products", {
          method: mode === "new" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            ...productData, 
            id: mode === "edit" ? productId : undefined,
            imageSrc: finalImageSrc 
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(typeof err.error === "string" ? err.error : "Save failed");
        }

        await revalidateProductCaches(
          (key) => typeof key === "string" && key.startsWith("/api/products"),
          undefined,
          { revalidate: true },
        );
        toast.success(mode === "new" ? "Product saved" : "Changes saved");
      } else {
        // Offline: save to IndexedDB + queue for sync
        const { addToSyncQueue, cacheProduct } = await import("@/app/lib/offline/offline-db");
        const { assertOfflineAllowed } = await import("@/app/lib/offline/offline-window");
        assertOfflineAllowed();
        const { nanoid } = await import("nanoid");
        const offlineId = `offline-${nanoid(10)}`;

        // Cache locally so it shows in the product list
        await cacheProduct({
          id: offlineId,
          ...productData,
          priceGhs: price.toString(),
          imageSrc: imagePreview || null,
          _offline: true,
        });

        // Queue for server sync
        await addToSyncQueue({
          type: "add-product",
          payload: productData,
        });

        // Show toast
        const { toast } = await import("sonner");
        toast.info("Product saved offline", {
          description: "It'll sync automatically when you reconnect.",
        });
      }

      router.push("/dashboard/products");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save product. Please check your connection.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <ProductsPageShell
      title={title}
      description={shellDescription}
      actions={
        <Link
          href="/dashboard/products"
          className="btn-secondary px-4 py-2 border rounded-xl flex items-center gap-2"
        >
          <ArrowLeft className="size-4" /> Back
        </Link>
      }
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-8 rounded-3xl border border-border bg-white p-6 dark:bg-[#111]"
      >
        <section className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold ml-1">Product Name *</label>
              <div className="relative">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onFocus={() => {
                    if (name.trim().length >= 2) searchProductNames(name);
                  }}
                  className="w-full p-3 rounded-2xl border border-border bg-transparent text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10"
                  placeholder="e.g. Amoxicillin 500mg"
                  autoComplete="off"
                />
                {nameSuggestions.length > 0 && name.trim().length >= 2 && (
                  <ul
                    role="listbox"
                    className="absolute z-40 mt-1 max-h-48 w-full overflow-y-auto rounded-2xl border border-border bg-white shadow-lg dark:border-white/10 dark:bg-[#111]"
                  >
                    {nameSearchLoading && (
                      <li className="px-3 py-2 text-[13px] text-muted-foreground">Searching…</li>
                    )}
                    {nameSuggestions.map((s) => (
                      <li key={s.value}>
                        <button
                          type="button"
                          role="option"
                          className="w-full px-3 py-2.5 text-left text-[14px] hover:bg-muted"
                          onClick={() => {
                            setName(s.label.replace(/\s*\([^)]*\)$/, ""));
                            setNameSuggestions([]);
                          }}
                        >
                          {s.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold ml-1">Internal SKU *</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input required value={sku} onChange={(e) => setSku(e.target.value.toUpperCase())} className="flex-1 w-full p-3 rounded-2xl border border-border bg-transparent font-mono text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10" placeholder="Auto-generated" />
                <button type="button" onClick={() => setSku(generateProductSku())} className="flex items-center justify-center px-5 border border-border rounded-2xl hover:bg-muted transition-colors dark:border-white/10 h-[50px]" title="Generate Random SKU"><RefreshCw className="size-4" /></button>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t pt-8 dark:border-white/5">
          <h2 className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Pricing & stock</h2>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold ml-1">Price (GHS) *</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">₵</span>
                <AmountInput
                  required
                  value={price}
                  onChange={setPrice}
                  className="w-full p-3 pl-8 rounded-2xl border border-border bg-transparent text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10"
                />
                {unitMeta && unitSelect !== DEFAULT_PRODUCT_UNIT && (
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[12px] font-medium text-muted-foreground">
                    per {unitMeta.short}
                  </span>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold ml-1">Cost price (GHS)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">₵</span>
                <AmountInput
                  value={costPrice}
                  onChange={setCostPrice}
                  className="w-full p-3 pl-8 rounded-2xl border border-border bg-transparent text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10"
                  placeholder="Optional. What you paid for it"
                />
              </div>
              <p className="ml-1 text-[11px] text-muted-foreground">
                Per {unitMeta?.short ?? "unit"}. Leaving blank treats cost as zero in reports.
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold ml-1">
                Stock Quantity
                {unitMeta && unitMeta.value !== DEFAULT_PRODUCT_UNIT && (
                  <span className="ml-1 text-muted-foreground font-normal">
                    ({unitMeta.short})
                  </span>
                )}
              </label>
              <input
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                placeholder="0"
                value={stock}
                onChange={(e) =>
                  setStock(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full p-3 rounded-2xl border border-border bg-transparent text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10"
              />
              {needsSmallerUnitTip && (
                <p className="ml-1 text-[11px] text-muted-foreground">
                  Need fractions? Stock in a smaller unit like{" "}
                  <span className="font-semibold">
                    {unit === "kg" ? "grams" : unit === "l" ? "mL" : unit === "lb" ? "oz" : "a smaller unit"}
                  </span>
                  .
                </p>
              )}
            </div>
            <div className="space-y-2 sm:col-span-2 xl:col-span-1">
              <label className="text-sm font-semibold ml-1">
                Unit of Measure
              </label>
              <div className="flex gap-2">
                <select
                  value={unitSelect}
                  onChange={(e) => {
                    setUnitSelect(e.target.value);
                    if (e.target.value !== "other") setUnitCustom("");
                  }}
                  className="w-full p-3 rounded-2xl border border-border bg-background text-[15px] text-foreground outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10 dark:bg-[#141414] appearance-none"
                >
                  <optgroup label="Count">
                    {PRODUCT_UNITS.filter((u) => u.group === "count").map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Weight">
                    {PRODUCT_UNITS.filter((u) => u.group === "weight").map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Volume">
                    {PRODUCT_UNITS.filter((u) => u.group === "volume").map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Length">
                    {PRODUCT_UNITS.filter((u) => u.group === "length").map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Packaging">
                    {PRODUCT_UNITS.filter((u) => u.group === "pack").map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </optgroup>
                  <option value="other">Other (custom)…</option>
                </select>
              </div>
              {unitSelect === "other" && (
                <input
                  value={unitCustom}
                  onChange={(e) => setUnitCustom(e.target.value)}
                  placeholder="e.g. tray, sachet, basket"
                  maxLength={20}
                  className="w-full p-3 rounded-2xl border border-border bg-transparent text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10"
                />
              )}
              <p className="ml-1 text-[12px] text-muted-foreground">
                For cold stores, bakeries and market goods. Sell by weight, volume or pack.
              </p>
            </div>
            <div className="space-y-2">
              <label htmlFor="product-expiry-date" className="text-sm font-semibold ml-1">
                Expiry date <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="product-expiry-date"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-border bg-transparent text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10 dark:[color-scheme:dark]"
                />
                {expiryDate ? (
                  <button
                    type="button"
                    onClick={() => setExpiryDate("")}
                    aria-label="Clear expiry date"
                    className="shrink-0 rounded-2xl border border-border px-3 text-muted-foreground hover:text-foreground dark:border-white/10"
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>
              <p className="ml-1 text-[12px] text-muted-foreground">
                Leave blank if it doesn&apos;t expire. It shows on Expiring stock when the date gets close.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t pt-8 dark:border-white/5">
          <h2 className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Photo</h2>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="relative size-32 mx-auto sm:mx-0 rounded-2xl bg-muted border overflow-hidden flex items-center justify-center dark:border-white/10 shadow-inner">
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="" className="size-full object-cover" />
                  <button type="button" onClick={clearImage} className="absolute top-2 right-2 bg-black/50 text-white rounded-lg p-1 hover:bg-black transition-colors">
                    <X className="size-4" />
                  </button>
                </>
              ) : (
                <ImageIcon className="size-8 opacity-20" />
              )}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-start">
                <button
                  type="button"
                  onClick={() => setPhotoOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#006c49]/10 px-4 py-2 text-[14px] font-medium text-[#006c49] hover:bg-[#006c49]/20 dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]"
                >
                  <Camera className="size-4" />
                  Take photo
                </button>
                <label className="block w-full sm:w-auto px-4 py-2 rounded-xl border border-dashed border-border hover:border-[#006c49] hover:bg-muted/50 transition-all cursor-pointer text-[14px] font-medium text-muted-foreground">
                  <span className="flex items-center justify-center gap-2">
                    <ImageIcon className="size-4" />
                    Upload photo
                  </span>
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              </div>
              <p className="text-[12px] text-muted-foreground mt-3">
                Photograph the item or upload a photo. Max 4MB. It is saved with the product.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t pt-8 dark:border-white/5">
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold ml-1">Retail barcode</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value.replace(/\s+/g, ""))}
                  className="flex-1 w-full p-3 rounded-2xl border border-border bg-transparent font-mono text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10"
                  placeholder="EAN / UPC / Code 128"
                />
                <button type="button" onClick={() => setIsScanningMode(true)} className="flex items-center justify-center gap-1.5 px-6 bg-[#006c49]/10 text-[#006c49] font-medium border border-[#006c49]/20 rounded-2xl hover:bg-[#006c49]/20 transition-colors dark:text-[#6ffbbe] dark:bg-[#6ffbbe]/10 dark:border-[#6ffbbe]/20 h-[50px]" title="Scan Barcode">
                  {isLookingUp ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
                  <span>{isLookingUp ? "Fetching..." : "Scan"}</span>
                </button>
              </div>
              <p className="ml-1 text-[12px] text-muted-foreground">
                The barcode printed on the item. It is kept apart from your own product code.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold ml-1">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 rounded-2xl border border-border bg-transparent h-32 text-[15px] outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10" placeholder="Describe your product..." />
          </div>
        </section>

        <section className="space-y-4 border-t pt-8 dark:border-white/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold ml-1">Variations</h2>
              <p className="text-[12px] text-muted-foreground ml-1">Add sizes, colors, or extras for this product.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestedTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => addVariation(t)}
                  className="px-3 py-1.5 rounded-xl border border-border text-[12px] font-medium hover:bg-muted transition-colors dark:border-white/10"
                >
                  + {t}
                </button>
              ))}
              <button
                type="button"
                onClick={() => addVariation("Other")}
                className="px-3 py-1.5 rounded-xl border border-dashed border-border text-[12px] font-medium hover:border-[#006c49] hover:text-[#006c49] transition-colors dark:border-white/10"
              >
                + Custom
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {variations.map((v) => (
              <div key={v.id} className="group flex flex-col sm:flex-row gap-4 p-4 sm:p-5 rounded-2xl border border-border bg-surface-elevated/20 dark:border-white/5 dark:bg-white/[0.02]">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase ml-1">Type</label>
                    <input 
                      value={v.type} 
                      onChange={(e) => updateVariation(v.id, { type: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-border bg-transparent text-[13px] outline-none focus:border-[#006c49]/40 transition-all dark:border-white/10"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase ml-1">Name / Value</label>
                    <input 
                      placeholder="e.g. Red, XL"
                      value={v.name} 
                      onChange={(e) => updateVariation(v.id, { name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-border bg-transparent text-[13px] outline-none focus:border-[#006c49]/40 transition-all dark:border-white/10"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase ml-1">SKU</label>
                    <div className="flex gap-1.5 h-[38px]">
                      <input 
                        placeholder="Variant SKU"
                        value={v.sku} 
                        onChange={(e) => updateVariation(v.id, { sku: e.target.value.toUpperCase() })}
                        className="flex-1 w-full px-3 rounded-xl border border-border bg-transparent font-mono text-[12px] outline-none focus:border-[#006c49]/40 transition-all dark:border-white/10"
                      />
                      <button 
                        type="button" 
                        onClick={() => updateVariation(v.id, { sku: generateProductSku() })}
                        className="w-10 flex items-center justify-center border border-border rounded-xl hover:bg-muted transition-colors dark:border-white/10 shrink-0"
                      >
                        <RefreshCw className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase ml-1">Barcode</label>
                    <input 
                      placeholder="UPC / EAN"
                      value={v.barcode} 
                      onChange={(e) => updateVariation(v.id, { barcode: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-border bg-transparent text-[13px] outline-none focus:border-[#006c49]/40 transition-all dark:border-white/10"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase ml-1">Price Override</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">₵</span>
                      <AmountInput 
                        value={v.priceGhs ?? ""}
                        onChange={(next) => updateVariation(v.id, { priceGhs: next })}
                        className="w-full pl-6 pr-3 py-2 rounded-xl border border-border bg-transparent text-[13px] outline-none focus:border-[#006c49]/40 transition-all dark:border-white/10"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase ml-1">Stock</label>
                    <input 
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      placeholder="0"
                      value={v.stock === 0 || v.stock === "" ? "" : v.stock}
                      onChange={(e) =>
                        updateVariation(v.id, {
                          stock:
                            e.target.value === ""
                              ? ""
                              : Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-border bg-transparent text-[13px] outline-none focus:border-[#006c49]/40 transition-all dark:border-white/10"
                    />
                  </div>
                </div>
                <div className="flex sm:flex-col items-center justify-end sm:justify-start border-t sm:border-t-0 sm:border-l pt-3 sm:pt-0 sm:pl-4 mt-2 sm:mt-0 dark:border-white/5">
                  <button 
                    type="button"
                    onClick={() => removeVariation(v.id)}
                    className="flex w-full sm:w-auto items-center justify-center gap-2 px-4 py-2 sm:p-2 sm:size-10 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive hover:text-white transition-colors"
                  >
                    <Trash2 className="size-4" />
                    <span className="text-sm font-semibold sm:hidden">Remove Variant</span>
                  </button>
                </div>
              </div>
            ))}

            {variations.length === 0 && (
              <div className="py-8 border border-dashed rounded-3xl flex flex-col items-center justify-center text-center opacity-50 dark:border-white/10">
                <Plus className="size-6 mb-2" />
                <p className="text-sm font-medium">No variations added</p>
                <p className="text-[12px]">Use the suggestions above to add variants like Sizes or Colors.</p>
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4 border-t pt-8 dark:border-white/5">
          <div className="grid sm:grid-cols-2 gap-6">
            <SearchableCombobox
              id="product-category"
              label="Category"
              placeholder="Search categories…"
              value={categoryId || null}
              onValueChange={(val) => setCategoryId(val ?? "")}
              options={categoryOptions}
              onSearch={setCategorySearch}
              onCreate={handleCreateCategory}
              allowClear
              clearLabel="Uncategorized"
            />
            <div className="space-y-2">
              <label className="text-sm font-semibold ml-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full p-3 rounded-2xl border border-border bg-background text-[15px] text-foreground outline-none focus:ring-4 focus:ring-[#003527]/5 focus:border-[#006c49]/40 transition-all dark:border-white/10 dark:bg-[#141414] appearance-none">
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
        </section>

        <div className="pt-8 border-t dark:border-white/5 flex flex-col sm:flex-row justify-end gap-3">
          <Link href="/dashboard/products" className="order-2 sm:order-1 px-6 py-3 border border-border rounded-2xl font-semibold text-center hover:bg-muted transition-colors dark:border-white/10">
            Cancel
          </Link>
          <button type="submit" disabled={isSaving || isUploading} className="order-1 sm:order-2 bg-[#003527] bg-gradient-to-br from-[#003527] to-[#064e3b] text-white px-8 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#003527]/10 disabled:opacity-50 active:scale-[0.98] transition-all">
            {(isSaving || isUploading) && <Loader2 className="size-4 animate-spin" />}
            {mode === "new" ? "Save Product" : "Save Changes"}
          </button>
        </div>
      </form>

      <ProductItemPhotoCapture
        open={photoOpen}
        onClose={() => setPhotoOpen(false)}
        onCapture={attachItemPhoto}
      />

      {isScanningMode && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-white/20 bg-black shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h3 className="font-semibold text-white">Scan Barcode</h3>
              <button
                onClick={() => setIsScanningMode(false)}
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="relative h-[60vh] sm:h-[500px]">
               <BarcodeCameraOrPhone
                  active={isScanningMode}
                  onScan={handleBarcodeScan}
                  className="h-full w-full"
                />
            </div>
          </div>
        </div>
      )}
    </ProductsPageShell>
  );
}
