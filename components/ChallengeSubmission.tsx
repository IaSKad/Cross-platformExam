import { Image, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ProgressStatusActions from "@/components/ProgressStatusActions";
import type { ChallengeProgressData } from "@/utils/progressData";

type ChallengeSubmissionProps = {
  challengeId: string;
  progress: ChallengeProgressData | null;
  imageUrl: string | null;
  imageError: string;
  disabled?: boolean;
  onImageError: () => void;
  onStatusChanged: () => Promise<void>;
};

export default function ChallengeSubmission({
  challengeId,
  progress,
  imageUrl,
  imageError,
  disabled = false,
  onImageError,
  onStatusChanged,
}: ChallengeSubmissionProps) {
  const status = progress?.status ?? "not_started";
  const savedAnswer = progress?.answer?.trim();

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Ionicons
          name="document-text-outline"
          size={23}
          color="#3155D9"
        />
        <Text style={styles.heading}>Din besvarelse</Text>
      </View>

      {status === "not_started" ? (
        <Text style={styles.muted}>
          Start utfordringen for å legge til bilde og svar.
        </Text>
      ) : (
        <>
          <Text style={styles.muted}>
            {status === "completed"
              ? "Besvarelsen er fullført."
              : "Besvarelsen er et utkast frem til fullføring."}
          </Text>

          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.image}
              resizeMode="contain"
              accessibilityLabel="Ditt lagrede bevisbilde"
              onError={onImageError}
            />
          ) : !imageError ? (
            <Text style={styles.muted}>
              Ingen bevisbilder lagret ennå.
            </Text>
          ) : null}

          {imageError ? (
            <Text style={styles.error} accessibilityRole="alert">
              {imageError}
            </Text>
          ) : null}

          <Text style={styles.label}>Ditt svar</Text>
          <Text style={styles.body}>
            {savedAnswer || "Du har ikke lagret et svar ennå."}
          </Text>
        </>
      )}

      {/* remains mounted so reset and cleanup messages stay visible */}
      <ProgressStatusActions
        challengeId={challengeId}
        completed={status === "completed"}
        disabled={disabled}
        onStatusChanged={onStatusChanged}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  heading: {
    color: "#202020",
    fontSize: 20,
    fontWeight: "700",
  },
  label: {
    color: "#202020",
    fontSize: 16,
    fontWeight: "600",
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
  image: {
    width: "100%",
    height: 280,
    borderRadius: 10,
    backgroundColor: "#EDE8DC",
  },
  error: {
    color: "#B91C1C",
    fontSize: 15,
    lineHeight: 22,
  },
});