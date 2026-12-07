import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { FirebaseError } from "firebase/app";
import ActionButton from "@/components/ActionButton";
import type { NewChallengeData } from "@/utils/challengesData";

type ChallengeFormProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (values: NewChallengeData) => Promise<void>;
  initialValues?: NewChallengeData;
};

const emptyForm = {
  title: "",
  description: "",
  question: "",
  latitude: "",
  longitude: "",
  radiusMeters: "",
};

const fields = [
  { key: "title", label: "Tittel", numeric: false },
  { key: "description", label: "Beskrivelse", numeric: false },
  { key: "question", label: "Spørsmål", numeric: false },
  { key: "latitude", label: "Breddegrad", numeric: true },
  { key: "longitude", label: "Lengdegrad", numeric: true },
  { key: "radiusMeters", label: "Radius i meter", numeric: true },
] as const;

// the parent handles saving, following the demo's form pattern
export default function ChallengeForm({
  visible,
  onClose,
  onSubmit,
  initialValues,
}: ChallengeFormProps) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const editing = initialValues !== undefined;

  useEffect(() => {
    if (!visible) return;

    // populate existing values when opening the editor
    setForm(
      initialValues
        ? {
            title: initialValues.title,
            description: initialValues.description,
            question: initialValues.question,
            latitude: String(initialValues.targetLocation.latitude),
            longitude: String(initialValues.targetLocation.longitude),
            radiusMeters: String(initialValues.radiusMeters),
          }
        : emptyForm
    );

    setError("");
  }, [visible, initialValues]);

  function handleClose() {
    if (saving) return;

    setForm(emptyForm);
    setError("");
    onClose();
  }

  async function handleSubmit() {
    if (saving) return;

    setError("");

    if (Object.values(form).some((value) => !value.trim())) {
      setError("Fyll inn alle feltene.");
      return;
    }

    const latitude = Number(form.latitude.trim().replace(",", "."));
    const longitude = Number(form.longitude.trim().replace(",", "."));
    const radiusMeters = Number(
      form.radiusMeters.trim().replace(",", ".")
    );

    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90
    ) {
      setError("Breddegrad må være mellom -90 og 90.");
      return;
    }

    if (
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      setError("Lengdegrad må være mellom -180 og 180.");
      return;
    }

    if (!Number.isFinite(radiusMeters) || radiusMeters <= 0) {
      setError("Radius må være et positivt tall.");
      return;
    }

    setSaving(true);

    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        question: form.question.trim(),
        targetLocation: { latitude, longitude },
        radiusMeters,
      });

      setForm(emptyForm);
      onClose();
    } catch (error) {
      // preserve input and keep the form open if saving fails 
      setError(
        error instanceof Error && !(error instanceof FirebaseError)
          ? error.message
          : "Kunne ikke lagre utfordringen. Prøv igjen."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.title}>
            {editing ? "Rediger utfordring" : "Ny utfordring"}
          </Text>

          <Pressable
            style={[styles.closeButton, saving && styles.disabled]}
            accessibilityRole="button"
            accessibilityLabel="Avbryt og lukk skjema"
            accessibilityState={{ disabled: saving }}
            onPress={handleClose}
            disabled={saving}
          >
            <Ionicons name="close" size={24} color="#202020" />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.introduction}>
            {editing
              ? "Endringer gjelder for alle brukere. Tidligere fullføringer beholdes."
              : "Beskriv utfordringen og velg stedet der den skal løses."}
          </Text>

          {fields.map((field) => (
            <View key={field.key} style={styles.field}>
              <Text style={styles.label}>{field.label}</Text>

              <TextInput
                style={[
                  styles.input,
                  field.key === "description" && styles.multiline,
                  saving && styles.disabledInput,
                ]}
                value={form[field.key]}
                accessibilityLabel={field.label}
                editable={!saving}
                multiline={field.key === "description"}
                keyboardType={
                  field.numeric
                    ? "numbers-and-punctuation"
                    : "default"
                }
                onChangeText={(value) =>
                  setForm((current) => ({
                    ...current,
                    [field.key]: value,
                  }))
                }
              />
            </View>
          ))}

          <View style={styles.info}>
            <Ionicons
              name="location-outline"
              size={23}
              color="#3155D9"
            />
            <Text style={styles.infoText}>
              Bruk koordinatene til stedet der utfordringen skal
              løses. Radiusen angir hvor nær brukeren må være,
              målt i meter.
            </Text>
          </View>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          {saving ? (
            <ActivityIndicator color="#3155D9" />
          ) : null}

          <ActionButton
            title={
              saving
                ? "Lagrer …"
                : editing
                  ? "Lagre endringer"
                  : "Opprett utfordring"
            }
            onPress={handleSubmit}
            disabled={saving}
          />

          <ActionButton
            title="Avbryt"
            variant="secondary"
            onPress={handleClose}
            disabled={saving}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F3E8",
  },
  header: {
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#20202030",
  },
  title: {
    flex: 1,
    color: "#202020",
    fontSize: 22,
    fontWeight: "700",
  },
  closeButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 10,
  },
  form: {
    padding: 24,
    paddingBottom: 40,
    gap: 20,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
  },
  introduction: {
    color: "#595650",
    fontSize: 15,
    lineHeight: 23,
  },
  field: {
    gap: 8,
  },
  label: {
    color: "#202020",
    fontSize: 16,
    fontWeight: "600",
  },
  input: {
    minHeight: 50,
    padding: 14,
    borderWidth: 1,
    borderColor: "#20202080",
    borderRadius: 12,
    fontSize: 16,
    backgroundColor: "#F7F3E8",
    color: "#202020",
  },
  multiline: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  disabledInput: {
    backgroundColor: "#EDE8DC",
  },
  disabled: {
    opacity: 0.45,
  },
  info: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#E2E8FF",
  },
  infoText: {
    flex: 1,
    color: "#2343A7",
    fontSize: 14,
    lineHeight: 22,
  },
  error: {
    color: "#B91C1C",
    fontSize: 15,
    lineHeight: 22,
  },
});