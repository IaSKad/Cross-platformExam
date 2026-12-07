import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Button,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import SubmissionForm, {
  type SubmissionFormValues,
} from "@/components/SubmissionForm";
import LocationVerifier from "@/components/LocationVerifier";
import { getChallengeById } from "@/api/challengeApi";
import { getImageUrl, uploadImage } from "@/api/imageApi";
import {
  completeChallenge,
  getMyChallengeProgress,
  saveChallengeDraft,
  startChallenge,
} from "@/api/progressApi";
import type { ChallengeData } from "@/utils/challengesData";
import {
  getDistanceMeters,
  type CheckedLocation,
} from "@/utils/locationUtils";

export default function ResolveChallengeScreen() {
  const { id } = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const challengeId = Array.isArray(id) ? id[0] : id;

  const [challenge, setChallenge] =
    useState<ChallengeData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [answer, setAnswer] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [working, setWorking] = useState(false);

  const [checkedLocation, setCheckedLocation] =
    useState<CheckedLocation | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");
      setImageError("");
      setImageUri(null);
      setImagePath(null);
      setCheckedLocation(null);

      try {
        if (!challengeId) {
          throw new Error("Missing challenge ID.");
        }

        const data = await getChallengeById(challengeId);

        if (!data) {
          throw new Error("Challenge not found.");
        }

        await startChallenge(challengeId);

        const progress =
          await getMyChallengeProgress(challengeId);

        if (!progress) {
          throw new Error("Progress not found.");
        }

        if (!active) return;

        setChallenge(data);
        setAnswer(progress.answer ?? "");
        setReadOnly(progress.status === "completed");

        // Restore completion evidence, but require a new check for drafts.
        if (
          progress.status === "completed" &&
          progress.verifiedLocation &&
          progress.locationSource
        ) {
          setCheckedLocation({
            ...progress.verifiedLocation,
            source: progress.locationSource,
          });
        }

        if (progress.imagePath) {
          try {
            const url = await getImageUrl(progress.imagePath);

            if (active) {
              setImageUri(url);
              setImagePath(progress.imagePath);
            }
          } catch {
            if (active) {
              setImageError(
                "Kunne ikke hente bildet. Prøv igjen eller velg et nytt bilde."
              );
            }
          }
        }
      } catch {
        if (active) {
          setError(
            "Kunne ikke hente utfordring og besvarelse. Prøv igjen."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, [challengeId, retryCount]);

  // Shared by draft saving and completion.
  async function saveValues(values: SubmissionFormValues) {
    if (!challengeId || readOnly) {
      throw new Error("Besvarelsen kan ikke endres nå.");
    }

    let savedPath = imagePath;

    // Reuse the saved image unless a different image was selected.
    if (!savedPath || values.imageUri !== imageUri) {
      savedPath = await uploadImage(
        challengeId,
        values.imageUri
      );
    }

    await saveChallengeDraft(challengeId, {
      answer: values.answer,
      imagePath: savedPath,
    });

    setAnswer(values.answer.trim());
    setImagePath(savedPath);
    setImageUri(values.imageUri);
    setImageError("");
  }

  async function handleSave(values: SubmissionFormValues) {
    if (working) {
      throw new Error("En lagring pågår allerede.");
    }

    setWorking(true);

    try {
      await saveValues(values);
    } finally {
      setWorking(false);
    }
  }

  async function handleComplete(values: SubmissionFormValues) {
    if (
      working ||
      readOnly ||
      !challengeId ||
      !challenge ||
      !checkedLocation
    ) {
      throw new Error("Kontroller posisjonen før du fullfører.");
    }

    // Keep the position used for this completion attempt.
    const location = { ...checkedLocation };
    const distance = getDistanceMeters(
      challenge.targetLocation,
      location
    );

    if (
      !Number.isFinite(distance) ||
      !Number.isFinite(challenge.radiusMeters) ||
      challenge.radiusMeters <= 0 ||
      distance > challenge.radiusMeters
    ) {
      throw new Error("Posisjonen er utenfor tillatt radius.");
    }

    setWorking(true);

    try {
      // Include current edits; the user does not need to save first.
      await saveValues(values);
      await completeChallenge(challengeId, location);

      // Lock the screen only after Firebase confirms completion.
      setReadOnly(true);
    } finally {
      setWorking(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Henter besvarelsen …</Text>
      </View>
    );
  }

  if (error || !challenge) {
    return (
      <View style={styles.center}>
        <Text style={styles.error} accessibilityRole="alert">
          {error || "Fant ikke utfordringen."}
        </Text>

        <Button
          title="Prøv igjen"
          onPress={() =>
            setRetryCount((count) => count + 1)
          }
        />
      </View>
    );
  }

  const distance = checkedLocation
    ? getDistanceMeters(
        challenge.targetLocation,
        checkedLocation
      )
    : null;

  const locationIsValid =
    distance !== null &&
    Number.isFinite(distance) &&
    Number.isFinite(challenge.radiusMeters) &&
    challenge.radiusMeters > 0 &&
    distance <= challenge.radiusMeters;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>{challenge.title}</Text>
        <Text>{challenge.description}</Text>

        {imageError ? (
          <View style={styles.message}>
            <Text style={styles.error}>{imageError}</Text>

            <Button
              title="Prøv bildet igjen"
              disabled={working}
              onPress={() =>
                setRetryCount((count) => count + 1)
              }
            />
          </View>
        ) : null}

        {readOnly ? (
          <View style={styles.message}>
            <Text style={styles.success}>Status: Fullført</Text>

            {checkedLocation ? (
              <>
                <Text>
                  Posisjonskilde:{" "}
                  {checkedLocation.source === "mock"
                    ? "Mock Location"
                    : "GPS"}
                </Text>

                <Text>
                  Kontrollert posisjon:{" "}
                  {checkedLocation.latitude},{" "}
                  {checkedLocation.longitude}
                </Text>
              </>
            ) : null}
          </View>
        ) : (
          <LocationVerifier
            targetLocation={challenge.targetLocation}
            radiusMeters={challenge.radiusMeters}
            value={checkedLocation}
            onChange={setCheckedLocation}
            disabled={working}
          />
        )}

        <SubmissionForm
          question={challenge.question}
          initialAnswer={answer}
          initialImageUri={imageUri}
          disabled={readOnly}
          locationIsValid={locationIsValid}
          onSubmit={handleSave}
          onComplete={handleComplete}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F3E8",
  },
  container: {
    flexGrow: 1,
    padding: 24,
    gap: 16,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
  },
  message: {
    gap: 8,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 16,
  },
  error: {
    color: "#b91c1c",
  },
  success: {
    color: "#166534",
    fontWeight: "bold",
  },
});