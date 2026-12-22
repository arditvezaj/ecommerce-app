import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Platform } from "react-native";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import { translate } from "@/lib/i18n";

export interface Photo {
  /** Local copy, shown while and after it uploads. */
  uri: string;
  status: "uploading" | "done" | "failed";
  /** What the server gave back; send it on exactly like this. */
  url?: string;
  asset: ImagePicker.ImagePickerAsset;
}

async function upload(asset: ImagePicker.ImagePickerAsset) {
  const form = new FormData();
  if (Platform.OS === "web" && asset.file) form.append("file", asset.file);
  // React Native's multipart file part.
  else form.append("file", { uri: asset.uri, name: asset.fileName ?? "photo.jpg", type: asset.mimeType ?? "image/jpeg" } as unknown as Blob);
  return (await api.uploadImage(form)).url;
}

/** Photos picked for a form. Each one uploads right away, so sending the form is quick. */
export function usePhotos(max: number) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [picking, setPicking] = useState(false);
  const patch = (uri: string, change: Partial<Photo>) => setPhotos((current) => current.map((photo) => (photo.uri === uri ? { ...photo, ...change } : photo)));

  const send = async (asset: ImagePicker.ImagePickerAsset) => {
    patch(asset.uri, { status: "uploading" });
    try {
      patch(asset.uri, { status: "done", url: await upload(asset) });
    } catch (error) {
      patch(asset.uri, { status: "failed" });
      return error;
    }
  };

  const add = async () => {
    const room = max - photos.length;
    if (picking || room <= 0) return;
    setPicking(true);
    try {
      // Re-encoding at a lower quality keeps phone photos under the server's 5 MB.
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: room, quality: 0.5 });
      if (result.canceled) return;
      const known = new Set(photos.map((photo) => photo.uri));
      const assets = result.assets.filter((asset) => !known.has(asset.uri)).slice(0, room);
      setPhotos((current) => [...current, ...assets.map((asset) => ({ uri: asset.uri, status: "uploading" as const, asset }))]);
      void Promise.all(assets.map(send)).then((errors) => {
        const error = errors.find(Boolean);
        if (error) showAlert(translate("photos.failed"), errorMessage(error));
      });
    } catch (error) {
      showAlert(translate("photos.failed"), errorMessage(error));
    } finally {
      setPicking(false);
    }
  };

  return {
    photos,
    max,
    picking,
    add,
    retry: (photo: Photo) => void send(photo.asset),
    remove: (photo: Photo) => setPhotos((current) => current.filter((item) => item.uri !== photo.uri)),
    clear: () => setPhotos([]),
    urls: photos.flatMap((photo) => (photo.url ? [photo.url] : [])),
    /** Don't send the form yet: a photo is still on its way, or failed and needs a retry or removal. */
    busy: photos.some((photo) => photo.status !== "done"),
  };
}
