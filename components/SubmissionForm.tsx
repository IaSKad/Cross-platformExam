import { useState } from "react";
import { FirebaseError } from "firebase/app";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import ImageSelector from "@/components/ImageSelector";

export type SubmissionFormValues = {
  answer: string;
  imageUri: string;
};

type SubmissionFormProps = {
  question: string;
  initialAnswer: string;
  initialImageUri: string | null;
  disabled?: boolean;
  locationIsValid: boolean;
  onSubmit: (values: SubmissionFormValues) => Promise<void>;
  onComplete: (values: SubmissionFormValues) => Promise<void>;
};

// the screen handles firebase, this component collects and validates input
export default function SubmissionForm({
  question,
  initialAnswer,
  initialImageUri,
  disabled = false,
  locationIsValid,
  onSubmit,
  onComplete,
}: SubmissionFormProps) {
  const [answer, setAnswer] = useState(initialAnswer);
  const [imageUri, setImageUri] = useState(initialImageUri);
  const [pendingAction, setPendingAction] =
    useState<"save" | "complete" | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const busy = pendingAction !== null;
  const hasEvidence = Boolean(imageUri && answer.trim());
  const canSave = hasEvidence && !busy && !disabled;
  const canComplete = canSave && locationIsValid;

  async function handleSubmit(action: "save" | "complete") {
    if (busy || disabled) return;

    setError("");
    setMessage("");

    if (!imageUri || !answer.trim()) {
      setError("Legg ved et bilde og skriv et svar før du lagrer.");
      return;
    }

    if (action === "complete" && !locationIsValid) {
      setError(
        "Kontroller en posisjon innenfor radiusen før du fullfører."
      );
      return;
    }

    setPendingAction(action);

    try {
      const values = {
        answer: answer.trim(),
        imageUri,
      };

      if (action === "complete") {
        await onComplete(values);
        setMessage("Utfordringen er fullført!");
      } else {
        await onSubmit(values);
        setMessage(
          "Besvarelsen er lagret. Utfordringen er fortsatt pågående."
        );
      }

      setAnswer(answer.trim());
    } catch (error) {
      // keep the evidence so the user can retry
      setError(
        error instanceof Error && !(error instanceof FirebaseError)
          ? error.message
          : "Kunne ikke fullføre handlingen. Sjekk forbindelsen og prøv igjen."
      );
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <View style={styles.form}>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.step}>
            <Text style={styles.stepText}>2</Text>
          </View>
          <Text style={styles.heading}>Bilde</Text>
        </View>

        <Text style={styles.help}>
          Ta eller velg et bevisbilde. Maksimal størrelse er 5 MB.
        </Text>

        <ImageSelector
          imageUri={imageUri}
          disabled={busy || disabled}
          onChange={(uri) => {
            setImageUri(uri);
            setError("");
            setMessage("");
          }}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.step}>
            <Text style={styles.stepText}>3</Text>
          </View>
          <Text style={styles.heading}>Svar</Text>
        </View>

        <Text style={styles.question}>{question}</Text>

        <TextInput
          style={[
            styles.input,
            disabled && styles.readOnlyInput,
          ]}
          value={answer}
          placeholder="Skriv svaret ditt"
          placeholderTextColor="#737373"
          accessibilityLabel="Svar på utfordringen"
          multiline
          maxLength={5000}
          editable={!busy && !disabled}
          onChangeText={(value) => {
            setAnswer(value);
            setError("");
            setMessage("");
          }}
        />
      </View>

      {!disabled ? (
        <View style={styles.actions}>
          <Pressable
            style={[
              styles.button,
              styles.primaryButton,
              !canComplete && styles.disabledButton,
            ]}
            accessibilityRole="button"
            accessibilityState={{
              disabled: !canComplete,
              busy: pendingAction === "complete",
            }}
            onPress={() => handleSubmit("complete")}
            disabled={!canComplete}
          >
            {pendingAction === "complete" ? (
              <ActivityIndicator color="#fff" />
            ) : null}

            <Text style={styles.primaryButtonText}>
              {pendingAction === "complete"
                ? "Fullfører …"
                : "Fullfør utfordring"}
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.button,
              styles.secondaryButton,
              !canSave && styles.disabledButton,
            ]}
            accessibilityRole="button"
            accessibilityState={{
              disabled: !canSave,
              busy: pendingAction === "save",
            }}
            onPress={() => handleSubmit("save")}
            disabled={!canSave}
          >
            {pendingAction === "save" ? (
              <ActivityIndicator color="#202020" />
            ) : null}

            <Text style={styles.secondaryButtonText}>
              {pendingAction === "save"
                ? "Lagrer …"
                : "Lagre besvarelse"}
            </Text>
          </Pressable>

          <Text style={styles.help}>
            Lagre besvarelse beholder bilde og svar som et utkast.
          </Text>

          {!hasEvidence ? (
            <Text style={styles.help}>
              Legg ved et bilde og skriv et svar for å fortsette.
            </Text>
          ) : null}

          {!locationIsValid ? (
            <Text style={styles.help}>
              Fullføring krever en kontrollert posisjon innenfor
              radiusen.
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.successPanel}>
          <Text style={styles.success}>
            Denne utfordringen er fullført.
          </Text>
        </View>
      )}

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      {message ? (
        <Text style={styles.success}>{message}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 24,
  },
  section: {
    gap: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  step: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#202020",
    justifyContent: "center",
    alignItems: "center",
  },
  stepText: {
    color: "#F7F3E8",
    fontSize: 16,
    fontWeight: "600",
  },
  heading: {
    color: "#202020",
    fontSize: 21,
    fontWeight: "700",
  },
  question: {
    color: "#202020",
    fontSize: 17,
    lineHeight: 25,
  },
  help: {
    color: "#595650",
    fontSize: 14,
    lineHeight: 21,
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: "#20202080",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    lineHeight: 24,
    textAlignVertical: "top",
    backgroundColor: "#F7F3E8",
    color: "#202020",
  },
  readOnlyInput: {
    backgroundColor: "#EDE8DC",
  },
  actions: {
    gap: 12,
  },
  button: {
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  primaryButton: {
    backgroundColor: "#3155D9",
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#20202080",
    backgroundColor: "#F7F3E8",
  },
  secondaryButtonText: {
    color: "#202020",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  disabledButton: {
    opacity: 0.45,
  },
  successPanel: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#E2E8FF",
  },
  error: {
    color: "#B91C1C",
    fontSize: 15,
    lineHeight: 22,
  },
  success: {
    color: "#2343A7",
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
  },
});