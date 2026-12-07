import { useCallback, useState } from "react";
import {
  Link,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ActionButton from "@/components/ActionButton";
import ChallengeManagement from "@/components/ChallengeManagement";
import ChallengeSubmission from "@/components/ChallengeSubmission";
import CommentSection from "@/components/CommentSection";
import { useAuth } from "@/context/AuthContext";
import { getImageUrl } from "@/api/imageApi";
import {
  getChallengeById,
  toggleLike,
} from "@/api/challengeApi";
import {
  getMyChallengeProgress,
  startChallenge,
} from "@/api/progressApi";
import type {
  ChallengeData,
  Like,
  NewChallengeData,
} from "@/utils/challengesData";
import {
  statusLabels,
  type ChallengeProgressData,
} from "@/utils/progressData";

export default function ChallengeDetailsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{
    id?: string | string[];
  }>();
  const challengeId = Array.isArray(id) ? id[0] : id;

  const [challenge, setChallenge] =
    useState<ChallengeData | null>(null);
  const [progress, setProgress] =
    useState<ChallengeProgressData | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const [liking, setLiking] = useState(false);
  const [likeError, setLikeError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const busy = starting || liking || deleting;

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadData() {
        setLoading(true);
        setError("");
        setStartError("");
        setLikeError("");
        setImageError("");
        setImageUrl(null);
        setChallenge(null);
        setProgress(null);

        try {
          if (!challengeId) {
            throw new Error("Missing challenge ID.");
          }

          const [challengeData, progressData] = await Promise.all([
            getChallengeById(challengeId),
            getMyChallengeProgress(challengeId),
          ]);

          if (!active) return;

          setChallenge(challengeData);
          setProgress(progressData);

          if (challengeData && progressData?.imagePath) {
            try {
              const url = await getImageUrl(progressData.imagePath);

              if (active) setImageUrl(url);
            } catch {
              if (active) {
                setImageError("Kunne ikke hente det lagrede bildet.");
              }
            }
          }
        } catch {
          if (active) {
            setError("Kunne ikke hente utfordringen. Prøv igjen.");
          }
        } finally {
          if (active) setLoading(false);
        }
      }

      void loadData();

      // ignore results received after leaving the screen
      return () => {
        active = false;
      };
    }, [challengeId, retryCount, user?.uid])
  );

  async function handleLike() {
    if (!challenge || !user || busy) return;

    setLiking(true);
    setLikeError("");

    const currentId = challenge.id;
    const previousLikes = challenge.likes ?? [];
    const existingLike = previousLikes.find(
      (like) => like.uid === user.uid
    );

    // firestore removal requires the exact stored object
    const like: Like = existingLike ?? {
      uid: user.uid,
      name: user.displayName || "Bruker",
    };

    const nextLikes = existingLike
      ? previousLikes.filter((item) => item.uid !== user.uid)
      : [...previousLikes, like];

    setChallenge((current) =>
      current?.id === currentId
        ? { ...current, likes: nextLikes }
        : current
    );

    try {
      await toggleLike(currentId, like, Boolean(existingLike));
    } catch {
      setChallenge((current) =>
        current?.id === currentId
          ? { ...current, likes: previousLikes }
          : current
      );
      setLikeError("Kunne ikke lagre liken. Prøv igjen.");
    } finally {
      setLiking(false);
    }
  }

  async function handleCommentAdded() {
    if (!challenge) {
      throw new Error("Fant ikke utfordringen.");
    }

    const updatedChallenge = await getChallengeById(challenge.id);

    if (!updatedChallenge) {
      throw new Error("Utfordringen finnes ikke lenger.");
    }

    setChallenge((current) =>
      current?.id === updatedChallenge.id
        ? { ...current, comments: updatedChallenge.comments ?? [] }
        : current
    );
  }

  async function handleStatusChanged() {
    if (!challenge) {
      throw new Error("Fant ikke utfordringen.");
    }

    const updatedProgress =
      await getMyChallengeProgress(challenge.id);

    setProgress(updatedProgress);
    setStartError("");

    if (!updatedProgress?.imagePath) {
      setImageUrl(null);
      setImageError("");
    }
  }

  function handleUpdated(values: NewChallengeData) {
    setChallenge((current) =>
      current ? { ...current, ...values } : current
    );
  }

  async function handleStart() {
    if (!challenge || busy) return;

    setStarting(true);
    setStartError("");

    try {
      await startChallenge(challenge.id);
    } catch {
      setStartError("Kunne ikke starte utfordringen. Prøv igjen.");
      setStarting(false);
      return;
    }

    setStarting(false);
    router.push({
      pathname: "/resolveChallenge/[id]",
      params: { id: challenge.id },
    });
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3155D9" />
        <Text style={styles.body}>Henter utfordringen …</Text>
      </View>
    );
  }

  if (error || !challenge) {
    return (
      <View style={styles.center}>
        <Text
          style={error ? styles.error : styles.body}
          accessibilityRole={error ? "alert" : undefined}
        >
          {error || "Utfordringen finnes ikke lenger."}
        </Text>

        {error ? (
          <ActionButton
            title="Prøv igjen"
            onPress={() => setRetryCount((count) => count + 1)}
          />
        ) : null}

        <Link href="/" style={styles.link}>
          Til utfordringene
        </Link>
      </View>
    );
  }

  const status = progress?.status ?? "not_started";
  const likes = challenge.likes ?? [];
  const likedByMe = likes.some((like) => like.uid === user?.uid);

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: "Utfordringsdetaljer",
          headerStyle: { backgroundColor: "#F7F3E8" },
          headerTintColor: "#202020",
          headerShadowVisible: false,
        }}
      />

      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >

        

        <ChallengeManagement
          key={challenge.id}
          challenge={challenge}
          disabled={starting || liking}
          onUpdated={handleUpdated}
          onDeleted={() => router.replace("/")}
          onDeletingChange={setDeleting}
        />

        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusBadge,
              status === "in_progress" && styles.activeStatusBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                status === "in_progress" && styles.activeStatusText,
              ]}
            >
              {statusLabels[status]}
            </Text>
          </View>
        </View>

        <Text style={styles.description}>
          {challenge.description}
        </Text>
        <Text style={styles.muted}>
          Opprettet av {challenge.authorName}
        </Text>

        <View style={styles.panel}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="help-circle-outline"
              size={23}
              color="#3155D9"
            />
            <Text style={styles.heading}>Spørsmål</Text>
          </View>
          <Text style={styles.body}>{challenge.question}</Text>
        </View>

        <View style={styles.panel}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="location-outline"
              size={23}
              color="#3155D9"
            />
            <Text style={styles.heading}>Sted og krav</Text>
          </View>
          <Text style={styles.body}>
            Breddegrad: {challenge.targetLocation.latitude}
          </Text>
          <Text style={styles.body}>
            Lengdegrad: {challenge.targetLocation.longitude}
          </Text>
          <Text style={styles.body}>
            Tillatt radius: {challenge.radiusMeters} meter
          </Text>
          <Text style={styles.muted}>
            For å fullføre må du bekrefte en posisjon innenfor
            radiusen, legge ved et bilde og svare på spørsmålet.
          </Text>
        </View>

        {startError ? (
          <Text style={styles.error} accessibilityRole="alert">
            {startError}
          </Text>
        ) : null}

        {status !== "completed" ? (
          <ActionButton
            title={
              starting
                ? "Åpner …"
                : status === "not_started"
                  ? "Start utfordring"
                  : "Fortsett utfordring"
            }
            disabled={busy}
            onPress={handleStart}
          />
        ) : null}

        <ChallengeSubmission
          challengeId={challenge.id}
          progress={progress}
          imageUrl={imageUrl}
          imageError={imageError}
          disabled={busy}
          onImageError={() =>
            setImageError("Kunne ikke vise det lagrede bildet.")
          }
          onStatusChanged={handleStatusChanged}
        />

        <View style={styles.socialSection}>
          <Pressable
            style={[
              styles.likeButton,
              likedByMe && styles.selectedLikeButton,
              (busy || !user) && styles.disabledButton,
            ]}
            accessibilityRole="button"
            accessibilityLabel={likedByMe ? "Fjern like" : "Like"}
            accessibilityState={{
              disabled: busy || !user,
              selected: likedByMe,
            }}
            disabled={busy || !user}
            onPress={handleLike}
          >
            <Ionicons
              name={likedByMe ? "heart" : "heart-outline"}
              size={23}
              color="#3155D9"
            />
            <Text style={styles.likeText}>
              {liking
                ? "Lagrer …"
                : likedByMe
                  ? "Likt"
                  : "Lik utfordringen"}
            </Text>
            <Text style={styles.likeText}>{likes.length}</Text>
          </Pressable>

          {likes.length > 0 ? (
            <Text style={styles.muted}>
              Likt av {likes.map((like) => like.name).join(", ")}
            </Text>
          ) : null}

          {likeError ? (
            <Text style={styles.error} accessibilityRole="alert">
              {likeError}
            </Text>
          ) : null}
        </View>

        <View style={styles.commentsSection}>
          <CommentSection
            key={challenge.id}
            challengeId={challenge.id}
            commentIds={challenge.comments ?? []}
            onCommentAdded={handleCommentAdded}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F3E8",
  },
  container: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 960,
    alignSelf: "center",
    padding: 24,
    gap: 20,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    padding: 24,
    gap: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F7F3E8",
  },
  statusRow: {
    flexDirection: "row",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#20202080",
    borderRadius: 8,
  },
  activeStatusBadge: {
    borderColor: "#3155D9",
    backgroundColor: "#3155D9",
  },
  statusText: {
    color: "#202020",
    fontSize: 14,
    fontWeight: "600",
  },
  activeStatusText: {
    color: "#fff",
  },
  description: {
    color: "#202020",
    fontSize: 17,
    lineHeight: 26,
  },
  panel: {
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  heading: {
    color: "#202020",
    fontSize: 20,
    fontWeight: "700",
  },
  body: {
    color: "#202020",
    fontSize: 16,
    lineHeight: 24,
  },
  muted: {
    color: "#595650",
    fontSize: 14,
    lineHeight: 22,
  },
  socialSection: {
    gap: 12,
  },
  likeButton: {
    minHeight: 48,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#3155D9",
    borderRadius: 10,
  },
  selectedLikeButton: {
    backgroundColor: "#E2E8FF",
  },
  likeText: {
    color: "#3155D9",
    fontSize: 15,
    fontWeight: "600",
  },
  disabledButton: {
    opacity: 0.45,
  },
  commentsSection: {
    borderTopWidth: 1,
    borderTopColor: "#20202030",
    paddingTop: 24,
  },
  link: {
    color: "#3155D9",
    fontSize: 16,
  },
  error: {
    color: "#B91C1C",
    fontSize: 15,
    lineHeight: 22,
  },
});