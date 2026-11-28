interface ExtendedMediaTrackCapabilities extends MediaTrackCapabilities {
  focusMode?: string[];
  zoom?: { min: number; max: number; step?: number };
}

interface ExtendedMediaTrackConstraintSet extends MediaTrackConstraintSet {
  focusMode?: string;
  zoom?: number;
}

export class QrCodeManager {
  private _qrCodeDisplayElementId: string;
  private _qrScannerElementId: string;
  private _qrCodeDisplayElement: HTMLElement | null;
  private _qrCodeScannerElement: HTMLElement | null;

  constructor(parentElement: HTMLElement) {
    parentElement.innerHTML = `
      <div id="qr-code" style="display: none; margin: 10pt; margin-bottom: 10pt; border: 3pt solid white"></div>
      <br>
      <div id="qr-scanner" style="display: none; min-width: 260px; margin: 10pt;"></div>`;
    this._qrCodeDisplayElementId = "qr-code";
    this._qrScannerElementId = "qr-scanner";
    this._qrCodeDisplayElement = document.getElementById(this._qrCodeDisplayElementId);
    this._qrCodeScannerElement = document.getElementById(this._qrScannerElementId);
  }

  async scanQrCode(qrCodeScannedCallback: (message: string) => void | Promise<void>): Promise<void> {
    const scanner = new Html5Qrcode(this._qrScannerElementId);
    if (this._qrCodeScannerElement) {
      this._qrCodeScannerElement.style.display = "block";
    }

    // 1. First argument: EXACTLY 1 key
    const cameraConfig = { facingMode: "environment" };

    // 2. Second argument: scan config + videoConstraints for resolution & focus
    const scanConfig = {
      fps: 15,
      qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
        const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
        const edge = Math.floor(minEdge * 0.7);
        return { width: edge, height: edge };
      },
      videoConstraints: {
        facingMode: "environment",
        width: { ideal: 1280 },
        height: { ideal: 720 },
        advanced: [{ focusMode: "continuous" } as ExtendedMediaTrackConstraintSet]
      }
    };

    await scanner.start(
      cameraConfig,
      scanConfig,
      async (message: string) => {
        await qrCodeScannedCallback(message);
        await scanner.stop();
      },
      (_errorMessage: string) => {
        // Ignore frame parse errors
      }
    );

    // 3. Optional: enforce focus & zoom via the stream track
    await this._applyCameraCapabilities(this._qrScannerElementId);
  }

  private async _applyCameraCapabilities(elementId: string): Promise<void> {
    const video = document.querySelector<HTMLVideoElement>(`#${elementId} video`);
    if (!video || !video.srcObject || !(video.srcObject instanceof MediaStream)) return;

    const [track] = video.srcObject.getVideoTracks();
    if (!track || typeof track.getCapabilities !== "function") return;

    const capabilities = track.getCapabilities() as ExtendedMediaTrackCapabilities;
    const constraintsToApply: ExtendedMediaTrackConstraintSet = {};

    // Enforce continuous autofocus (especially Android Chrome)
    if (capabilities.focusMode && capabilities.focusMode.includes("continuous")) {
      constraintsToApply.focusMode = "continuous";
    }

    // Apply slight zoom if macro focus fails on modern phones
    if (capabilities.zoom && capabilities.zoom.min !== undefined) {
      const targetZoom = Math.min(1.5, capabilities.zoom.max);
      if (targetZoom > capabilities.zoom.min) {
        constraintsToApply.zoom = targetZoom;
      }
    }

    if (Object.keys(constraintsToApply).length > 0) {
      try {
        await track.applyConstraints({ advanced: [constraintsToApply] });
      } catch (err) {
        console.warn("Kon geavanceerde camera constraints niet toepassen:", err);
      }
    }
  }

  hideQrScanner(): void {
    if (this._qrCodeScannerElement) {
      this._qrCodeScannerElement.style.display = "none";
    }
  }

  displayQrCode(message: string): void {
    if (!this._qrCodeDisplayElement) return;
    this._qrCodeDisplayElement.innerHTML = "";
    new QRCode(this._qrCodeDisplayElement, {
      text: message,
      width: 256,
      height: 256,
      correctLevel: QRCode.CorrectLevel.M
    });
    this._qrCodeDisplayElement.style.display = "block";
  }

  hideQrCode(): void {
    if (this._qrCodeDisplayElement) {
      this._qrCodeDisplayElement.style.display = "none";
    }
  }
}
