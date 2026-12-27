"use client";

import { useState, useRef } from "react";
import { UploadCloud, Save, X, Loader2, Star, Plus, Trash2, Image as ImageIcon, Crop, Sparkles, CheckCircle2, Replace } from "lucide-react";
import { db } from "../../lib/firebase/client";
import { doc, setDoc } from "firebase/firestore";
import { invalidateProductCache, deleteProduct } from "@/lib/supabase/products";
import { getAdminAuthHeaders } from "@/lib/auth/adminAuth";
import ImageCropperModal from "./ImageCropperModal";

async function compressImageToCompactWebP(
  source: File | string,
  maxBinaryBytes = 155000
): Promise<string> {
  const rawDataUrl =
    typeof source === "string"
      ? source
      : await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Could not read image file"));
          reader.readAsDataURL(source);
        });

  if (typeof window === "undefined" || !rawDataUrl) return rawDataUrl;

  return new Promise<string>((resolve) => {
    const img = new Image();
    if (rawDataUrl.startsWith("http://") || rawDataUrl.startsWith("https://")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 800;
        const natH = img.naturalHeight || 800;
        const attempts: Array<{ maxDim: number; qualities: number[] }> = [
          { maxDim: 1000, qualities: [0.84, 0.75, 0.66] },
          { maxDim: 780, qualities: [0.72, 0.62] },
        ];
        const maxDataLen = Math.floor((maxBinaryBytes * 4) / 3) + 64;
        let lastEncoded = rawDataUrl;

        for (const attempt of attempts) {
          const scale = Math.min(1, attempt.maxDim / Math.max(natW, natH));
          const w = Math.max(80, Math.round(natW * scale));
          const h = Math.max(80, Math.round(natH * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d", { alpha: true });
          if (!ctx) break;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, w, h);

          for (const q of attempt.qualities) {
            let encoded = canvas.toDataURL("image/webp", q);
            if (!encoded || !encoded.startsWith("data:image/webp")) {
              encoded = canvas.toDataURL("image/jpeg", q);
            }
            if (encoded && encoded.startsWith("data:image/")) {
              lastEncoded = encoded;
              if (encoded.length <= maxDataLen) {
                resolve(encoded);
                return;
              }
            }
          }
        }
        resolve(lastEncoded);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

interface ProductImageItem {
  id: string;
  url: string;
  file?: File;
  isMain?: boolean;
  isResized?: boolean;
}

interface ProductFormProps {
  onClose: () => void;
  onAdd?: () => void;
  initialData?: any;
}

export default function ProductForm({ onClose, onAdd, initialData }: ProductFormProps) {
  const [name, setName] = useState(initialData?.name || "");
  const [price, setPrice] = useState(initialData?.price || "");
  const [comparePrice, setComparePrice] = useState(initialData?.compare_at_price || "");
  const [stock, setStock] = useState(
    initialData ? String(initialData.stock ?? (initialData.in_stock ? 25 : 0)) : "25"
  );
  const [gender, setGender] = useState(
    initialData?.gender?.toLowerCase() === "bundle" || initialData?.is_bundle
      ? "BUNDLE"
      : initialData?.gender?.toUpperCase() || "UNISEX"
  );
  const [bundleItems, setBundleItems] = useState(
    Array.isArray(initialData?.bundle_items) ? initialData.bundle_items.join(", ") : ""
  );
  const [family, setFamily] = useState(initialData?.fragrance_family || "Woody Oriental");
  const [description, setDescription] = useState(initialData?.description || "");
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [croppingImage, setCroppingImage] = useState<ProductImageItem | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  
  // Multi-image management state
  const [imageList, setImageList] = useState<ProductImageItem[]>(() => {
    const list: ProductImageItem[] = [];
    if (initialData?.image_url) {
      list.push({
        id: `img-main-${Date.now()}`,
        url: initialData.image_url,
        isMain: true
      });
    }
    if (Array.isArray(initialData?.additional_images)) {
      initialData.additional_images.forEach((url: string, idx: number) => {
        if (url && url !== initialData.image_url) {
          list.push({
            id: `img-add-${idx}-${Date.now()}`,
            url,
            isMain: list.length === 0
          });
        }
      });
    }
    return list;
  });

  const [isSaving, setIsSaving] = useState(false);
  const [confirmFormDelete, setConfirmFormDelete] = useState(false);
  const [isDeletingFormProduct, setIsDeletingFormProduct] = useState(false);
  // Maps ephemeral /uploads/... URLs to permanent compact data:image/webp;base64,... strings for durable Firestore persistence
  const inlineDataMapRef = useRef<Map<string, string>>(new Map());

  const handleDeleteFromForm = async () => {
    if (!initialData?.id) return;
    setIsDeletingFormProduct(true);
    try {
      await deleteProduct(initialData.id, initialData.slug, initialData.name);
      onAdd?.();
      onClose();
    } catch (e) {
      console.error("Form delete error:", e);
    } finally {
      setIsDeletingFormProduct(false);
    }
  };

  // Automatically trigger cropper modal upon selecting new file(s)
  const handleMultipleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const shouldFirstBeMain = imageList.length === 0 || !imageList.some(img => img.isMain);
      const newItems: ProductImageItem[] = files.map((file, idx) => ({
        id: `file-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`,
        url: URL.createObjectURL(file),
        file,
        isMain: shouldFirstBeMain && idx === 0
      }));

      setImageList(prev => {
        const hasExistingMain = prev.some(img => img.isMain);
        const normalizedNew = newItems.map((item, idx) => ({
          ...item,
          isMain: !hasExistingMain && idx === 0
        }));
        return [...prev, ...normalizedNew];
      });
      
      // Auto-open cropper modal immediately for the uploaded image so user can shorten borders
      if (newItems.length > 0) {
        setCroppingImage(newItems[0]);
      }

      e.target.value = "";
    }
  };

  const handleAddUrl = () => {
    if (!customImageUrl.trim()) return;
    const newItem: ProductImageItem = {
      id: `url-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      url: customImageUrl.trim(),
      isMain: imageList.length === 0 || !imageList.some(img => img.isMain)
    };
    setImageList(prev => [...prev, newItem]);
    
    // Auto-open cropper modal for the added URL image
    setCroppingImage(newItem);

    setCustomImageUrl("");
    setShowUrlInput(false);
  };

  const setAsMain = (id: string) => {
    setImageList(prev => prev.map(img => ({
      ...img,
      isMain: img.id === id
    })));
  };

  const removeImage = (id: string) => {
    setImageList(prev => {
      const filtered = prev.filter(img => img.id !== id);
      if (filtered.length > 0 && !filtered.some(img => img.isMain)) {
        return filtered.map((img, idx) => idx === 0 ? { ...img, isMain: true } : img);
      }
      return filtered;
    });
  };

  const resolveDbPersistUrl = async (url: string): Promise<string> => {
    const clean = (url || "").trim();
    if (!clean || clean.startsWith("blob:")) return "";
    if (clean.startsWith("data:image/")) return clean;
    const mapped = inlineDataMapRef.current.get(clean);
    if (mapped) return mapped;
    if (clean.startsWith("/uploads/")) {
      const converted = await compressImageToCompactWebP(clean, 155000);
      if (converted && converted.startsWith("data:image/")) {
        inlineDataMapRef.current.set(clean, converted);
        return converted;
      }
    }
    return clean;
  };

  // Direct persistence of resized image to Firestore and Server
  const handleSaveCroppedDirectlyToDb = async (
    finalUrl: string,
    saveMode: "replace" | "add_new",
    inlineDataUrl?: string
  ) => {
    if (inlineDataUrl && inlineDataUrl.startsWith("data:image/") && finalUrl && !finalUrl.startsWith("data:")) {
      inlineDataMapRef.current.set(finalUrl, inlineDataUrl);
    }

    let nextList: ProductImageItem[];
    if (saveMode === "replace") {
      nextList = imageList.map(item => {
        if (item.id === croppingImage?.id) {
          return {
            ...item,
            url: finalUrl,
            file: undefined,
            isResized: true
          };
        }
        return item;
      });
    } else {
      nextList = [
        ...imageList,
        {
          id: `img-resized-${Date.now()}`,
          url: finalUrl,
          isMain: imageList.length === 0,
          isResized: true
        }
      ];
    }

    setImageList(nextList);

    // If this product already exists in the catalogue, sync directly to Firestore & Server
    if (initialData?.id) {
      const validPersisted = nextList.filter(
        (img) => Boolean(img.url) && !img.url.startsWith("blob:")
      );
      const resolvedEntries = await Promise.all(
        validPersisted.map(async (img) => ({
          isMain: Boolean(img.isMain),
          dbUrl: await resolveDbPersistUrl(img.url),
        }))
      );
      const nonEmpty = resolvedEntries.filter((e) => Boolean(e.dbUrl));
      const mainEntry = nonEmpty.find((e) => e.isMain) || nonEmpty[0];
      const mainImg = mainEntry?.dbUrl || (inlineDataUrl || finalUrl);
      const extraImgs = Array.from(
        new Set(nonEmpty.map((e) => e.dbUrl).filter((u) => u && u !== mainImg))
      );

      const parsedStock =
        stock !== "" && !Number.isNaN(Number(stock))
          ? Math.max(0, Number(stock))
          : (initialData?.stock ?? 25);
      const isBundle = gender.toUpperCase() === "BUNDLE";
      const parsedBundleItems = isBundle && bundleItems.trim()
        ? bundleItems.split(",").map((s: string) => s.trim()).filter(Boolean)
        : (initialData?.bundle_items || []);

      const updatedPayload = {
        id: initialData.id,
        name: name || initialData.name,
        slug: initialData.slug || (name || initialData.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
        price: Number(price) || initialData.price || 3800,
        compare_at_price: Number(comparePrice) || initialData.compare_at_price || null,
        stock: parsedStock,
        in_stock: parsedStock > 0,
        fragrance_family: family || initialData.fragrance_family || "Woody Oriental",
        gender: isBundle ? "bundle" : (gender || "UNISEX").toLowerCase(),
        is_bundle: isBundle,
        bundle_items: parsedBundleItems,
        description: description || initialData.description || "",
        image_url: mainImg,
        additional_images: extraImgs,
        updated_at: new Date().toISOString()
      };

      // 1. Fast server endpoint save (also invalidates server cache)
      let savedOnServer = false;
      try {
        const serverRes = await fetch("/api/products/save", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAdminAuthHeaders()
          },
          body: JSON.stringify({
            id: initialData.id,
            productData: updatedPayload
          })
        });
        savedOnServer = serverRes.ok;
      } catch (err) {
        console.warn("Server save error:", err);
      }

      // 2. Client Firestore fallback only if server endpoint didn't persist
      if (!savedOnServer) {
        await setDoc(doc(db, "products", initialData.id), updatedPayload, { merge: true });
        await fetch("/api/products?fresh=1", { cache: "no-store" }).catch(() => {});
      }

      invalidateProductCache();
      if (onAdd) onAdd();

      setFeedbackNotice(
        saveMode === "replace"
          ? "✓ Resized image saved to database instead of the current image!"
          : "✓ Resized image added as new photo in database!"
      );
      setTimeout(() => setFeedbackNotice(null), 5000);
    }
  };

  // Compress image to compact WebP, upload preview copy to /public/uploads, and cache inline dataUrl for permanent Firestore storage
  const uploadImageToServer = async (fileOrDataUrl: File | string, filename?: string): Promise<string> => {
    const compactDataUrl = await compressImageToCompactWebP(fileOrDataUrl, 155000);

    const res = await fetch("/api/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAdminAuthHeaders()
      },
      body: JSON.stringify({
        image: compactDataUrl,
        filename: filename || `flacon-${Date.now()}`
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `Image upload failed (${res.status}). Please re-login and try again.`);
    }

    const data = await res.json();
    if (!data.url) {
      throw new Error("Server upload did not return a valid image URL.");
    }
    const backupDataUrl =
      data.dataUrl && String(data.dataUrl).startsWith("data:image/")
        ? String(data.dataUrl)
        : compactDataUrl;
    if (backupDataUrl.startsWith("data:image/")) {
      inlineDataMapRef.current.set(data.url, backupDataUrl);
    }
    return data.url;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;
    
    setErrorNotice(null);
    setIsSaving(true);

    const timeoutId = setTimeout(() => {
      setIsSaving(false);
      setErrorNotice("Saving took longer than expected. Please check your connection and try again.");
    }, 25000);

    try {
      // 1. Resolve all images into permanent database values (data:image/webp;base64,... for uploads) while preserving isMain
      const resolvedItems = await Promise.all(
        imageList.map(async (item) => {
          let resolvedUrl = "";
          if (item.file) {
            resolvedUrl = await uploadImageToServer(item.file, item.file.name);
          } else if (item.url && item.url.startsWith("data:")) {
            resolvedUrl = await uploadImageToServer(
              item.url,
              `${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-cropped`
            );
          } else if (item.url && !item.url.startsWith("blob:")) {
            resolvedUrl = item.url.trim();
          }
          const dbUrl = resolvedUrl ? await resolveDbPersistUrl(resolvedUrl) : "";
          return {
            url: dbUrl || resolvedUrl,
            isMain: Boolean(item.isMain)
          };
        })
      );

      const validItems = resolvedItems.filter(
        (item) => Boolean(item.url) && !item.url.startsWith("blob:")
      );

      const chosenMain = validItems.find((item) => item.isMain) || validItems[0];
      const mainImageUrl = chosenMain?.url || "";
      const additionalImages = Array.from(
        new Set(
          validItems
            .map((item) => item.url)
            .filter((u) => Boolean(u) && u !== mainImageUrl)
        )
      );

      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      const productId = initialData?.id || `prod-${Date.now()}`;

      const isBundle = gender.toUpperCase() === "BUNDLE";
      const parsedBundleItems = isBundle && bundleItems.trim()
        ? bundleItems.split(",").map((s: string) => s.trim()).filter(Boolean)
        : (initialData?.bundle_items || []);

      const parsedStock =
        stock !== "" && !Number.isNaN(Number(stock))
          ? Math.max(0, Number(stock))
          : 0;

      const productData = {
        id: productId,
        name,
        slug,
        price: Number(price) || 3800,
        compare_at_price: Number(comparePrice) || null,
        stock: parsedStock,
        in_stock: parsedStock > 0,
        fragrance_family: family,
        gender: isBundle ? "bundle" : gender.toLowerCase(),
        is_bundle: isBundle,
        bundle_items: parsedBundleItems,
        description: description || `${name} luxury artisanal eau de parfum.`,
        image_url: mainImageUrl,
        additional_images: additionalImages,
        updated_at: new Date().toISOString()
      };

      // 2. High-speed save via server endpoint
      let saved = false;
      let serverErrMsg = "";
      try {
        const serverRes = await fetch("/api/products/save", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAdminAuthHeaders()
          },
          body: JSON.stringify({
            id: productId,
            productData
          })
        });
        if (serverRes.ok) {
          saved = true;
        } else {
          const errJson = await serverRes.json().catch(() => ({}));
          serverErrMsg = errJson.error || `Server save returned ${serverRes.status}`;
        }
      } catch (serverErr: any) {
        serverErrMsg = serverErr?.message || "Server save request failed";
        console.warn("Direct server save error, attempting client SDK fallback:", serverErr);
      }

      // 3. Client SDK fallback if server endpoint failed
      if (!saved) {
        try {
          await setDoc(doc(db, "products", productId), productData, { merge: true });
          // Refresh server cache immediately so /api/products serves updated state
          await fetch("/api/products?fresh=1", { cache: "no-store" }).catch(() => {});
        } catch (sdkErr: any) {
          throw new Error(serverErrMsg || sdkErr?.message || "Database save failed.");
        }
      }

      invalidateProductCache();
      clearTimeout(timeoutId);

      if (onAdd) onAdd();
      onClose();
    } catch (error: any) {
      clearTimeout(timeoutId);
      console.error("Error saving product:", error);
      setErrorNotice(`Failed to save product: ${error?.message || "Unknown error"}`);
    } finally {
      clearTimeout(timeoutId);
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto gold-scrollbar">
      <div className="bg-[#101010] border border-[#BFA373]/30 w-full max-w-2xl max-h-[92vh] overflow-y-auto gold-scrollbar shadow-2xl rounded-lg">
        
        {/* Header */}
        <div className="sticky top-0 bg-[#141414] border-b border-white/10 p-5 flex justify-between items-center z-20">
          <div>
            <h2 className="font-serif text-xl text-white tracking-widest uppercase">
              {initialData ? `Edit Fragrance: ${initialData.name || "Flacon"}` : "Add New Fragrance Flacon"}
            </h2>
            <p className="text-[10px] text-[#BFA373] tracking-widest font-mono uppercase mt-0.5">
              Multi-Image Gallery • Crop & Border Shortening • Instant Database Sync
            </p>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="text-gray-400 hover:text-white cursor-pointer p-1 rounded hover:bg-white/5"
          >
            <X size={20} />
          </button>
        </div>

        {/* Global Notice Banner */}
        {feedbackNotice && (
          <div className="mx-6 mt-4 p-3 bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs rounded font-mono flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400" />
            {feedbackNotice}
          </div>
        )}
        {errorNotice && (
          <div className="mx-6 mt-4 p-3 bg-red-950/70 border border-red-500/40 text-red-200 text-xs rounded font-mono">
            {errorNotice}
          </div>
        )}
        
        <form onSubmit={handleSave} className="p-6 space-y-6">
          
          {/* Multi-Image Upload Area (2 to 3+ images) */}
          <div className="bg-white/[0.02] border border-white/10 rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <label className="block text-xs uppercase tracking-widest text-[#BFA373] font-mono font-semibold">
                  Perfume Gallery ({imageList.length} {imageList.length === 1 ? "Image" : "Images"})
                </label>
                <p className="text-[11px] text-gray-400">
                  Upload 2 to 3 images of each perfume. Click <strong className="text-white">"Crop & Resize Border"</strong> to shorten whitespace.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[10px] uppercase font-mono tracking-wider px-3 py-1.5 bg-[#BFA373]/20 hover:bg-[#BFA373] text-[#BFA373] hover:text-black border border-[#BFA373]/40 rounded transition-colors cursor-pointer flex items-center gap-1 font-semibold">
                  <UploadCloud size={13} /> Upload & Crop
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleMultipleFilesChange}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="text-[10px] uppercase font-mono tracking-wider px-2.5 py-1.5 border border-white/20 text-gray-300 hover:text-white hover:border-[#BFA373] rounded transition-colors"
                >
                  {showUrlInput ? "Hide URL" : "+ Image URL"}
                </button>
              </div>
            </div>

            {/* Optional URL input */}
            {showUrlInput && (
              <div className="flex gap-2 mb-4 p-3 bg-white/5 rounded border border-white/10">
                <input
                  type="text"
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="e.g. /assets/aistudio/... or https://..."
                  className="flex-1 bg-black/60 border border-white/15 px-3 py-1.5 text-xs text-white outline-none focus:border-[#BFA373]"
                />
                <button
                  type="button"
                  onClick={handleAddUrl}
                  className="px-3 py-1.5 bg-[#BFA373] text-black text-xs font-semibold uppercase tracking-wider rounded cursor-pointer"
                >
                  Add & Crop
                </button>
              </div>
            )}

            {/* Image Preview Grid */}
            {imageList.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 mb-4">
                {imageList.map((img, idx) => (
                  <div 
                    key={img.id}
                    className={`flex flex-col rounded-lg overflow-hidden border bg-black/60 transition-all ${
                      img.isMain ? 'border-[#BFA373] ring-1 ring-[#BFA373]/80' : 'border-white/15 hover:border-white/40'
                    }`}
                  >
                    {/* Thumbnail Image Container */}
                    <div 
                      className="relative aspect-[4/5] bg-black/80 flex items-center justify-center p-2 cursor-pointer group"
                      onClick={() => setCroppingImage(img)}
                      title="Click to crop and shorten border"
                    >
                      <img 
                        src={img.url} 
                        alt={`Fragrance preview ${idx + 1}`} 
                        className="w-full h-full object-contain transition-transform group-hover:scale-105" 
                      />
                      
                      {/* Top Badges */}
                      <div className="absolute top-2 left-2 z-10 flex flex-col gap-1 items-start">
                        {img.isMain ? (
                          <span className="bg-[#BFA373] text-black text-[9px] font-bold px-2 py-0.5 rounded tracking-wider uppercase flex items-center gap-1 shadow">
                            <Star size={10} fill="currentColor" /> Cover Flacon
                          </span>
                        ) : (
                          <span className="bg-black/80 backdrop-blur-sm border border-white/10 text-gray-300 text-[9px] px-1.5 py-0.5 rounded font-mono">
                            Photo #{idx + 1}
                          </span>
                        )}

                        {img.isResized && (
                          <span className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase">
                            ✓ Resized Flacon
                          </span>
                        )}
                      </div>

                      {/* Click-to-crop hint overlay */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-center p-3 pointer-events-none">
                        <Crop size={24} className="text-[#BFA373]" />
                        <span className="text-white text-xs font-semibold uppercase tracking-wider">
                          Click to Crop
                        </span>
                        <span className="text-[10px] text-gray-300 font-mono">
                          Shorten whitespace borders
                        </span>
                      </div>
                    </div>

                    {/* Always-Visible Action Controls Under Image */}
                    <div className="p-2.5 bg-[#171717] border-t border-white/10 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setCroppingImage(img)}
                        className="w-full py-1.5 bg-[#BFA373] hover:bg-white text-black font-semibold rounded text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md active:scale-98"
                        title="Crop photo and shorten borders"
                      >
                        <Crop size={13} /> Crop & Resize Border
                      </button>

                      <div className="flex items-center justify-between gap-1.5">
                        {!img.isMain ? (
                          <button
                            type="button"
                            onClick={() => setAsMain(img.id)}
                            className="flex-1 py-1 text-[9px] uppercase tracking-wider bg-white/10 hover:bg-white/20 text-gray-200 hover:text-white font-mono rounded transition-colors cursor-pointer text-center"
                          >
                            Set Cover
                          </button>
                        ) : (
                          <span className="flex-1 py-1 text-[9px] uppercase tracking-wider text-center text-[#BFA373] font-mono font-semibold">
                            ★ Primary Cover
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(img.id)}
                          className="px-2.5 py-1 bg-red-950/70 hover:bg-red-900 border border-red-500/30 text-red-300 hover:text-white rounded cursor-pointer transition-colors text-[10px] font-mono flex items-center gap-1"
                          title="Remove image from gallery"
                        >
                          <Trash2 size={11} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Quick Add Slot in Grid */}
                <label className="aspect-[4/5] rounded-lg border-2 border-dashed border-white/20 hover:border-[#BFA373] flex flex-col items-center justify-center cursor-pointer transition-colors bg-white/[0.02] text-gray-400 hover:text-white group p-4 text-center">
                  <div className="w-10 h-10 rounded-full bg-white/5 group-hover:bg-[#BFA373]/20 flex items-center justify-center mb-2 transition-colors">
                    <Plus size={22} className="text-[#BFA373]" />
                  </div>
                  <span className="text-[11px] uppercase font-mono tracking-wider font-semibold text-gray-200">
                    Add New Image
                  </span>
                  <span className="text-[9px] text-gray-400 mt-1">
                    Auto-opens crop & border resizer
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleMultipleFilesChange}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              /* Empty upload box */
              <div className="border-2 border-dashed border-white/15 rounded-lg p-8 flex flex-col items-center justify-center relative hover:border-[#BFA373]/60 transition-colors bg-white/[0.01]">
                <UploadCloud size={44} className="text-[#BFA373]/60 mb-3" />
                <p className="text-sm text-gray-200 font-medium mb-1">
                  Click or drag images to upload (2 to 3 images)
                </p>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-mono mb-4 text-center">
                  PNG, JPG, WEBP • Crop & border shortening tool opens automatically
                </p>
                <span className="px-5 py-2.5 bg-[#BFA373] text-black font-semibold text-xs uppercase tracking-widest rounded transition-colors font-mono pointer-events-none shadow-lg shadow-[#BFA373]/20 flex items-center gap-2">
                  <Plus size={14} /> Select & Crop Images
                </span>
                <input 
                  type="file" 
                  multiple
                  accept="image/*"
                  onChange={handleMultipleFilesChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Core Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-gray-400 mb-2 font-mono">
                Fragrance Name
              </label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Alpha Rush" 
                className="w-full bg-white/5 border border-white/10 p-3 text-white focus:border-[#BFA373] outline-none text-sm transition-colors rounded" 
                required 
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-gray-400 mb-2 font-mono flex items-center justify-between">
                  <span>{gender === "BUNDLE" ? "Bundle Price (PKR)" : "Price (PKR)"}</span>
                  {gender === "BUNDLE" && <span className="text-[9px] text-[#BFA373]">Custom</span>}
                </label>
                <input 
                  type="number" 
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={gender === "BUNDLE" ? "5999" : "3800"} 
                  className="w-full bg-white/5 border border-white/10 p-3 text-white focus:border-[#BFA373] outline-none text-sm font-mono transition-colors rounded" 
                  required 
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-gray-400 mb-2 font-mono">
                  {gender === "BUNDLE" ? "Compare/Original (PKR)" : "Original (PKR)"}
                </label>
                <input 
                  type="number" 
                  value={comparePrice}
                  onChange={(e) => setComparePrice(e.target.value)}
                  placeholder={gender === "BUNDLE" ? "9500" : "4600"} 
                  className="w-full bg-white/5 border border-white/10 p-3 text-white focus:border-[#BFA373] outline-none text-sm font-mono transition-colors rounded" 
                />
              </div>
            </div>
          </div>

          {/* Special Bundle Configuration Panel */}
          {gender === "BUNDLE" && (
            <div className="p-4 rounded-xl bg-[#BFA373]/10 border border-[#BFA373]/40 space-y-3 shadow-inner">
              <div className="flex items-start gap-3">
                <span className="text-2xl mt-0.5">🎁</span>
                <div className="flex-1">
                  <h4 className="text-xs uppercase tracking-widest font-mono font-bold text-[#BFA373] flex items-center gap-2">
                    <span>Bundle & Gift Set Pricing Engine</span>
                    <span className="px-2 py-0.5 rounded bg-[#BFA373] text-black text-[9px] font-bold">Active</span>
                  </h4>
                  <p className="text-[11px] text-gray-300 font-mono mt-0.5 leading-relaxed">
                    You have 100% control over the price for this bundle. Customers ordering this bundle will pay your custom price of <strong className="text-brand-gold">{price ? `Rs. ${Number(price).toLocaleString()}` : 'Rs. 0'}</strong>.
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-300 mb-1.5 font-mono">
                  Included Fragrances in Bundle (comma-separated names or flacons)
                </label>
                <input
                  type="text"
                  value={bundleItems}
                  onChange={(e) => setBundleItems(e.target.value)}
                  placeholder="e.g. Ashborne 50ml, Velora 50ml, Luxury Presentation Box"
                  className="w-full bg-black/70 border border-[#BFA373]/40 p-3 text-white focus:border-[#BFA373] outline-none text-xs font-mono rounded placeholder:text-gray-600"
                />
              </div>
            </div>
          )}

          {/* Attributes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-gray-400 mb-2 font-mono">
                Category / Classification
              </label>
              <select 
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full bg-[#1A1A1A] border border-white/10 p-3 text-white focus:border-[#BFA373] outline-none text-sm rounded cursor-pointer"
              >
                <option value="MEN">MEN</option>
                <option value="WOMEN">WOMEN</option>
                <option value="UNISEX">UNISEX</option>
                <option value="BUNDLE">🎁 BUNDLE / GIFT SET</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-gray-400 mb-2 font-mono">
                Fragrance Family
              </label>
              <input 
                type="text" 
                value={family}
                onChange={(e) => setFamily(e.target.value)}
                placeholder="e.g., Fresh Citrus, Woody Spicy" 
                className="w-full bg-white/5 border border-white/10 p-3 text-white focus:border-[#BFA373] outline-none text-sm transition-colors rounded" 
                required 
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-gray-400 mb-2 font-mono">
                Available Stock
              </label>
              <input 
                type="number" 
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="25" 
                className="w-full bg-white/5 border border-white/10 p-3 text-white focus:border-[#BFA373] outline-none text-sm font-mono transition-colors rounded" 
                required 
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-gray-400 mb-2 font-mono">
              Olfactory Description & Notes
            </label>
            <textarea 
              rows={3} 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter fragrance description, top notes, heart notes, longevity..." 
              className="w-full bg-white/5 border border-white/10 p-3 text-white focus:border-[#BFA373] outline-none text-sm transition-colors rounded leading-relaxed" 
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-t border-white/10 pt-5">
            <div className="flex items-center gap-3 flex-wrap">
              {initialData?.id && (
                confirmFormDelete ? (
                  <div className="inline-flex items-center gap-1.5 bg-red-950/90 border border-red-500/70 p-1 rounded-lg">
                    <button
                      type="button"
                      disabled={isDeletingFormProduct}
                      onClick={handleDeleteFromForm}
                      className="bg-red-600 hover:bg-red-500 text-white px-2.5 py-1.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 size={12} /> Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmFormDelete(false)}
                      className="text-gray-400 hover:text-white px-1.5 py-1 text-xs font-mono rounded hover:bg-white/10"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmFormDelete(true)}
                    className="px-3 py-2 border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-mono uppercase tracking-wider rounded transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={13} /> Delete Product
                  </button>
                )
              )}
              <span className="text-[11px] text-gray-400 font-mono">
                {imageList.length} {imageList.length === 1 ? "image ready" : "images ready"} for database
              </span>
            </div>
            <div className="flex gap-3 w-full sm:w-auto justify-end">
              <button 
                type="button" 
                onClick={onClose} 
                className="px-5 py-2.5 border border-white/10 text-white uppercase tracking-widest text-xs hover:bg-white/5 transition-colors cursor-pointer rounded"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isSaving}
                className="px-6 py-2.5 bg-[#BFA373] text-black uppercase tracking-widest text-xs font-semibold hover:bg-white transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded shadow-lg shadow-[#BFA373]/10"
              >
                {isSaving ? <Loader2 className="animate-spin" size={15} /> : <Save size={15} />} 
                {isSaving ? "Saving to Database..." : "Save to Database"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Interactive Image Cropper Modal */}
      {croppingImage && (
        <ImageCropperModal
          imageUrl={croppingImage.url}
          imageTitle={name || initialData?.name}
          productId={initialData?.id}
          onClose={() => setCroppingImage(null)}
          onApplyCrop={(finalUrl, saveMode, inlineDataUrl) => {
            if (inlineDataUrl && inlineDataUrl.startsWith("data:image/") && finalUrl && !finalUrl.startsWith("data:")) {
              inlineDataMapRef.current.set(finalUrl, inlineDataUrl);
            }
            if (!initialData?.id) {
              if (saveMode === "replace") {
                setImageList((prev) =>
                  prev.map((item) => {
                    if (item.id === croppingImage.id) {
                      return {
                        ...item,
                        url: finalUrl,
                        file: undefined,
                        isResized: true,
                      };
                    }
                    return item;
                  })
                );
              } else {
                setImageList((prev) => [
                  ...prev,
                  {
                    id: `img-resized-${Date.now()}`,
                    url: finalUrl,
                    isMain: prev.length === 0,
                    isResized: true,
                  }
                ]);
              }
            }
            setCroppingImage(null);
          }}
          onSaveDirectlyToDb={initialData?.id ? handleSaveCroppedDirectlyToDb : undefined}
        />
      )}
    </div>
  );
}
