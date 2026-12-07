import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "@/firebaseConfig";
import type { ChallengeProgressData } from "@/utils/progressData";
import { getChallengeById } from "@/api/challengeApi";
import {
  deleteMyEvidenceImage,
  getImageUrl,
} from "@/api/imageApi";
import {
  getDistanceMeters,
  type CheckedLocation,
} from "@/utils/locationUtils";

// builds a progress reference for the authenticated user only
function getMyProgressReference(challengeId: string) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  if (!challengeId || challengeId.includes("/")) {
    throw new Error("Utfordringens ID er ugyldig.");
  }

  return doc(
    db,
    "users",
    user.uid,
    "progress",
    challengeId
  );
}

// loads progress belonging to the authenticated user
export async function getMyProgress(): Promise<
  Record<string, ChallengeProgressData>
> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  const reference = collection(db, "users", user.uid, "progress");
  const snapshot = await getDocs(reference);

  const progress: Record<string, ChallengeProgressData> = {};

  snapshot.docs.forEach((document) => {
    progress[document.id] = {
      ...document.data(),
      challengeId: document.id,
    } as ChallengeProgressData;
  });

  return progress;
}

// creates progress the first time a user starts a challenge
export async function startChallenge(
  challengeId: string
): Promise<void> {
  const progressReference = getMyProgressReference(challengeId);
  const challengeReference = doc(db, "challenges", challengeId);

  const challengeSnapshot = await getDoc(challengeReference);

  if (!challengeSnapshot.exists()) {
    throw new Error("Utfordringen finnes ikke lenger.");
  }

  const progressSnapshot = await getDoc(progressReference);

  // existing progress must not be overwritten when opening the screen
  if (progressSnapshot.exists()) return;

  await setDoc(progressReference, {
    challengeId,
    status: "in_progress",
    startedAt: serverTimestamp(),
  });
}

// loads personal progress for one challenge
export async function getMyChallengeProgress(
  challengeId: string
): Promise<ChallengeProgressData | null> {
  const reference = getMyProgressReference(challengeId);
  const snapshot = await getDoc(reference);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    ...snapshot.data(),
    challengeId: snapshot.id,
  } as ChallengeProgressData;
}

// updates only the supplied draft fields
export async function saveChallengeDraft(
  challengeId: string,
  draft: { answer?: string; imagePath?: string }
): Promise<void> {
  const reference = getMyProgressReference(challengeId);
  const user = auth.currentUser!;

  if (draft.answer !== undefined && draft.answer.length > 5000) {
    throw new Error("Svaret kan være maksimalt 5000 tegn.");
  }

  const expectedImagePath =
    `users/${user.uid}/challenges/${challengeId}/evidence`;

  if (
    draft.imagePath !== undefined &&
    draft.imagePath !== expectedImagePath
  ) {
    throw new Error("Bildestien er ugyldig.");
  }

  // explicit fields prevent undefined values reaching firestore
  const fields: { answer?: string; imagePath?: string } = {};

  if (draft.answer !== undefined) {
    fields.answer = draft.answer.trim();
  }

  if (draft.imagePath !== undefined) {
    fields.imagePath = draft.imagePath;
  }

  const snapshot = await getDoc(reference);

  if (!snapshot.exists()) {
    throw new Error("Start utfordringen før du lagrer.");
  }

  if (snapshot.data().status !== "in_progress") {
    throw new Error("Utfordringen kan ikke endres nå.");
  }

  await updateDoc(reference, {
    ...fields,
    updatedAt: serverTimestamp(),
  });
}

// validates saved evidence and position before completion
export async function completeChallenge(
  challengeId: string,
  location: CheckedLocation
): Promise<void> {
  const progressReference = getMyProgressReference(challengeId);
  const user = auth.currentUser!;

  const coordinates = {
    latitude: location.latitude,
    longitude: location.longitude,
  };

  if (
    !Number.isFinite(coordinates.latitude) ||
    coordinates.latitude < -90 ||
    coordinates.latitude > 90 ||
    !Number.isFinite(coordinates.longitude) ||
    coordinates.longitude < -180 ||
    coordinates.longitude > 180 ||
    (location.source !== "gps" && location.source !== "mock")
  ) {
    throw new Error(
      "Kontroller posisjonen på nytt før du fullfører."
    );
  }

  const [challenge, snapshot] = await Promise.all([
    getChallengeById(challengeId),
    getDoc(progressReference),
  ]);

  if (!challenge || !snapshot.exists()) {
    throw new Error("Fant ikke utfordringen eller progresjonen.");
  }

  const progress = snapshot.data();

  if (progress.status === "completed") {
    return;
  }

  if (progress.status !== "in_progress") {
    throw new Error("Start utfordringen før du fullfører.");
  }

  if (
    typeof progress.answer !== "string" ||
    !progress.answer.trim()
  ) {
    throw new Error("Lagre et svar før du fullfører.");
  }

  if (progress.answer.length > 5000) {
    throw new Error("Svaret kan være maksimalt 5000 tegn.");
  }

  const expectedImagePath =
    `users/${user.uid}/challenges/${challengeId}/evidence`;

  if (progress.imagePath !== expectedImagePath) {
    throw new Error("Lagre et bilde før du fullfører.");
  }

  const target = challenge.targetLocation;

  if (
    !target ||
    !Number.isFinite(target.latitude) ||
    target.latitude < -90 ||
    target.latitude > 90 ||
    !Number.isFinite(target.longitude) ||
    target.longitude < -180 ||
    target.longitude > 180 ||
    !Number.isFinite(challenge.radiusMeters) ||
    challenge.radiusMeters <= 0
  ) {
    throw new Error(
      "Utfordringen har ugyldig målposisjon eller radius."
    );
  }

  const distanceMeters = getDistanceMeters(target, coordinates);

  if (
    !Number.isFinite(distanceMeters) ||
    distanceMeters > challenge.radiusMeters
  ) {
    throw new Error("Posisjonen er utenfor tillatt radius.");
  }

  await getImageUrl(expectedImagePath);

  await updateDoc(progressReference, {
    status: "completed",
    verifiedLocation: coordinates,
    locationSource: location.source,
    distanceMeters,
    completedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// reopens a completed challenge while preserving the saved answer and image
export async function reopenChallenge(
  challengeId: string
): Promise<void> {
  const reference = getMyProgressReference(challengeId);

  const [challenge, snapshot] = await Promise.all([
    getChallengeById(challengeId),
    getDoc(reference),
  ]);

  if (!challenge || !snapshot.exists()) {
    throw new Error("Fant ikke utfordringen eller progresjonen.");
  }

  if (snapshot.data().status !== "completed") {
    throw new Error("Utfordringen er ikke fullført.");
  }

  // a new completion requires a fresh location verification
  await updateDoc(reference, {
    status: "in_progress",
    completedAt: deleteField(),
    verifiedLocation: deleteField(),
    locationSource: deleteField(),
    distanceMeters: deleteField(),
    updatedAt: serverTimestamp(),
  });
}

// missing progress represents "not started" throughout the app
export async function resetChallengeProgress(
  challengeId: string
): Promise<{ imageDeleted: boolean }> {
  const reference = getMyProgressReference(challengeId);

  // firestore and Storage cannot be deleted in one atomic operation
  await deleteDoc(reference);

  try {
    await deleteMyEvidenceImage(challengeId);

    return { imageDeleted: true };
  } catch {
    // the status is reset, but the UI must offer another image cleanup attempt
    return { imageDeleted: false };
  }
}