import type { Timestamp } from "firebase/firestore";

export interface ChallengeLocation {
  latitude: number;
  longitude: number;
}

export interface Like {
  uid: string;
  name: string;
}

export interface NewChallengeData {
  title: string;
  description: string;
  question: string;
  targetLocation: ChallengeLocation;
  radiusMeters: number;
}

export interface ChallengeData extends NewChallengeData {
  id: string;
  authorId: string;
  authorName: string;
  createdAt?: Timestamp;
  likes?: Like[];

  // IDs of separate comment documents, following Session 6
  comments?: string[];
}

export interface CommentData {
  authorId: string;
  authorName: string;
  comment: string;
  challengeId: string;
  createdAt?: Timestamp;
}

// same wrapper structure as CommentObject in Session 6
export interface CommentObject {
  id: string;
  comment: CommentData;
}