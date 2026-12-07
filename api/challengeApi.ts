import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  deleteDoc,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "@/firebaseConfig";
import type {
  ChallengeData,
  NewChallengeData,
  Like,
} from "@/utils/challengesData";

// shared validation for creating and editing challenges
function validateChallenge(
  data: NewChallengeData
): NewChallengeData {
  const title = data.title.trim();
  const description = data.description.trim();
  const question = data.question.trim();
  const { latitude, longitude } = data.targetLocation;

  if (!title || !description || !question) {
    throw new Error("Fyll inn tittel, beskrivelse og spørsmål.");
  }

  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    throw new Error("Breddegrad må være mellom -90 og 90.");
  }

  if (
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Lengdegrad må være mellom -180 og 180.");
  }

  if (
    !Number.isFinite(data.radiusMeters) ||
    data.radiusMeters <= 0
  ) {
    throw new Error("Radius må være et positivt tall.");
  }

  return {
    title,
    description,
    question,
    targetLocation: { latitude, longitude },
    radiusMeters: data.radiusMeters,
  };
}

// loads all challenges for the overview
export async function getAllChallenges(): Promise<ChallengeData[]> {
  const snapshot = await getDocs(collection(db, "challenges"));

  return snapshot.docs.map((document) => {
    return {
      ...document.data(),
      id: document.id,
    } as ChallengeData;
  });
}

// loads one challenge by document ID
export async function getChallengeById(
  id: string
): Promise<ChallengeData | null> {
  const reference = doc(db, "challenges", id);
  const snapshot = await getDoc(reference);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    ...snapshot.data(),
    id: snapshot.id,
  } as ChallengeData;
}

// saves a challenge with author information from firebase
export async function createChallenge(
  data: NewChallengeData
): Promise<string> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  const values = validateChallenge(data);

  const reference = await addDoc(collection(db, "challenges"), {
    ...values,
    likes: [],
    comments: [],
    authorId: user.uid,
    authorName: user.displayName || "Bruker",
    createdAt: serverTimestamp(),
  });

  return reference.id;
}

// checks ownership before editing or deleting
async function getOwnedChallengeReference(challengeId: string) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  if (!challengeId || challengeId.includes("/")) {
    throw new Error("Utfordringens ID er ugyldig.");
  }

  const reference = doc(db, "challenges", challengeId);
  const snapshot = await getDoc(reference);

  if (!snapshot.exists()) {
    throw new Error("Utfordringen finnes ikke lenger.");
  }

  if (snapshot.data().authorId !== user.uid) {
    throw new Error(
      "Du kan bare endre eller slette dine egne utfordringer."
    );
  }

  return reference;
}

// updates editable fields without replacing likes or commentss
export async function updateChallenge(
  challengeId: string,
  data: NewChallengeData
): Promise<void> {
  const values = validateChallenge(data);
  const reference = await getOwnedChallengeReference(challengeId);

  await updateDoc(reference, {
    title: values.title,
    description: values.description,
    question: values.question,
    targetLocation: values.targetLocation,
    radiusMeters: values.radiusMeters,
  });
}

// deletes the shared challenge; related documents and files remain
export async function deleteChallenge(
  challengeId: string
): Promise<void> {
  const reference = await getOwnedChallengeReference(challengeId);

  await deleteDoc(reference);
}

// uses the demos arrayUnion/arrayRemove pattern
export async function toggleLike(
  challengeId: string,
  like: Like,
  liked: boolean
): Promise<void> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  if (like.uid !== user.uid) {
    throw new Error("Du kan bare endre din egen like.");
  }

  const reference = doc(db, "challenges", challengeId);

  await updateDoc(reference, {
    // removal requires the exact object stored in firestore
    likes: liked ? arrayRemove(like) : arrayUnion(like),
  });
}