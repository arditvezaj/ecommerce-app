import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export interface AppFile {
  name: string;
  mimeType: string;
  data: ArrayBuffer | string;
}

/** Writes to the app's private cache, replacing an earlier copy. */
async function toCache({ name, data }: AppFile) {
  const file = new File(Paths.cache, name.replace(/[^\w.-]+/g, "-"));
  if (file.exists) file.delete();
  file.create();
  await file.write(typeof data === "string" ? data : new Uint8Array(data));
  return file;
}

/** Hands the file to another app or to Files through the share sheet. */
export async function shareFile(input: AppFile) {
  const file = await toCache(input);
  await Sharing.shareAsync(file.uri, { mimeType: input.mimeType, dialogTitle: input.name });
}

/** Opens the file in the system viewer (Quick Look on iOS, a PDF app on Android), or shares it if there is none. */
export async function openFile(input: AppFile) {
  const file = await toCache(input);
  try {
    await file.preview({ title: input.name, mimeType: input.mimeType });
  } catch {
    await Sharing.shareAsync(file.uri, { mimeType: input.mimeType, dialogTitle: input.name });
  }
}
