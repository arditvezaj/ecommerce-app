import type { AppFile } from "./files";

/** Browsers download the file. */
export async function shareFile({ name, mimeType, data }: AppFile) {
  const url = URL.createObjectURL(new Blob([data], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const openFile = shareFile;
