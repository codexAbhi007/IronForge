"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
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
  title?: string;
  description?: string;
  expectedPayload?: string | null;
  onScanSuccess: (decodedText: string, timestamp: string) => void;
}

export function QrScannerModal({
  open,
  onOpenChange,
  title = "Scan Gym QR Code",
  description = "Point your camera at the gym QR or upload a photo of it.",
  expectedPayload,
  onScanSuccess,
}: QrScannerModalProps) {
  const [mode, setMode] = useState<"camera" | "upload" | "manual">("camera");
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [scannedResult, setScannedResult] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qrRegionId = "iron-forge-qr-reader";

  // Handle cleanup of camera scanner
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
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          handleSuccess(decodedText);
        },
        () => {
          // Ignore frame decode failures (happens every frame without a QR)
        },
      );
      setIsScanning(true);
    } catch (err: unknown) {
      console.error("Failed to start camera QR scanner:", err);
      setErrorMessage(
        "Camera permission denied or camera unavailable. You can upload a photo instead.",
      );
      setIsScanning(false);
    }
  };

  // Handle successfully decoded QR
  const handleSuccess = async (decodedText: string) => {
    const timestamp = new Date().toISOString();
    setScannedResult(decodedText);

    // If expected payload is specified, verify match
    if (expectedPayload && expectedPayload.trim() !== decodedText.trim()) {
      setErrorMessage(
        `Scanned QR does not match the configured QR code for this action.`,
      );
      return;
    }

    // Play quick haptic/beep if available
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

  // Handle Photo File Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    try {
      // Create temporary scanner instance for file
      const html5QrCode = new Html5Qrcode(qrRegionId);
      const decodedText = await html5QrCode.scanFile(file, true);
      handleSuccess(decodedText);
    } catch (err: unknown) {
      console.error("Failed to decode QR from photo:", err);
      setErrorMessage(
        "Could not detect a valid QR code in that photo. Please try a clearer photo or use manual input.",
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Handle Manual Code Submission
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) {
      setErrorMessage("Please enter a code or note.");
      return;
    }
    handleSuccess(manualCode.trim());
  };

  // Start or stop scanner based on modal open state and mode
  useEffect(() => {
    if (open && mode === "camera") {
      const timer = setTimeout(() => {
        startCamera();
      }, 250);
      return () => clearTimeout(timer);
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      stopCamera();
    }
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) {
          stopCamera();
          setErrorMessage(null);
          setScannedResult(null);
        }
        onOpenChange(val);
      }}
    >
      <DialogContent className="sm:max-w-md p-5">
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

        {/* Scan Mode Toggle */}
        <div className="flex items-center justify-center gap-1.5 p-1 bg-muted/40 rounded-lg border">
          <Button
            type="button"
            variant={mode === "camera" ? "default" : "ghost"}
            size="xs"
            onClick={() => {
              setMode("camera");
              setErrorMessage(null);
            }}
            className="flex-1 gap-1.5 text-xs font-medium"
          >
            <Camera className="size-3.5" />
            Live Camera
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
            className="flex-1 gap-1.5 text-xs font-medium"
          >
            <ImageIcon className="size-3.5" />
            Upload Photo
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
            className="flex-1 gap-1.5 text-xs font-medium"
          >
            <Keyboard className="size-3.5" />
            Manual
          </Button>
        </div>

        {/* Live Camera Mode */}
        {mode === "camera" && (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-xl border bg-black aspect-square flex items-center justify-center">
              <div id={qrRegionId} className="w-full h-full" />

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
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs text-muted-foreground">
                  Switch Camera:
                </Label>
                <select
                  value={selectedCameraId}
                  onChange={(e) => {
                    setSelectedCameraId(e.target.value);
                    stopCamera().then(() => startCamera(e.target.value));
                  }}
                  className="h-7 text-xs bg-background border rounded px-2 text-foreground"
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

        {/* Photo Upload Mode */}
        {mode === "upload" && (
          <div className="space-y-4 py-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-8 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-2 bg-muted/10 hover:bg-muted/20"
            >
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Camera className="size-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Take Photo or Select from Gallery
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Snap a photo of the printed gym QR code on the wall or desk.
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

        {/* Manual Code Mode */}
        {mode === "manual" && (
          <form onSubmit={handleManualSubmit} className="space-y-3 py-2">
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

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 rounded-lg border bg-destructive/10 border-destructive/30 text-destructive text-xs flex items-start gap-2">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Scan Error</p>
              <p className="text-[11px] opacity-90 mt-0.5">{errorMessage}</p>
            </div>
            {mode === "camera" && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => startCamera(selectedCameraId)}
                title="Retry Camera"
              >
                <RefreshCw className="size-3" />
              </Button>
            )}
          </div>
        )}

        <DialogFooter className="border-t pt-3">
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
