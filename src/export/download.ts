/**
 * Download boundary. Injectable, so tests can force a failure and confirm the
 * displayed result is untouched (state `exportError`).
 */
export interface ExportFile {
  readonly name: string;
  readonly mime: 'application/json' | 'text/csv';
  readonly content: string;
}

export type Downloader = (file: ExportFile) => void;

export const browserDownloader: Downloader = (file) => {
  const blob = new Blob([file.content], { type: `${file.mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.rel = 'noopener';
  a.hidden = true;
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
