import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "@/firebaseConfig";
import type {
  CommentData,
  CommentObject,
} from "@/utils/challengesData";

// stores a comment and links its ID to the challenge.
export async function addComment(
  challengeId: string,
  text: string
): Promise<string> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  if (!challengeId || challengeId.includes("/")) {
    throw new Error("Utfordringens ID er ugyldig.");
  }

  const comment = text.trim();

  if (!comment || comment.length > 1000) {
    throw new Error(
      "Kommentaren må inneholde mellom 1 og 1000 tegn."
    );
  }

  const challengeReference = doc(db, "challenges", challengeId);
  const challengeSnapshot = await getDoc(challengeReference);

  if (!challengeSnapshot.exists()) {
    throw new Error("Utfordringen finnes ikke lenger.");
  }

  // author information comes from firebase, not from the input field
  const commentReference = await addDoc(
    collection(db, "comments"),
    {
      authorId: user.uid,
      authorName: user.displayName || "Bruker",
      comment,
      challengeId,
      createdAt: serverTimestamp(),
    }
  );

  await updateDoc(challengeReference, {
    comments: arrayUnion(commentReference.id),
  });

  return commentReference.id;
}

// fetches separate comment documents using the IDs on the challenge
export async function getCommentsByIds(
  ids: string[]
): Promise<CommentObject[]> {
  const results: CommentObject[] = [];

  for (const id of ids) {
    const snapshot = await getDoc(doc(db, "comments", id));

    if (snapshot.exists()) {
      results.push({
        id: snapshot.id,
        comment: snapshot.data() as CommentData,
      });
    }
  }

  return results;
}

// deletes an owned comment and removes its ID from the challenge
export async function deleteComment(
  commentId: string
): Promise<void> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  if (!commentId || commentId.includes("/")) {
    throw new Error("Kommentarens ID er ugyldig.");
  }

  const commentReference = doc(db, "comments", commentId);
  const snapshot = await getDoc(commentReference);

  if (!snapshot.exists()) {
    throw new Error("Kommentaren finnes ikke lenger.");
  }

  const comment = snapshot.data() as CommentData;

  if (comment.authorId !== user.uid) {
    throw new Error("Du kan bare slette dine egne kommentarer.");
  }

  const challengeReference = doc(
    db,
    "challenges",
    comment.challengeId
  );

  // both changes succeed together, preventing a partial deletion
  const batch = writeBatch(db);

  batch.update(challengeReference, {
    comments: arrayRemove(commentId),
  });

  batch.delete(commentReference);

  await batch.commit();
}