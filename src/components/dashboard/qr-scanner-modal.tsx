"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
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
 * Multi-pass high-accuracy QR decoder from uploaded image/file using Canvas & jsQR
 */
async function decodeQrFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          return reject(new Error("Canvas 2D context unavailable"));
        }

        // Pass 1: Native Resolution
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        const imgData = ctx.getImageData(0, 0, width, height);
        let code = jsQR(imgData.data, width, height, {
          inversionAttempts: "attemptBoth",
        });

        if (code && code.data) {
          return resolve(code.data);
        }

        // Pass 2: Scaled Down for High-Res Photos (e.g. 800px width)
        if (width > 800) {
          const scale = 800 / width;
          const targetW = 800;
          const targetH = Math.round(height * scale);
          canvas.width = targetW;
          canvas.height = targetH;
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const scaledData = ctx.getImageData(0, 0, targetW, targetH);
          code = jsQR(scaledData.data, targetW, targetH, {
            inversionAttempts: "attemptBoth",
          });
          if (code && code.data) {
            return resolve(code.data);
          }
        }

        // Pass 3: High Contrast Thresholding
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
          const v = avg > 128 ? 255 : 0;
          d[i] = v;
          d[i + 1] = v;
          d[i + 2] = v;
        }
        code = jsQR(d, width, height, {
          inversionAttempts: "attemptBoth",
        });
        if (code && code.data) {
          return resolve(code.data);
        }

        reject(new Error("No QR code found in image"));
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
        scannerRef.current = new Html5Qrcode(qrRegionId);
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
          fps: 10,
          qrbox: { width: 180, height: 180 },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          handleSuccess(decodedText);
        },
        () => {
          // Ignore frame decode failures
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

  // Handle Photo File Upload with multi-engine decoder
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    try {
      // 1. Primary: Canvas jsQR multi-pass decoder (fast, reliable on all platforms & files)
      const decodedText = await decodeQrFromFile(file);
      handleSuccess(decodedText);
    } catch (err: unknown) {
      // 2. Fallback: Html5Qrcode scanFile
      try {
        const html5QrCode = new Html5Qrcode(qrRegionId);
        const fallbackText = await html5QrCode.scanFile(file, false);
        handleSuccess(fallbackText);
      } catch (fallbackErr) {
        console.error("Failed to decode QR image:", err, fallbackErr);
        setErrorMessage(
          "Could not detect a valid QR code in this image. Please try a clearer photo or enter manually.",
        );
      }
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
      const timer = setTimeout(() => {
        startCamera();
      }, 150);
      return () => clearTimeout(timer);
    } else {
      stopCamera();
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

        {/* Mode 2: Upload / Snap Photo */}
        {mode === "upload" && (
          <div className="space-y-4 py-3 w-full overflow-hidden">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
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
