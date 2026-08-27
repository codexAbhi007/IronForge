"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import jsQR from "jsqr";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Keyboard,
  Loader2,
  QrCode,
  RefreshCw,
  Video,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface QrScannerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  expectedPayload?: string | null;
  onScanSuccess: (decodedText: string, timestamp: string) => void;
}

/**
 * Scan an HTML canvas with jsQR using both normal and inverted polarities
 */
function scanCanvasWithJsQr(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): string | null {
  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const code = jsQR(imgData.data, width, height, {
      inversionAttempts: "attemptBoth",
    });
    return code?.data || null;
  } catch {
    return null;
  }
}

/**
 * Adaptive Thresholding (Integral Image / Bradley-Roth algorithm)
 * Removes ambient shadows, uneven gym spotlights, and specular glare on glass frames.
 */
function getAdaptiveThresholdData(
  srcData: Uint8ClampedArray,
  width: number,
  height: number,
  invert = false,
  percentage = 0.15,
): Uint8ClampedArray {
  const numPixels = width * height;
  const gray = new Uint8Array(numPixels);
  const integral = new Uint32Array(numPixels);

  // Calculate grayscale & 2D integral image
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const g =
        (srcData[idx] * 299 + srcData[idx + 1] * 587 + srcData[idx + 2] * 114) /
        1000;
      gray[y * width + x] = g;
      rowSum += g;
      if (y === 0) {
        integral[x] = rowSum;
      } else {
        integral[y * width + x] = integral[(y - 1) * width + x] + rowSum;
      }
    }
  }

  const s = Math.max(8, Math.floor(Math.max(width, height) / 16));
  const s2 = Math.floor(s / 2);
  const outData = new Uint8ClampedArray(numPixels * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const x1 = Math.max(0, x - s2);
      const x2 = Math.min(width - 1, x + s2);
      const y1 = Math.max(0, y - s2);
      const y2 = Math.min(height - 1, y + s2);
      const count = (x2 - x1 + 1) * (y2 - y1 + 1);

      let sum = integral[y2 * width + x2];
      if (x1 > 0) sum -= integral[y2 * width + (x1 - 1)];
      if (y1 > 0) sum -= integral[(y1 - 1) * width + x2];
      if (x1 > 0 && y1 > 0) sum += integral[(y1 - 1) * width + (x1 - 1)];

      const val = gray[y * width + x];
      const threshold = (sum / count) * (1 - percentage);
      let v = val < threshold ? 0 : 255;
      if (invert) v = 255 - v;

      const pIdx = (y * width + x) * 4;
      outData[pIdx] = v;
      outData[pIdx + 1] = v;
      outData[pIdx + 2] = v;
      outData[pIdx + 3] = 255;
    }
  }

  return outData;
}

/**
 * Contrast Stretched Grayscale & Inversion
 */
function getContrastEnhancedData(
  srcData: Uint8ClampedArray,
  width: number,
  height: number,
  invert = false,
): Uint8ClampedArray {
  const numPixels = width * height;
  let min = 255;
  let max = 0;

  for (let i = 0; i < srcData.length; i += 4) {
    const g =
      (srcData[i] * 299 + srcData[i + 1] * 587 + srcData[i + 2] * 114) / 1000;
    if (g < min) min = g;
    if (g > max) max = g;
  }

  const range = max - min || 1;
  const outData = new Uint8ClampedArray(numPixels * 4);

  for (let i = 0; i < srcData.length; i += 4) {
    const g =
      (srcData[i] * 299 + srcData[i + 1] * 587 + srcData[i + 2] * 114) / 1000;
    let norm = ((g - min) / range) * 255;
    if (invert) norm = 255 - norm;
    outData[i] = norm;
    outData[i + 1] = norm;
    outData[i + 2] = norm;
    outData[i + 3] = 255;
  }

  return outData;
}

