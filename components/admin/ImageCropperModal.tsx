"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { 
  Crop, Check, X, RotateCw, Sparkles, Sliders, 
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Loader2, CheckCircle2, 
  Save, Replace
} from "lucide-react";
import { getAdminAuthHeaders } from "@/lib/auth/adminAuth";

interface ImageCropperModalProps {
  imageUrl: string;
  imageTitle?: string;
  productId?: string;
  onApplyCrop: (finalUrl: string, saveMode: "replace" | "add_new", inlineDataUrl?: string) => void;
  onSaveDirectlyToDb?: (finalUrl: string, saveMode: "replace" | "add_new", inlineDataUrl?: string) => Promise<void>;
  onClose: () => void;
}

type AspectRatioMode = "free" | "4:5" | "1:1";
type SaveMode = "replace" | "add_new";

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type DragMode = 
  | "none"
  | "move"
  | "nw" | "ne" | "sw" | "se"
  | "n" | "s" | "w" | "e";

export default function ImageCropperModal({ 
  imageUrl, 
  imageTitle,
  productId,
  onApplyCrop, 
  onSaveDirectlyToDb,
  onClose 
}: ImageCropperModalProps) {
  // Free resize mode by default so borders can be shortened independently
  const [aspectMode, setAspectMode] = useState<AspectRatioMode>("free");
  // Option for saving resized image instead of current image (Default: replace current)
  const [saveMode, setSaveMode] = useState<SaveMode>("replace");
  
  const [imageLoaded, setImageLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0, left: 0, top: 0 });
  
  // Crop selection in displayed pixel coordinates
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 0, height: 0 });
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270

  // Saving / Uploading state
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Dragging reference
  const dragRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    startCrop: CropRect;
  }>({
    mode: "none",
    startX: 0,
    startY: 0,
    startCrop: { x: 0, y: 0, width: 0, height: 0 }
  });

  // Calculate layout of image inside container
  const updateLayout = useCallback((naturalW: number, naturalH: number) => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const containerW = container.clientWidth - 40;
    const containerH = container.clientHeight - 40;

    if (containerW <= 0 || containerH <= 0) return;

    // Check rotation orientation
    const isSideways = rotation === 90 || rotation === 270;
    const effW = isSideways ? naturalH : naturalW;
    const effH = isSideways ? naturalW : naturalH;

    const scale = Math.min(containerW / effW, containerH / effH, 1);
    const dispW = Math.max(100, Math.round(effW * scale));
    const dispH = Math.max(100, Math.round(effH * scale));

    const left = Math.round((container.clientWidth - dispW) / 2);
    const top = Math.round((container.clientHeight - dispH) / 2);

    setDisplaySize({ width: dispW, height: dispH, left, top });

    // Initialize crop box to 90% centered
    let initW = dispW * 0.90;
    let initH = dispH * 0.90;

    if (aspectMode === "4:5") {
      const targetRatio = 4 / 5;
      if (initW / initH > targetRatio) {
        initW = initH * targetRatio;
      } else {
        initH = initW / targetRatio;
      }
    } else if (aspectMode === "1:1") {
      const minSide = Math.min(initW, initH);
      initW = minSide;
      initH = minSide;
    }

    const initX = Math.round((dispW - initW) / 2);
    const initY = Math.round((dispH - initH) / 2);

    setCrop({
      x: Math.max(0, initX),
      y: Math.max(0, initY),
      width: Math.max(40, Math.round(initW)),
      height: Math.max(40, Math.round(initH))
    });
  }, [aspectMode, rotation]);

  // Robust image loader with CORS fallback
  useEffect(() => {
    setImageLoaded(false);
    setLoadError(false);

    const img = new Image();
    const isRemote = imageUrl.startsWith("http://") || imageUrl.startsWith("https://");
    if (isRemote) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      imgRef.current = img;
      setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
      setImageLoaded(true);
      updateLayout(img.naturalWidth, img.naturalHeight);
    };

    img.onerror = () => {
      if (isRemote && img.crossOrigin) {
        // Fallback retry without crossOrigin
        const fallback = new Image();
        fallback.onload = () => {
          imgRef.current = fallback;
          setNaturalSize({ width: fallback.naturalWidth, height: fallback.naturalHeight });
          setImageLoaded(true);
          updateLayout(fallback.naturalWidth, fallback.naturalHeight);
        };
        fallback.onerror = () => setLoadError(true);
        fallback.src = imageUrl;
      } else {
        setLoadError(true);
      }
    };

    img.src = imageUrl;
  }, [imageUrl, updateLayout]);

  // Window resize handler
  useEffect(() => {
    const handleResize = () => {
      if (imgRef.current && imageLoaded) {
        updateLayout(imgRef.current.naturalWidth, imgRef.current.naturalHeight);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [imageLoaded, updateLayout]);

  // Start dragging handles or crop box
  const startDrag = (mode: DragMode, clientX: number, clientY: number) => {
    dragRef.current = {
      mode,
      startX: clientX,
      startY: clientY,
      startCrop: { ...crop }
    };
  };

  // Pointer drag movement
  const handlePointerMove = useCallback((clientX: number, clientY: number) => {
    const { mode, startX, startY, startCrop } = dragRef.current;
    if (mode === "none" || displaySize.width <= 0) return;

    const dx = clientX - startX;
    const dy = clientY - startY;
    const minSize = 35;

    let newCrop = { ...startCrop };

    if (mode === "move") {
      newCrop.x = Math.max(0, Math.min(displaySize.width - startCrop.width, startCrop.x + dx));
      newCrop.y = Math.max(0, Math.min(displaySize.height - startCrop.height, startCrop.y + dy));
    } else {
      let left = startCrop.x;
      let top = startCrop.y;
      let right = startCrop.x + startCrop.width;
      let bottom = startCrop.y + startCrop.height;

      // Allow shortening / expanding borders in each direction
      if (mode.includes("w")) {
        left = Math.min(startCrop.x + dx, right - minSize);
        left = Math.max(0, left);
      }
      if (mode.includes("e")) {
        right = Math.max(startCrop.x + startCrop.width + dx, left + minSize);
        right = Math.min(displaySize.width, right);
      }
      if (mode.includes("n")) {
        top = Math.min(startCrop.y + dy, bottom - minSize);
        top = Math.max(0, top);
      }
      if (mode.includes("s")) {
        bottom = Math.max(startCrop.y + startCrop.height + dy, top + minSize);
        bottom = Math.min(displaySize.height, bottom);
      }

      let w = right - left;
      let h = bottom - top;

      if (aspectMode === "4:5") {
        const targetRatio = 4 / 5;
        if (mode.includes("e") || mode.includes("w")) {
          h = w / targetRatio;
          if (top + h > displaySize.height) {
            h = displaySize.height - top;
            w = h * targetRatio;
          }
        } else {
          w = h * targetRatio;
          if (left + w > displaySize.width) {
            w = displaySize.width - left;
            h = w / targetRatio;
          }
        }
      } else if (aspectMode === "1:1") {
        const side = Math.min(w, h);
        w = side;
        h = side;
      }

      newCrop = {
        x: Math.round(left),
        y: Math.round(top),
        width: Math.round(w),
        height: Math.round(h)
      };
    }

    setCrop(newCrop);
  }, [displaySize, aspectMode]);

  // Global mouse / touch listener
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      handlePointerMove(e.clientX, e.clientY);
    };
    const onMouseUp = () => {
      dragRef.current.mode = "none";
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && dragRef.current.mode !== "none") {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onTouchEnd = () => {
      dragRef.current.mode = "none";
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [handlePointerMove]);

  // Helper functions to shorten borders with 1 click
  const shortenTop = (delta: number) => {
    setCrop(prev => {
      const nextY = Math.min(prev.y + delta, prev.y + prev.height - 35);
      const nextH = prev.height - (nextY - prev.y);
      return { ...prev, y: Math.max(0, nextY), height: Math.max(35, nextH) };
    });
  };

  const shortenBottom = (delta: number) => {
    setCrop(prev => {
      const nextH = Math.max(35, Math.min(displaySize.height - prev.y, prev.height - delta));
      return { ...prev, height: nextH };
    });
  };

  const shortenLeft = (delta: number) => {
    setCrop(prev => {
      const nextX = Math.min(prev.x + delta, prev.x + prev.width - 35);
      const nextW = prev.width - (nextX - prev.x);
      return { ...prev, x: Math.max(0, nextX), width: Math.max(35, nextW) };
    });
  };

  const shortenRight = (delta: number) => {
    setCrop(prev => {
      const nextW = Math.max(35, Math.min(displaySize.width - prev.x, prev.width - delta));
      return { ...prev, width: nextW };
    });
  };

  // Preset: Trim all 4 borders inward (great for bottle flacon whitespace)
  const trimAllBorders = (percent: number) => {
    if (displaySize.width <= 0) return;
    const insetX = Math.round(displaySize.width * (percent / 100));
    const insetY = Math.round(displaySize.height * (percent / 100));

    const newW = displaySize.width - insetX * 2;
    const newH = displaySize.height - insetY * 2;

    if (newW > 40 && newH > 40) {
      setCrop({
        x: insetX,
        y: insetY,
        width: newW,
        height: newH
      });
    }
  };

  // Reset crop to full frame
  const handleResetCrop = () => {
    if (displaySize.width <= 0) return;
    setCrop({
      x: 0,
      y: 0,
      width: displaySize.width,
      height: displaySize.height
    });
  };

  // Rotate image
  const handleRotate = () => {
    const nextRot = (rotation + 90) % 360;
    setRotation(nextRot);
  };

  // Generate crisp canvas slice
  const generateCroppedCanvasDataUrl = (): string | null => {
    const img = imgRef.current;
    if (!img || displaySize.width <= 0) return null;

    let sourceImg: CanvasImageSource = img;
    let sNaturalW = img.naturalWidth;
    let sNaturalH = img.naturalHeight;

    if (rotation !== 0) {
      const rotCanvas = document.createElement("canvas");
      const isSideways = rotation === 90 || rotation === 270;
      rotCanvas.width = isSideways ? img.naturalHeight : img.naturalWidth;
      rotCanvas.height = isSideways ? img.naturalWidth : img.naturalHeight;
      const rotCtx = rotCanvas.getContext("2d", { alpha: true });
      if (rotCtx) {
        rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
        rotCtx.rotate((rotation * Math.PI) / 180);
        rotCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        sourceImg = rotCanvas;
        sNaturalW = rotCanvas.width;
        sNaturalH = rotCanvas.height;
      }
    }

    const scaleFactorX = sNaturalW / displaySize.width;
    const scaleFactorY = sNaturalH / displaySize.height;

    const naturalCropX = Math.round(crop.x * scaleFactorX);
    const naturalCropY = Math.round(crop.y * scaleFactorY);
    const naturalCropW = Math.round(crop.width * scaleFactorX);
    const naturalCropH = Math.round(crop.height * scaleFactorY);

    const safeX = Math.max(0, Math.min(sNaturalW - 1, naturalCropX));
    const safeY = Math.max(0, Math.min(sNaturalH - 1, naturalCropY));
    const safeW = Math.min(sNaturalW - safeX, Math.max(10, naturalCropW));
    const safeH = Math.min(sNaturalH - safeY, Math.max(10, naturalCropH));

    // Cap maximum dimension to 1200px for ultra-HD Retina clarity while avoiding oversized payload
    let targetW = safeW;
    let targetH = safeH;
    const maxDim = 1200;
    if (targetW > maxDim || targetH > maxDim) {
      const scale = Math.min(maxDim / targetW, maxDim / targetH);
      targetW = Math.round(targetW * scale);
      targetH = Math.round(targetH * scale);
    }

    const outCanvas = document.createElement("canvas");
    outCanvas.width = targetW;
    outCanvas.height = targetH;

    const outCtx = outCanvas.getContext("2d", { alpha: true });
    if (!outCtx) return null;

    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = "high";

    outCtx.drawImage(
      sourceImg,
      safeX,
      safeY,
      safeW,
      safeH,
      0,
      0,
      targetW,
      targetH
    );

    // Export as compact high-efficiency WebP (<= ~150KB binary) so it always fits inside Firestore documents
    const tryEncode = (type: "image/webp" | "image/jpeg", qualities: number[]) => {
      let encoded = "";
      for (const q of qualities) {
        encoded = outCanvas.toDataURL(type, q);
        if (encoded && encoded.startsWith(`data:${type}`) && encoded.length <= 190000) {
          return encoded;
        }
      }
      return encoded;
    };

    let finalDataUrl = tryEncode("image/webp", [0.88, 0.80, 0.72, 0.62]);
    if (!finalDataUrl || !finalDataUrl.startsWith("data:image/webp")) {
      finalDataUrl = tryEncode("image/jpeg", [0.85, 0.75, 0.65]);
    }
    if (finalDataUrl && finalDataUrl.length > 220000) {
      const maxFallback = 850;
      const ratio = Math.min(maxFallback / targetW, maxFallback / targetH, 0.78);
      const smallCanvas = document.createElement("canvas");
      smallCanvas.width = Math.max(120, Math.round(targetW * ratio));
      smallCanvas.height = Math.max(120, Math.round(targetH * ratio));
      const smallCtx = smallCanvas.getContext("2d", { alpha: true });
      if (smallCtx) {
        smallCtx.imageSmoothingEnabled = true;
        smallCtx.imageSmoothingQuality = "high";
        smallCtx.drawImage(outCanvas, 0, 0, smallCanvas.width, smallCanvas.height);
        const compactWebp = smallCanvas.toDataURL("image/webp", 0.74);
        if (compactWebp && compactWebp.startsWith("data:image/webp")) {
          finalDataUrl = compactWebp;
        }
      }
    }
    return finalDataUrl;
  };

  // Perform Crisp Crop and Upload to Server Immediately
  const handleSaveCroppedImage = async () => {
    setIsSaving(true);
    setSaveErrorMsg(null);

    try {
      const croppedDataUrl = generateCroppedCanvasDataUrl();
      if (!croppedDataUrl) {
        throw new Error("Could not process canvas crop.");
      }

      // 1. Upload cropped image to server preview cache AND keep permanent compact dataUrl for Firestore
      let finalUrl = croppedDataUrl;
      let inlineDataUrl = croppedDataUrl;
      try {
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAdminAuthHeaders()
          },
          body: JSON.stringify({
            image: croppedDataUrl,
            filename: `flacon-cropped-${Date.now()}`
          })
        });

        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          if (uploadData.url) {
            finalUrl = uploadData.url;
          }
          if (uploadData.dataUrl && String(uploadData.dataUrl).startsWith("data:image/")) {
            inlineDataUrl = uploadData.dataUrl;
          }
        }
      } catch (uploadErr) {
        console.warn("Direct upload fallback, using data URL:", uploadErr);
      }

      // 2. If direct database save function is provided, persist immediately
      if (onSaveDirectlyToDb) {
        await onSaveDirectlyToDb(finalUrl, saveMode, inlineDataUrl);
      }

      // 3. Notify parent form
      onApplyCrop(finalUrl, saveMode, inlineDataUrl);

      setSaveSuccess(true);
      setTimeout(() => {
        onClose();
      }, 700);

    } catch (err: any) {
      console.error("Error saving resized image:", err);
      setSaveErrorMsg(err.message || "Failed to save resized image. Please try again.");
      setIsSaving(false);
    }
  };

  // Real natural dimensions of currently selected crop
  const naturalFactor = displaySize.width > 0 ? (rotation === 90 || rotation === 270 ? naturalSize.height : naturalSize.width) / displaySize.width : 1;
  const currentNatW = Math.round(crop.width * naturalFactor);
  const currentNatH = Math.round(crop.height * naturalFactor);

  return (
    <div className="fixed inset-0 z-[120] bg-black/92 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto gold-scrollbar">
      {/* Scrollable Modal Card with Dedicated Visible Scrollbar */}
      <div className="bg-[#111111] border border-[#BFA373]/50 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-y-auto gold-scrollbar my-auto">
        
        {/* Sticky Header */}
        <div className="sticky top-0 z-30 p-3.5 sm:p-4 bg-[#161616] border-b border-white/10 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#BFA373]/20 border border-[#BFA373]/40 rounded-lg text-[#BFA373]">
              <Crop size={18} />
            </div>
            <div>
              <h3 className="font-serif text-white tracking-widest uppercase text-sm sm:text-base font-semibold flex items-center gap-2">
                Crop & Shorten Flacon Border
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                  Lossless Ultra-HD
                </span>
              </h3>
              <p className="text-[11px] text-gray-300 font-mono">
                Drag handles to shorten borders. Use scrollbar to scroll down to save options.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSaving}
            className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Quick Border Shorten Bar */}
        <div className="bg-[#181818] border-b border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-mono uppercase text-[#BFA373] font-semibold mr-1 flex items-center gap-1">
              <Sliders size={12} /> Shorten Border:
            </span>
            <button
              type="button"
              onClick={() => trimAllBorders(10)}
              className="px-2 py-1 bg-white/5 hover:bg-[#BFA373] text-gray-300 hover:text-black text-[11px] font-mono rounded border border-white/10 transition-colors cursor-pointer"
              title="Shorten all 4 borders by 10%"
            >
              Trim -10%
            </button>
            <button
              type="button"
              onClick={() => trimAllBorders(20)}
              className="px-2 py-1 bg-white/5 hover:bg-[#BFA373] text-gray-300 hover:text-black text-[11px] font-mono rounded border border-white/10 transition-colors cursor-pointer font-semibold"
              title="Tight framing around perfume bottle"
            >
              Tight Bottle (-20%)
            </button>
            <button
              type="button"
              onClick={() => trimAllBorders(30)}
              className="px-2 py-1 bg-white/5 hover:bg-[#BFA373] text-gray-300 hover:text-black text-[11px] font-mono rounded border border-white/10 transition-colors cursor-pointer"
              title="Super tight zoom on flacon"
            >
              Close-up (-30%)
            </button>
            <button
              type="button"
              onClick={handleResetCrop}
              className="px-2 py-1 bg-white/5 hover:bg-white/15 text-gray-400 hover:text-white text-[11px] font-mono rounded border border-white/10 transition-colors cursor-pointer"
            >
              Full Frame
            </button>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[10px] font-mono text-gray-400 uppercase mr-1">Nudge:</span>
            <button 
              type="button" 
              onClick={() => shortenTop(12)} 
              className="px-1.5 py-0.5 bg-white/5 hover:bg-white/15 text-gray-200 text-[10px] font-mono rounded border border-white/10 cursor-pointer flex items-center gap-0.5"
              title="Shorten top border down by 12px"
            >
              <ArrowDown size={11} /> Top
            </button>
            <button 
              type="button" 
              onClick={() => shortenBottom(12)} 
              className="px-1.5 py-0.5 bg-white/5 hover:bg-white/15 text-gray-200 text-[10px] font-mono rounded border border-white/10 cursor-pointer flex items-center gap-0.5"
              title="Shorten bottom border up by 12px"
            >
              <ArrowUp size={11} /> Bottom
            </button>
            <button 
              type="button" 
              onClick={() => shortenLeft(12)} 
              className="px-1.5 py-0.5 bg-white/5 hover:bg-white/15 text-gray-200 text-[10px] font-mono rounded border border-white/10 cursor-pointer flex items-center gap-0.5"
              title="Shorten left border inward by 12px"
            >
              <ArrowRight size={11} /> Left
            </button>
            <button 
              type="button" 
              onClick={() => shortenRight(12)} 
              className="px-1.5 py-0.5 bg-white/5 hover:bg-white/15 text-gray-200 text-[10px] font-mono rounded border border-white/10 cursor-pointer flex items-center gap-0.5"
              title="Shorten right border inward by 12px"
            >
              <ArrowLeft size={11} /> Right
            </button>
          </div>
        </div>

        {/* Interactive Viewport Canvas Area */}
        <div 
          ref={containerRef}
          className="relative bg-[#060606] h-[320px] sm:h-[400px] flex items-center justify-center overflow-hidden p-4 flex-shrink-0"
        >
          {imageLoaded ? (
            <div
              className="relative select-none"
              style={{
                width: `${displaySize.width}px`,
                height: `${displaySize.height}px`,
              }}
            >
              {/* The underlying image */}
              <img
                src={imageUrl}
                alt="Crop preview"
                className="w-full h-full object-contain pointer-events-none select-none block"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: "transform 0.15s ease",
                }}
                draggable={false}
              />

              {/* Shaded Backdrop Outside Crop Box */}
              {/* Top Mask */}
              <div 
                className="absolute left-0 top-0 w-full bg-black/75 pointer-events-none"
                style={{ height: `${crop.y}px` }} 
              />
              {/* Bottom Mask */}
              <div 
                className="absolute left-0 w-full bg-black/75 pointer-events-none"
                style={{ 
                  top: `${crop.y + crop.height}px`, 
                  height: `${Math.max(0, displaySize.height - (crop.y + crop.height))}px` 
                }} 
              />
              {/* Left Mask */}
              <div 
                className="absolute left-0 bg-black/75 pointer-events-none"
                style={{ 
                  top: `${crop.y}px`, 
                  width: `${crop.x}px`, 
                  height: `${crop.height}px` 
                }} 
              />
              {/* Right Mask */}
              <div 
                className="absolute bg-black/75 pointer-events-none"
                style={{ 
                  left: `${crop.x + crop.width}px`, 
                  top: `${crop.y}px`, 
                  width: `${Math.max(0, displaySize.width - (crop.x + crop.width))}px`, 
                  height: `${crop.height}px` 
                }} 
              />

              {/* Resizable Crop Box */}
              <div
                className="absolute border-2 border-[#BFA373] shadow-[0_0_20px_rgba(191,163,115,0.45)] cursor-move"
                style={{
                  left: `${crop.x}px`,
                  top: `${crop.y}px`,
                  width: `${crop.width}px`,
                  height: `${crop.height}px`,
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  startDrag("move", e.clientX, e.clientY);
                }}
                onTouchStart={(e) => {
                  if (e.touches.length === 1) {
                    startDrag("move", e.touches[0].clientX, e.touches[0].clientY);
                  }
                }}
              >
                {/* Rule of Thirds Grid Overlay */}
                <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-25">
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-white" />
                  <div className="border-r border-white" />
                  <div />
                </div>

                {/* Resolution Badge */}
                <div className="absolute top-2 left-2 pointer-events-none bg-black/85 border border-[#BFA373]/50 px-2 py-0.5 rounded text-[10px] font-mono text-[#E6C687] shadow-lg flex items-center gap-1">
                  <Sparkles size={11} className="text-[#BFA373]" />
                  <span>{currentNatW} × {currentNatH} px (Ultra HD • Zero Blur)</span>
                </div>

                {/* 4 Corner Handles with expanded hit areas */}
                <div
                  className="absolute -top-3 -left-3 w-7 h-7 flex items-center justify-center cursor-nwse-resize z-20 group"
                  onMouseDown={(e) => { e.stopPropagation(); startDrag("nw", e.clientX, e.clientY); }}
                  onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startDrag("nw", e.touches[0].clientX, e.touches[0].clientY); }}
                >
                  <div className="w-4 h-4 bg-[#BFA373] border-2 border-black rounded-sm shadow-md group-hover:scale-125 transition-transform" />
                </div>

                <div
                  className="absolute -top-3 -right-3 w-7 h-7 flex items-center justify-center cursor-nesw-resize z-20 group"
                  onMouseDown={(e) => { e.stopPropagation(); startDrag("ne", e.clientX, e.clientY); }}
                  onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startDrag("ne", e.touches[0].clientX, e.touches[0].clientY); }}
                >
                  <div className="w-4 h-4 bg-[#BFA373] border-2 border-black rounded-sm shadow-md group-hover:scale-125 transition-transform" />
                </div>

                <div
                  className="absolute -bottom-3 -left-3 w-7 h-7 flex items-center justify-center cursor-nesw-resize z-20 group"
                  onMouseDown={(e) => { e.stopPropagation(); startDrag("sw", e.clientX, e.clientY); }}
                  onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startDrag("sw", e.touches[0].clientX, e.touches[0].clientY); }}
                >
                  <div className="w-4 h-4 bg-[#BFA373] border-2 border-black rounded-sm shadow-md group-hover:scale-125 transition-transform" />
                </div>

                <div
                  className="absolute -bottom-3 -right-3 w-7 h-7 flex items-center justify-center cursor-nwse-resize z-20 group"
                  onMouseDown={(e) => { e.stopPropagation(); startDrag("se", e.clientX, e.clientY); }}
                  onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startDrag("se", e.touches[0].clientX, e.touches[0].clientY); }}
                >
                  <div className="w-4 h-4 bg-[#BFA373] border-2 border-black rounded-sm shadow-md group-hover:scale-125 transition-transform" />
                </div>

                {/* 4 Edge Handles to Shorten Individual Borders */}
                <div
                  className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 flex items-center justify-center cursor-ns-resize z-20 group"
                  onMouseDown={(e) => { e.stopPropagation(); startDrag("n", e.clientX, e.clientY); }}
                  onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startDrag("n", e.touches[0].clientX, e.touches[0].clientY); }}
                  title="Drag down to shorten top border"
                >
                  <div className="w-10 h-2 bg-[#BFA373] border border-black rounded-full shadow group-hover:scale-110 transition-transform flex items-center justify-center">
                    <span className="w-3 h-0.5 bg-black/60 rounded" />
                  </div>
                </div>

                <div
                  className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-16 h-6 flex items-center justify-center cursor-ns-resize z-20 group"
                  onMouseDown={(e) => { e.stopPropagation(); startDrag("s", e.clientX, e.clientY); }}
                  onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startDrag("s", e.touches[0].clientX, e.touches[0].clientY); }}
                  title="Drag up to shorten bottom border"
                >
                  <div className="w-10 h-2 bg-[#BFA373] border border-black rounded-full shadow group-hover:scale-110 transition-transform flex items-center justify-center">
                    <span className="w-3 h-0.5 bg-black/60 rounded" />
                  </div>
                </div>

                <div
                  className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-16 flex items-center justify-center cursor-ew-resize z-20 group"
                  onMouseDown={(e) => { e.stopPropagation(); startDrag("w", e.clientX, e.clientY); }}
                  onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startDrag("w", e.touches[0].clientX, e.touches[0].clientY); }}
                  title="Drag right to shorten left border"
                >
                  <div className="w-2 h-10 bg-[#BFA373] border border-black rounded-full shadow group-hover:scale-110 transition-transform flex items-center justify-center">
                    <span className="h-3 w-0.5 bg-black/60 rounded" />
                  </div>
                </div>

                <div
                  className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-16 flex items-center justify-center cursor-ew-resize z-20 group"
                  onMouseDown={(e) => { e.stopPropagation(); startDrag("e", e.clientX, e.clientY); }}
                  onTouchStart={(e) => { e.stopPropagation(); if (e.touches[0]) startDrag("e", e.touches[0].clientX, e.touches[0].clientY); }}
                  title="Drag left to shorten right border"
                >
                  <div className="w-2 h-10 bg-[#BFA373] border border-black rounded-full shadow group-hover:scale-110 transition-transform flex items-center justify-center">
                    <span className="h-3 w-0.5 bg-black/60 rounded" />
                  </div>
                </div>
              </div>
            </div>
          ) : loadError ? (
            <div className="text-center p-6 text-red-400 font-mono text-xs">
              <p>Failed to load image for cropping.</p>
              <button 
                onClick={onClose} 
                className="mt-3 px-4 py-1.5 bg-white/10 text-white rounded hover:bg-white/20 cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-gray-400 font-mono text-xs gap-2">
              <div className="w-6 h-6 border-2 border-[#BFA373] border-t-transparent rounded-full animate-spin" />
              <span>Loading high-resolution perfume flacon...</span>
            </div>
          )}
        </div>

        {/* Scrollable Save Mode & Settings Section */}
        <div className="p-3.5 sm:p-5 bg-[#141414] border-t border-white/10 space-y-4 flex-shrink-0">
          
          {/* Option for Saving Resized Image instead of Current Image */}
          <div className="bg-[#1a1a1a] border border-[#BFA373]/40 p-3 sm:p-4 rounded-lg shadow-inner">
            <div className="text-[11px] font-mono uppercase tracking-widest text-[#BFA373] font-semibold mb-2.5 flex items-center justify-between">
              <span>Save Option:</span>
              <span className="text-gray-400 font-normal">Choose how to persist this cropped image</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option 1: Replace Current (User's explicit request) */}
              <button
                type="button"
                onClick={() => setSaveMode("replace")}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-all flex items-start gap-3 ${
                  saveMode === "replace"
                    ? "bg-[#BFA373]/20 border-[#BFA373] text-white ring-1 ring-[#BFA373] shadow-md"
                    : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                  saveMode === "replace" ? "border-[#BFA373] bg-[#BFA373]" : "border-gray-500"
                }`}>
                  {saveMode === "replace" && <Check size={10} className="text-black stroke-[3]" />}
                </div>
                <div>
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Replace size={14} className="text-[#BFA373]" />
                    Save Instead of Current Image
                  </div>
                  <p className="text-[11px] text-gray-300 mt-1 leading-normal">
                    Replaces the existing flacon photo directly with this cropped & shortened border version.
                  </p>
                </div>
              </button>

              {/* Option 2: Keep Both */}
              <button
                type="button"
                onClick={() => setSaveMode("add_new")}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-all flex items-start gap-3 ${
                  saveMode === "add_new"
                    ? "bg-[#BFA373]/20 border-[#BFA373] text-white ring-1 ring-[#BFA373] shadow-md"
                    : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                  saveMode === "add_new" ? "border-[#BFA373] bg-[#BFA373]" : "border-gray-500"
                }`}>
                  {saveMode === "add_new" && <Check size={10} className="text-black stroke-[3]" />}
                </div>
                <div>
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#BFA373]" />
                    Keep Original & Add as New
                  </div>
                  <p className="text-[11px] text-gray-300 mt-1 leading-normal">
                    Retains current image and adds this cropped version as an extra photo in the gallery.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Ratio & Rotate bar */}
          <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400 font-semibold">
                Frame Preset:
              </span>
              <button
                type="button"
                onClick={() => setAspectMode("free")}
                className={`px-3 py-1 rounded text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                  aspectMode === "free"
                    ? "bg-[#BFA373] text-black font-semibold shadow"
                    : "bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                Free Resize
              </button>
              <button
                type="button"
                onClick={() => setAspectMode("4:5")}
                className={`px-3 py-1 rounded text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                  aspectMode === "4:5"
                    ? "bg-[#BFA373] text-black font-semibold shadow"
                    : "bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                4:5 (Portrait)
              </button>
              <button
                type="button"
                onClick={() => setAspectMode("1:1")}
                className={`px-3 py-1 rounded text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                  aspectMode === "1:1"
                    ? "bg-[#BFA373] text-black font-semibold shadow"
                    : "bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                1:1 (Square)
              </button>
            </div>

            <button
              type="button"
              onClick={handleRotate}
              className="flex items-center gap-1.5 px-3 py-1 bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-mono rounded cursor-pointer transition-colors"
            >
              <RotateCw size={12} /> Rotate {rotation > 0 ? `(${rotation}°)` : ""}
            </button>
          </div>

          {/* Feedback alerts */}
          {saveErrorMsg && (
            <div className="p-3 bg-red-950/70 border border-red-500/40 text-red-200 text-xs rounded font-mono">
              {saveErrorMsg}
            </div>
          )}

          {saveSuccess && (
            <div className="p-3 bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs rounded font-mono flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400" />
              ✓ Resized image saved successfully {saveMode === "replace" ? "instead of the current image!" : "to gallery!"}
            </div>
          )}
        </div>

        {/* Sticky Footer Action Bar (Always visible on screen at bottom of modal) */}
        <div className="sticky bottom-0 z-30 p-3.5 sm:p-4 bg-[#161616] border-t border-white/15 shadow-[0_-8px_25px_rgba(0,0,0,0.9)] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 px-2.5 py-1 rounded">
              ✓ 100% Crisp 1:1 Pixel Slice • Lossless PNG
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 border border-white/20 hover:bg-white/10 text-gray-300 text-xs font-mono uppercase tracking-wider rounded transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            
            {/* Primary Direct Save Button */}
            <button
              type="button"
              onClick={handleSaveCroppedImage}
              disabled={isSaving}
              className="px-6 py-2.5 bg-[#BFA373] hover:bg-white text-black font-bold text-xs font-mono uppercase tracking-wider rounded transition-all flex items-center gap-2 shadow-lg shadow-[#BFA373]/25 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Saving Resized Image...
                </>
              ) : (
                <>
                  <Save size={15} />
                  {saveMode === "replace" ? "Save Resized Image Instead of Current" : "Save as New Additional Photo"}
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
