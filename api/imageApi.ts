import { FirebaseError } from "firebase/app";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";
import { auth, storage } from "@/firebaseConfig";

// native Blobs may lack a useful MIME type, so fall back to the URI.
function getImageContentType(blob: Blob, uri: string): string {
  if (blob.type.startsWith("image/")) {
    return blob.type;
  }

  // browser camera images may include the type in a data URI
  const dataType = uri.match(/^data:(image\/[^;,]+)[;,]/i);

  if (dataType) {
    return dataType[1].toLowerCase();
  }

  const path = uri.split(/[?#]/)[0];
  const extension = path.split(".").pop()?.toLowerCase();

  // infer the type when Blob metadata is missing.
  switch (extension) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "heic":
      return "image/heic";
    case "heif":
      return "image/heif";
    case "avif":
      return "image/avif";
    default:
      throw new Error(
        "Kunne ikke identifisere bildetypen. Prøv et JPEG- eller PNG-bilde."
      );
  }
}

export async function uploadImage(
  challengeId: string,
  localUri: string
): Promise<string> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  if (!challengeId || challengeId.includes("/")) {
    throw new Error("Utfordringens ID er ugyldig.");
  }

  // same URI-to-Blob upload pattern as the demo
  const response = await fetch(localUri);
  const blob = await response.blob();

  if (!blob.size) {
    throw new Error("Bildet er tomt. Velg et annet bilde.");
  }

  if (blob.size > 5 * 1024 * 1024) {
    throw new Error(
      "Bildet er for stort. Maksimal størrelse er 5 MB."
    );
  }

  const contentType = getImageContentType(blob, localUri);

  // one image per user and challenge
  const imagePath =
    `users/${user.uid}/challenges/${challengeId}/evidence`;

  await uploadBytes(ref(storage, imagePath), blob, {
    contentType,
  });

  return imagePath;
}

// resolves the saved path into a URL for displaying the image
export async function getImageUrl(
  imagePath: string
): Promise<string> {
  return getDownloadURL(ref(storage, imagePath));
}

// the path is built from the authenticated user, never supplied by a form
export async function deleteMyEvidenceImage(
  challengeId: string
): Promise<void> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  if (!challengeId || challengeId.includes("/")) {
    throw new Error("Utfordringens ID er ugyldig.");
  }

  const imagePath =
    `users/${user.uid}/challenges/${challengeId}/evidence`;

  try {
    await deleteObject(ref(storage, imagePath));
  } catch (error) {
    // resetting is also valid when no image exists
    if (
      error instanceof FirebaseError &&
      error.code === "storage/object-not-found"
    ) {
      return;
    }

    throw error;
  }
}