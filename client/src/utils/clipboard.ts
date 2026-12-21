export async function copyToClipboard(text: string): Promise<{ ok: boolean; error?: string }> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (!copied) {
      return { ok: false, error: 'Clipboard permission denied. Please copy manually.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Clipboard permission denied. Please copy manually.' };
  }
}
