import { Capacitor, registerPlugin } from '@capacitor/core';

export type FileExportResult = 'saved' | 'cancelled' | 'error';

interface FileBackupPlugin {
  saveTextFile(opts: {
    filename: string;
    mimeType: string;
    content: string;
  }): Promise<{ saved?: boolean; shared?: boolean; cancelled?: boolean; uri?: string }>;
  openTextFile(): Promise<{ cancelled?: boolean; content?: string }>;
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
