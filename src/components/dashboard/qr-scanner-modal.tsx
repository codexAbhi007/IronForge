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
 * Adaptive Thresholding (Bradley-Roth algorithm)
 * Removes specular reflections, uneven spotlights, and glare on glass frames.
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
 * Fast, memory-safe, mobile-optimized QR decoder from image file
 * Normalizes large 12MP-48MP mobile photos to max 1000px,
 * preventing mobile GC freezing while supporting inverted white-on-black QRs.
 */
async function decodeQrFromFile(
  file: File,
  signal?: { isAborted: boolean },
): Promise<string> {
  const decodePromise = new Promise<string>((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = async () => {
      URL.revokeObjectURL(url);
      try {
        if (signal?.isAborted) return reject(new Error("Aborted by user"));

        const naturalW = img.naturalWidth || img.width;
        const naturalH = img.naturalHeight || img.height;

        // 1. Try Native BarcodeDetector API first (instant hardware GPU/NPU decode on mobile)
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

        // 2. Downscale large mobile phone photos to max 1000px for high performance
        const maxDim = 1000;
        let targetW = naturalW;
        let targetH = naturalH;
        if (Math.max(targetW, targetH) > maxDim) {
          if (targetW >= targetH) {
            targetH = Math.round((targetH / targetW) * maxDim);
            targetW = maxDim;
          } else {
            targetW = Math.round((targetW / targetH) * maxDim);
            targetH = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return reject(new Error("Canvas context unavailable"));

        canvas.width = targetW;
        canvas.height = targetH;
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        const rawData = imgData.data;

        // Pass A: Full Image Raw Scan (dual polarity)
        let code = jsQR(rawData, targetW, targetH, {
          inversionAttempts: "attemptBoth",
        });
        if (code?.data) return resolve(code.data);

        // Pass B: Adaptive Thresholded & Inverted (removes glare on glass frames)
        await new Promise((r) => setTimeout(r, 0));
        if (signal?.isAborted) return reject(new Error("Aborted by user"));

        const adaptiveData = getAdaptiveThresholdData(
          rawData,
          targetW,
          targetH,
          false,
          0.15,
        );
        code = jsQR(adaptiveData, targetW, targetH, {
          inversionAttempts: "attemptBoth",
        });
        if (code?.data) return resolve(code.data);

        const adaptiveInverted = getAdaptiveThresholdData(
          rawData,
          targetW,
          targetH,
          true,
          0.15,
        );
        code = jsQR(adaptiveInverted, targetW, targetH, {
          inversionAttempts: "attemptBoth",
        });
        if (code?.data) return resolve(code.data);

        // Pass C: Centered and sliding crops with Artificial Quiet Zone padding (for inverted framed QRs)
        const windowScales = [0.8, 0.65, 0.5, 0.35];
        for (const scale of windowScales) {
          await new Promise((r) => setTimeout(r, 0));
          if (signal?.isAborted) return reject(new Error("Aborted by user"));

          const size = Math.floor(Math.min(targetW, targetH) * scale);
          if (size <= 30) continue;

          const stepX = Math.max(16, Math.floor((targetW - size) / 5));
          const stepY = Math.max(16, Math.floor((targetH - size) / 5));

          for (let top = 0; top <= targetH - size; top += stepY) {
            for (let left = 0; left <= targetW - size; left += stepX) {
              const padding = 24;
              const paddedW = size + padding * 2;
              const paddedH = size + padding * 2;

              // Dark quiet zone buffer (for white-on-black QR codes)
              const darkBuffer = new Uint8ClampedArray(paddedW * paddedH * 4);
              for (let i = 3; i < darkBuffer.length; i += 4)
                darkBuffer[i] = 255;

              for (let y = 0; y < size; y++) {
                const srcStart = ((top + y) * targetW + left) * 4;
                const dstStart = ((y + padding) * paddedW + padding) * 4;
                darkBuffer.set(
                  rawData.subarray(srcStart, srcStart + size * 4),
                  dstStart,
                );
              }

              code = jsQR(darkBuffer, paddedW, paddedH, {
                inversionAttempts: "attemptBoth",
              });
              if (code?.data) return resolve(code.data);
            }
          }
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

  // Strict 10-Second Safety Timeout Limit
  const timeoutPromise = new Promise<string>((_, reject) =>
    setTimeout(
      () =>
        reject(
          new Error(
            "Scan timed out after 10s. Please try a clearer photo or enter manually.",
          ),
        ),
      10000,
    ),
  );

  return Promise.race([decodePromise, timeoutPromise]);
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState(expectedPayload || "");

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const qrRegionId = "iron-forge-qr-reader";
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<{ isAborted: boolean }>({
    isAborted: false,
  });
  const frameScanIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isStartingRef = useRef(false);

  // Stop camera stream cleanly
  const stopCamera = async () => {
    if (frameScanIntervalRef.current) {
      clearInterval(frameScanIntervalRef.current);
      frameScanIntervalRef.current = null;
    }

    if (scannerRef.current) {
      const instance = scannerRef.current;
      scannerRef.current = null;
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        await instance.clear();
      } catch (e) {
        console.warn("stopCamera note:", e);
      }
    }

    try {
      const el = document.getElementById(qrRegionId);
      if (el) el.innerHTML = "";
    } catch {}

    setIsScanning(false);
  };

  // Start mobile-optimized camera scanning
  const startCamera = async () => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;
    setErrorMessage(null);

    try {
      await stopCamera();

      const el = document.getElementById(qrRegionId);
      if (!el) {
        isStartingRef.current = false;
        return;
      }
      el.innerHTML = "";

      const instance = new Html5Qrcode(qrRegionId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
      });
      scannerRef.current = instance;

      // Start with environment (back) camera directly on mobile & PC
      await instance.start(
        { facingMode: "environment" },
        {
          fps: 15,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
            const edge = Math.max(160, Math.floor(minEdge * 0.85));
            return { width: edge, height: edge };
          },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          handleSuccess(decodedText);
        },
        () => {
          // Ignore frame decode misses
        },
      );
      setIsScanning(true);

      // Start complementary inverted video frame poller for dark-mode QRs
      if (frameScanIntervalRef.current)
        clearInterval(frameScanIntervalRef.current);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      frameScanIntervalRef.current = setInterval(async () => {
        try {
          const video = document.querySelector<HTMLVideoElement>(
            `#${qrRegionId} video`,
          );
          if (video && video.videoWidth > 0 && ctx) {
            canvas.width = 320;
            canvas.height = 320;
            ctx.drawImage(video, 0, 0, 320, 320);

            // Native BarcodeDetector if available
            if (typeof window !== "undefined" && "BarcodeDetector" in window) {
              try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const detector = new (window as any).BarcodeDetector({
                  formats: ["qr_code"],
                });
                const barcodes = await detector.detect(canvas);
                if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                  handleSuccess(barcodes[0].rawValue);
                  return;
                }
              } catch {}
            }

            // jsQR with attemptBoth for inverted check-out QRs
            const imgData = ctx.getImageData(0, 0, 320, 320);
            const code = jsQR(imgData.data, 320, 320, {
              inversionAttempts: "attemptBoth",
            });
            if (code?.data) {
              handleSuccess(code.data);
            }
          }
        } catch {}
      }, 250);
    } catch (err: unknown) {
      console.warn("Camera start warning:", err);
      // Fallback: If environment facing mode fails, try without constraint
      try {
        if (scannerRef.current) {
          await scannerRef.current.start(
            {},
            { fps: 15, aspectRatio: 1.0 },
            (decodedText) => handleSuccess(decodedText),
            () => {},
          );
          setIsScanning(true);
          isStartingRef.current = false;
          return;
        }
      } catch {}

      setErrorMessage(
        "Camera stream unavailable. Please use the Upload Photo or Manual Passcode tab.",
      );
      setIsScanning(false);
    } finally {
      isStartingRef.current = false;
    }
  };

  // Handle successfully decoded QR
  const handleSuccess = async (decodedText: string) => {
    const timestamp = new Date().toISOString();

    if (expectedPayload && expectedPayload.trim() !== decodedText.trim()) {
      setErrorMessage(
        `QR Mismatch: Scanned code does not match your configured gym gate QR.`,
      );
      setScannedResult(null);
      return;
    }

    setScannedResult(decodedText);

    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(100);
      }
    } catch {}

    await stopCamera();

    setTimeout(() => {
      onScanSuccess(decodedText, timestamp);
      onOpenChange(false);
      setScannedResult(null);
      setErrorMessage(null);
    }, 450);
  };

  // Handle Photo File Upload with multi-engine decoder and loading feedback
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    abortControllerRef.current = { isAborted: false };
    setErrorMessage(null);
    setScannedResult(null);
    setIsProcessingFile(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 60));
      const decodedText = await decodeQrFromFile(
        file,
        abortControllerRef.current,
      );
      setIsProcessingFile(false);
      handleSuccess(decodedText);
    } catch (err: unknown) {
      console.warn("QR decode notice:", err);
      setIsProcessingFile(false);
      const msg =
        err instanceof Error && err.message.includes("timed out")
          ? err.message
          : "Could not detect a clear QR code in this image. Please try a clearer photo or enter manually.";
      setErrorMessage(msg);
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
      abortControllerRef.current = { isAborted: false };
      setIsProcessingFile(false);
      setManualCode(expectedPayload || "");

      if (mode === "camera") {
        let isCancelled = false;
        const timer = setTimeout(async () => {
          if (!isCancelled) {
            await startCamera();
          }
        }, 120);
        return () => {
          isCancelled = true;
          clearTimeout(timer);
          stopCamera();
        };
      } else {
        stopCamera();
      }
    } else {
      abortControllerRef.current = { isAborted: true };
      stopCamera();
      setIsProcessingFile(false);
      setScannedResult(null);
      setErrorMessage(null);
      setMode("camera");
    }
    return () => {
      abortControllerRef.current = { isAborted: true };
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  return (
    <Dialog
      open={open}
      onOpenChange={(openState) => {
        if (!openState) {
          abortControllerRef.current = { isAborted: true };
          stopCamera();
        }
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
            onClick={() => {
              abortControllerRef.current = { isAborted: true };
              setIsProcessingFile(false);
              setErrorMessage(null);
              setMode("camera");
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
            onClick={() => {
              setErrorMessage(null);
              setMode("upload");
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
            onClick={() => {
              abortControllerRef.current = { isAborted: true };
              setIsProcessingFile(false);
              setErrorMessage(null);
              setMode("manual");
            }}
            className="gap-1 text-[11px] font-medium truncate w-full px-1"
          >
            <Keyboard className="size-3.5 shrink-0" />
            <span className="truncate">Manual</span>
          </Button>
        </div>

        {/* Mode 1: Live Camera (Persists in DOM to prevent video element de-sync) */}
        <div
          className={
            mode === "camera"
              ? "space-y-3 py-1 w-full overflow-hidden"
              : "hidden"
          }
        >
          <div className="relative overflow-hidden rounded-xl border bg-black w-full max-w-[280px] h-[240px] mx-auto flex items-center justify-center shadow-inner">
            <div
              id={qrRegionId}
              className="w-full h-full [&_video]:!w-full [&_video]:!h-[240px] [&_video]:!object-cover [&_canvas]:!hidden [&_img]:!max-w-full [&_*]:!max-w-full"
            />

            {!isScanning && !errorMessage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/90 text-muted-foreground gap-2 p-4 text-center">
                <Video className="size-8 animate-pulse text-primary" />
                <p className="text-xs font-medium">Starting camera stream...</p>
              </div>
            )}

            {scannedResult && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-emerald-500/90 text-white gap-2 p-4 text-center z-20 animate-in fade-in-0">
                <CheckCircle2 className="size-10 text-white" />
                <p className="text-sm font-bold">QR Scanned Successfully!</p>
              </div>
            )}
          </div>
        </div>

        {/* Mode 2: Upload Photo */}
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
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    abortControllerRef.current = { isAborted: true };
                    setIsProcessingFile(false);
                    setErrorMessage("Scan canceled by user.");
                  }}
                  className="mt-2 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Cancel Scan
                </Button>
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
                placeholder={expectedPayload || "e.g. PASSWORD"}
                value={manualCode}
                onChange={(e) => {
                  setManualCode(e.target.value);
                  setErrorMessage(null);
                }}
                autoFocus
              />
              <p className="text-[11px] text-muted-foreground">
                For gyms with manual passes or when cameras/photos are
                unavailable.
              </p>
            </div>

            {expectedPayload && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setManualCode(expectedPayload)}
                className="text-[11px] w-full"
              >
                Fill Configured Code: {expectedPayload}
              </Button>
            )}

            <Button type="submit" size="sm" className="w-full font-medium">
              Submit & Confirm Check-in / Check-out
            </Button>
          </form>
        )}

        {/* Error / Notice Banner */}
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
                onClick={startCamera}
                title="Retry"
                className="shrink-0 text-destructive hover:bg-destructive/10"
              >
                <RefreshCw className="size-3" />
              </Button>
            )}
          </div>
        )}

        <DialogFooter className="border-t pt-3 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setMode("manual")}
            className="text-xs text-muted-foreground"
          >
            Enter Manually
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              abortControllerRef.current = { isAborted: true };
              setIsProcessingFile(false);
              stopCamera();
              onOpenChange(false);
            }}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
