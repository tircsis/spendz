import { Capacitor, registerPlugin } from '@capacitor/core';

export type FileExportResult = 'saved' | 'cancelled' | 'error';

interface FileBackupPlugin {
  saveTextFile(opts: {
    filename: string;
    mimeType: string;
    content: string;
  }): Promise<{ saved?: boolean; shared?: boolean; cancelled?: boolean; uri?: string }>;
  openTextFile(): Promise<{ cancelled?: boolean; content?: string }>;
  printHtmlReport(opts: {
    html: string;
    title: string;
  }): Promise<{ printed?: boolean }>;
}

const FileBackup = registerPlugin<FileBackupPlugin>('FileBackup');

export async function exportTextFile(opts: {
  filename: string;
  mimeType: string;
  content: string;
}): Promise<FileExportResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await FileBackup.saveTextFile(opts);
      if (res?.saved) return 'saved';
      if (res?.cancelled) return 'cancelled';
      return 'error';
    } catch {
      return 'error';
    }
  }

  try {
    const blob = new Blob([opts.content], { type: opts.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = opts.filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return 'saved';
  } catch {
    return 'error';
  }
}

export async function pickBackupTextFile(): Promise<{
  cancelled: boolean;
  content?: string;
} | null> {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }
  const res = await FileBackup.openTextFile();
  return {
    cancelled: Boolean(res?.cancelled),
    content: res?.content,
  };
}

export async function printHtmlReport(html: string, title: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await FileBackup.printHtmlReport({ html, title });
      return Boolean(res?.printed);
    } catch {
      return false;
    }
  }

  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.srcdoc = html;
    document.body.appendChild(iframe);
    await new Promise<void>((resolve) => {
      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          // ignore print errors in headless environments
        }
        window.setTimeout(() => {
          iframe.remove();
          resolve();
        }, 1000);
      };
    });
    return true;
  } catch {
    return false;
  }
}