/**
 * Multi-pass high-accuracy QR decoder from uploaded image/file using Canvas,
 * native BarcodeDetector API, adaptive thresholding, multi-scale sampling,
 * and multi-grid sub-region cropping with artificial Quiet Zone padding.
 */
async function decodeQrFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = async () => {
      URL.revokeObjectURL(url);
      try {
        const naturalW = img.naturalWidth || img.width;
        const naturalH = img.naturalHeight || img.height;

        // 1. Native BarcodeDetector API (if supported on modern Chrome/Safari/Edge/Android)
        if (typeof window !== "undefined" && "BarcodeDetector" in window) {
          try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const detector = new (window as any).BarcodeDetector({
              formats: ["qr_code"],
            });
            const barcodes = await detector.detect(img);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              return resolve(barcodes[0].rawValue);
            }
          } catch {}
        }

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          return reject(new Error("Canvas context unavailable"));
        }

        // Draw natural image to get pixel data
        canvas.width = naturalW;
        canvas.height = naturalH;
        ctx.drawImage(img, 0, 0, naturalW, naturalH);

        // 2. Full Image Raw Scan
        const fullResult = scanCanvasWithJsQr(ctx, naturalW, naturalH);
        if (fullResult) return resolve(fullResult);

        const naturalData = ctx.getImageData(0, 0, naturalW, naturalH).data;

        // 3. Multi-Grid Sub-Region Crop with Artificial Quiet Zone Padding
        // Essential for dark-mode QR codes surrounded by decorative frames
        const stepX = Math.max(16, Math.floor(naturalW / 18));
        const stepY = Math.max(16, Math.floor(naturalH / 18));
        const windowPcts = [0.65, 0.5, 0.4, 0.3, 0.25];

        for (const pct of windowPcts) {
          // Yield to UI thread to maintain 60fps spinner animation
          await new Promise((r) => setTimeout(r, 0));

          const winW = Math.floor(naturalW * pct);
          const winH = Math.floor(naturalH * pct);
          const size = Math.min(winW, winH);
          if (size <= 20) continue;

          for (let top = 0; top <= naturalH - size; top += stepY) {
            for (let left = 0; left <= naturalW - size; left += stepX) {
              const padding = 32;
              const paddedW = size + padding * 2;
              const paddedH = size + padding * 2;

              // Dark quiet zone buffer (for inverted / dark-mode QRs)
              const darkBuffer = new Uint8ClampedArray(paddedW * paddedH * 4);
              for (let i = 3; i < darkBuffer.length; i += 4) {
                darkBuffer[i] = 255;
              }
              for (let y = 0; y < size; y++) {
                const srcRowStart = ((top + y) * naturalW + left) * 4;
                const dstRowStart = ((y + padding) * paddedW + padding) * 4;
                darkBuffer.set(
                  naturalData.subarray(srcRowStart, srcRowStart + size * 4),
                  dstRowStart,
                );
              }

              let code = jsQR(darkBuffer, paddedW, paddedH, {
                inversionAttempts: "attemptBoth",
              });
              if (code?.data) return resolve(code.data);

              // Light quiet zone buffer (for standard light-mode QRs)
              const lightBuffer = new Uint8ClampedArray(paddedW * paddedH * 4);
              lightBuffer.fill(255);
              for (let y = 0; y < size; y++) {
                const srcRowStart = ((top + y) * naturalW + left) * 4;
                const dstRowStart = ((y + padding) * paddedW + padding) * 4;
                lightBuffer.set(
                  naturalData.subarray(srcRowStart, srcRowStart + size * 4),
                  dstRowStart,
                );
              }

              code = jsQR(lightBuffer, paddedW, paddedH, {
                inversionAttempts: "attemptBoth",
              });
              if (code?.data) return resolve(code.data);
            }
          }
        }

        // 4. Multi-Scale Target Resampling & Adaptive Binarization
        const targetScales = [
          ...(naturalW > 1000
            ? [{ w: 1000, h: Math.round((1000 / naturalW) * naturalH) }]
            : []),
          ...(naturalW > 600
            ? [{ w: 600, h: Math.round((600 / naturalW) * naturalH) }]
            : []),
        ];

        for (const { w, h } of targetScales) {
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(img, 0, 0, w, h);

          const rawData = ctx.getImageData(0, 0, w, h).data;

          const contrastNormal = getContrastEnhancedData(rawData, w, h, false);
          let code = jsQR(contrastNormal, w, h, {
            inversionAttempts: "attemptBoth",
          });
          if (code?.data) return resolve(code.data);

          const contrastInverted = getContrastEnhancedData(rawData, w, h, true);
          code = jsQR(contrastInverted, w, h, {
            inversionAttempts: "attemptBoth",
          });
          if (code?.data) return resolve(code.data);

          const adaptive = getAdaptiveThresholdData(rawData, w, h, false, 0.15);
          code = jsQR(adaptive, w, h, { inversionAttempts: "attemptBoth" });
          if (code?.data) return resolve(code.data);

          const adaptiveInverted = getAdaptiveThresholdData(
            rawData,
            w,
            h,
            true,
            0.15,
          );
          code = jsQR(adaptiveInverted, w, h, {
            inversionAttempts: "attemptBoth",
          });
          if (code?.data) return resolve(code.data);
        }

        reject(new Error("No QR code detected in image"));
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image file"));
    };

    img.src = url;
  });
}

