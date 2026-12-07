import type { Timestamp } from "firebase/firestore";
import type { ChallengeLocation } from "@/utils/challengesData";

export type ChallengeStatus =
  | "not_started"
  | "in_progress"
  | "completed";

export interface ChallengeProgressData {
  challengeId: string;
  status: ChallengeStatus;
  startedAt: Timestamp;

  // evidence saved while the challenge is in progress
  answer?: string;
  imagePath?: string;
  updatedAt?: Timestamp;

  // position and timestamp recorded when the challenge is completed
  verifiedLocation?: ChallengeLocation;
  locationSource?: "gps" | "mock";
  distanceMeters?: number;
  completedAt?: Timestamp;
}

export const statusLabels: Record<ChallengeStatus, string> = {
  not_started: "Ikke startet",
  in_progress: "Pågår",
  completed: "Fullført",
};