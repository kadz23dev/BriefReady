export interface LoadedLogo {
  dataUrl: string;
  uint8Array: Uint8Array;
  width: number;
  height: number;
}

let cachedLogo: LoadedLogo | null = null;

/**
 * Loads the official transparent BriefReady PNG logo once and caches it
 * for DOCX and PDF export.
 */
export async function loadBriefReadyLogo(): Promise<LoadedLogo> {
  if (cachedLogo) return cachedLogo;

  const response = await fetch('/assets/briefready-logo.png');
  if (!response.ok) {
    throw new Error('Could not load BriefReady logo asset.');
  }

  const blob = await response.blob();
  const arrayBuffer = await blob.arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read logo data URL.'));
    reader.readAsDataURL(blob);
  });

  const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 1200, height: img.naturalHeight || 360 });
    img.onerror = () => reject(new Error('Failed to decode BriefReady logo dimensions.'));
    img.src = dataUrl;
  });

  cachedLogo = {
    dataUrl,
    uint8Array,
    width: dimensions.width,
    height: dimensions.height,
  };

  return cachedLogo;
}