export function QrScannerModal({
  open,
  onOpenChange,
  title,
  description,
  expectedPayload,
  onScanSuccess,
}: QrScannerModalProps) {
  const [mode, setMode] = useState<"camera" | "upload" | "manual">("camera");
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const qrRegionId = "iron-forge-qr-reader";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Stop camera stream safely
  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch (err) {
        console.error("Error stopping QR scanner:", err);
      }
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  // Start camera scanning
  const startCamera = async (cameraId?: string) => {
    setErrorMessage(null);
    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode(qrRegionId, {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true,
          },
        });
      }

      const availableCameras = await Html5Qrcode.getCameras();
      if (!availableCameras || availableCameras.length === 0) {
        setErrorMessage("No camera found on this device.");
        return;
      }

      setCameras(
        availableCameras.map((c) => ({
          id: c.id,
          label: c.label || `Camera ${c.id}`,
        })),
      );

      // Prefer back camera if available
      const chosenId =
        cameraId ||
        availableCameras.find(
          (c) =>
            c.label.toLowerCase().includes("back") ||
            c.label.toLowerCase().includes("environment"),
        )?.id ||
        availableCameras[availableCameras.length - 1].id;

      setSelectedCameraId(chosenId);

      await scannerRef.current.start(
        chosenId,
        {
          fps: 15,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
            const edge = Math.max(160, Math.floor(minEdge * 0.8));
            return { width: edge, height: edge };
          },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          handleSuccess(decodedText);
        },
        () => {
          // Ignore frame decode misses while searching
        },
      );
      setIsScanning(true);
    } catch (err: unknown) {
      console.error("Failed to start camera QR scanner:", err);
      setErrorMessage(
        "Camera stream unavailable (requires HTTPS on mobile). Please use Upload Photo or Manual tab.",
      );
      setIsScanning(false);
    }
  };

  // Handle successfully decoded QR
  const handleSuccess = async (decodedText: string) => {
    const timestamp = new Date().toISOString();

    // If expected payload is specified, verify match
    if (expectedPayload && expectedPayload.trim() !== decodedText.trim()) {
      setErrorMessage(
        `QR Mismatch: Scanned code does not match your configured gym gate QR.`,
      );
      setScannedResult(null);
      return;
    }

    setScannedResult(decodedText);

    // Play quick haptic if available
    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(100);
      }
    } catch {}

    await stopCamera();

    // Small delay so user sees confirmation check
    setTimeout(() => {
      onScanSuccess(decodedText, timestamp);
      onOpenChange(false);
      setScannedResult(null);
      setErrorMessage(null);
    }, 400);
  };

  // Handle Photo File Upload with multi-engine decoder and loading feedback
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setScannedResult(null);
    setIsProcessingFile(true);

    try {
      // Yield to event loop to allow loading spinner to render immediately
      await new Promise((resolve) => setTimeout(resolve, 80));
      const decodedText = await decodeQrFromFile(file);
      setIsProcessingFile(false);
      handleSuccess(decodedText);
    } catch (err: unknown) {
      console.error("Failed to decode QR image:", err);
      setIsProcessingFile(false);
      setErrorMessage(
        "Could not detect a valid QR code in this image. Please try a clearer photo or enter manually.",
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Handle Manual Code entry
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) {
      setErrorMessage("Please enter a QR passcode.");
      return;
    }
    handleSuccess(manualCode.trim());
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open) {
      setMode("camera");
      setIsProcessingFile(false);
      const timer = setTimeout(() => {
        startCamera();
      }, 150);
      return () => clearTimeout(timer);
    } else {
      stopCamera();
      setIsProcessingFile(false);
      setScannedResult(null);
      setErrorMessage(null);
      setManualCode("");
    }
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog
      open={open}
      onOpenChange={(openState) => {
        if (!openState) stopCamera();
        onOpenChange(openState);
      }}
    >
      <DialogContent className="sm:max-w-md max-w-[95vw] w-full p-5 max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <DialogHeader className="border-b pb-3">
          <div className="flex items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <QrCode className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                {title}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* 3 Scan Mode Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-muted/40 rounded-lg border w-full">
          <Button
            type="button"
            variant={mode === "camera" ? "default" : "ghost"}
            size="xs"
            disabled={isProcessingFile}
            onClick={() => {
              setMode("camera");
              setErrorMessage(null);
              startCamera(selectedCameraId);
            }}
            className="gap-1 text-[11px] font-medium truncate w-full px-1"
          >
            <Camera className="size-3.5 shrink-0" />
            <span className="truncate">Live Camera</span>
          </Button>
          <Button
            type="button"
            variant={mode === "upload" ? "default" : "ghost"}
            size="xs"
            disabled={isProcessingFile}
            onClick={() => {
              stopCamera();
              setMode("upload");
              setErrorMessage(null);
            }}
            className="gap-1 text-[11px] font-medium truncate w-full px-1"
          >
            <ImageIcon className="size-3.5 shrink-0" />
            <span className="truncate">Upload Photo</span>
          </Button>
          <Button
            type="button"
            variant={mode === "manual" ? "default" : "ghost"}
            size="xs"
            disabled={isProcessingFile}
            onClick={() => {
              stopCamera();
              setMode("manual");
              setErrorMessage(null);
            }}
            className="gap-1 text-[11px] font-medium truncate w-full px-1"
          >
            <Keyboard className="size-3.5 shrink-0" />
            <span className="truncate">Manual</span>
          </Button>
        </div>

        {/* Mode 1: Live Camera (Constrained Dimensions, strictly no overflow) */}
        {mode === "camera" && (
          <div className="space-y-3 py-1 w-full overflow-hidden">
            <div className="relative overflow-hidden rounded-xl border bg-black w-full max-w-[280px] h-[240px] mx-auto flex items-center justify-center shadow-inner">
              <div
                id={qrRegionId}
                className="w-full h-full [&_video]:!w-full [&_video]:!h-[240px] [&_video]:!object-cover [&_canvas]:!hidden [&_img]:!max-w-full [&_*]:!max-w-full"
              />

              {!isScanning && !errorMessage && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/90 text-muted-foreground gap-2 p-4 text-center">
                  <Video className="size-8 animate-pulse text-primary" />
                  <p className="text-xs font-medium">
                    Initializing camera stream...
                  </p>
                </div>
              )}

              {scannedResult && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-emerald-500/90 text-white gap-2 p-4 text-center z-20 animate-in fade-in-0">
                  <CheckCircle2 className="size-10 text-white" />
                  <p className="text-sm font-bold">QR Scanned Successfully!</p>
                </div>
              )}
            </div>

            {cameras.length > 1 && (
              <div className="flex items-center justify-between gap-2 max-w-[280px] mx-auto">
                <Label className="text-xs text-muted-foreground">
                  Switch Camera:
                </Label>
                <select
                  value={selectedCameraId}
                  onChange={(e) => {
                    setSelectedCameraId(e.target.value);
                    stopCamera().then(() => startCamera(e.target.value));
                  }}
                  className="h-7 text-xs bg-background border rounded px-2 text-foreground max-w-[150px] truncate"
                >
                  {cameras.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Upload / Snap Photo with Loading & Success States */}
        {mode === "upload" && (
          <div className="space-y-4 py-3 w-full overflow-hidden">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              disabled={isProcessingFile}
              onChange={handleFileUpload}
              className="hidden"
            />

            {isProcessingFile ? (
              <div className="border border-border/50 bg-muted/20 rounded-xl p-10 text-center flex flex-col items-center justify-center gap-2.5 animate-in fade-in duration-150">
                <div className="css-spinner" />
                <p className="text-xs font-medium text-foreground">
                  Scanning QR code...
                </p>
              </div>
            ) : scannedResult ? (
              <div className="border-2 border-emerald-500/50 bg-emerald-500/10 rounded-xl p-8 text-center flex flex-col items-center justify-center gap-2 animate-in zoom-in-95 duration-200">
                <div className="flex size-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500">
                  <CheckCircle2 className="size-6 text-emerald-500" />
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    QR Code Recognized Successfully!
                  </p>
                  <p className="text-[10px] font-mono text-muted-foreground mt-1 max-w-[240px] truncate mx-auto bg-background/60 px-2 py-0.5 rounded border">
                    {scannedResult}
                  </p>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-8 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-2 bg-muted/10 hover:bg-muted/20"
              >
                <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ImageIcon className="size-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Select Photo or Take Picture
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Choose a picture of the gym QR code from gallery or files.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-2 text-xs"
                >
                  Browse Photo
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Mode 3: Manual Code Entry */}
        {mode === "manual" && (
          <form
            onSubmit={handleManualSubmit}
            className="space-y-3 py-2 w-full overflow-hidden"
          >
            <div className="space-y-1.5">
              <Label htmlFor="manual-qr">
                Enter QR String / Manual Passcode
              </Label>
              <Input
                id="manual-qr"
                placeholder={expectedPayload || "e.g. GYM-CHECKIN-EAST"}
                value={manualCode}
                onChange={(e) => {
                  setManualCode(e.target.value);
                  setErrorMessage(null);
                }}
                autoFocus
              />
              <p className="text-[11px] text-muted-foreground">
                For gyms without QR codes or manual attendance overrides.
              </p>
            </div>

            <Button type="submit" size="sm" className="w-full font-medium">
              Submit & Confirm Check-in
            </Button>
          </form>
        )}

        {/* Clean, Non-overflowing Error / Notice Banner */}
        {errorMessage && (
          <div className="p-2.5 rounded-lg border bg-destructive/10 border-destructive/30 text-destructive text-xs flex items-start gap-2 w-full min-w-0">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-tight break-words text-destructive/90 min-w-0 flex-1">
              {errorMessage}
            </p>
            {mode === "camera" && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => startCamera(selectedCameraId)}
                title="Retry"
                className="shrink-0 text-destructive hover:bg-destructive/10"
              >
                <RefreshCw className="size-3" />
              </Button>
            )}
          </div>
        )}

        <DialogFooter className="border-t pt-3 flex items-center justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
