import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import ActionButton from "@/components/ActionButton";
import type { ChallengeLocation } from "@/utils/challengesData";
import {
  getCurrentLocation,
  getDistanceMeters,
  getMockLocation,
  InvalidCoordinatesError,
  LocationPermissionDeniedError,
  type CheckedLocation,
} from "@/utils/locationUtils";

type LocationVerifierProps = {
  targetLocation: ChallengeLocation;
  radiusMeters: number;
  value: CheckedLocation | null;
  onChange: (location: CheckedLocation | null) => void;
  disabled?: boolean;
};

export default function LocationVerifier({
  targetLocation,
  radiusMeters,
  value,
  onChange,
  disabled = false,
}: LocationVerifierProps) {
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [showMock, setShowMock] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const validTarget =
    Number.isFinite(targetLocation.latitude) &&
    targetLocation.latitude >= -90 &&
    targetLocation.latitude <= 90 &&
    Number.isFinite(targetLocation.longitude) &&
    targetLocation.longitude >= -180 &&
    targetLocation.longitude <= 180 &&
    Number.isFinite(radiusMeters) &&
    radiusMeters > 0;

  const busy = disabled || checking;

  // gps and mock locations use the same distance calculation
  const distance =
    value && validTarget
      ? getDistanceMeters(targetLocation, value)
      : null;

  const withinRadius =
    distance !== null && distance <= radiusMeters;

  function showLocationError(error: unknown) {
    if (
      error instanceof LocationPermissionDeniedError ||
      error instanceof InvalidCoordinatesError
    ) {
      setError(error.message);
    } else {
      setError(
        "Kunne ikke hente posisjonen. Kontroller at posisjonstjenester er aktivert, eller bruk testposisjon."
      );
    }
  }

  async function handleGPS() {
    if (busy || !validTarget) return;

    setChecking(true);
    setError("");

    // a failed new check must not retain an earlier approval
    onChange(null);

    try {
      const location = await getCurrentLocation();
      onChange(location);
    } catch (error) {
      showLocationError(error);
    } finally {
      setChecking(false);
    }
  }

  async function handleMockLocation() {
    if (busy || !validTarget) return;

    setError("");
    onChange(null);

    // empty strings become zero when passed to Number().
    if (!latitude.trim() || !longitude.trim()) {
      setError("Fyll inn både breddegrad og lengdegrad.");
      return;
    }

    setChecking(true);

    try {
      const location = await getMockLocation(
        Number(latitude.trim().replace(",", ".")),
        Number(longitude.trim().replace(",", "."))
      );

      onChange(location);
    } catch (error) {
      showLocationError(error);
    } finally {
      setChecking(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.step}>
          <Text style={styles.stepText}>1</Text>
        </View>
        <Text style={styles.heading}>Posisjon</Text>
      </View>

      <Text style={styles.body}>
        Bekreft at du er innenfor {radiusMeters} meter fra
        målposisjonen.
      </Text>

      <Text style={styles.muted}>
        Målposisjon: {targetLocation.latitude},{" "}
        {targetLocation.longitude}
      </Text>

      <ActionButton
        title={checking ? "Kontrollerer posisjon …" : "Bruk GPS"}
        onPress={handleGPS}
        disabled={busy || !validTarget}
      />

      <ActionButton
        title={
          showMock
            ? "Skjul testposisjon"
            : "Bruk testposisjon (Mock Location)"
        }
        variant="secondary"
        disabled={busy}
        onPress={() => setShowMock((current) => !current)}
      />

      {showMock ? (
        <View style={styles.mockPanel}>
          <Text style={styles.label}>Mock Location</Text>
          <Text style={styles.muted}>
            Skriv inn koordinater for å simulere en posisjon.
            Testposisjonen kontrolleres mot samme radius som GPS.
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>Breddegrad</Text>
            <TextInput
              style={[styles.input, busy && styles.disabledInput]}
              value={latitude}
              placeholder="00.00"
              placeholderTextColor="#726E65"
              accessibilityLabel="Testposisjon: breddegrad"
              keyboardType="numbers-and-punctuation"
              editable={!busy}
              onChangeText={(text) => {
                setLatitude(text);
                setError("");
                onChange(null);
              }}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Lengdegrad</Text>
            <TextInput
              style={[styles.input, busy && styles.disabledInput]}
              value={longitude}
              placeholder="00.00"
              placeholderTextColor="#726E65"
              accessibilityLabel="Testposisjon: lengdegrad"
              keyboardType="numbers-and-punctuation"
              editable={!busy}
              onChangeText={(text) => {
                setLongitude(text);
                setError("");
                onChange(null);
              }}
            />
          </View>

          <ActionButton
            title="Kontroller testposisjon"
            onPress={handleMockLocation}
            disabled={busy || !validTarget}
          />
        </View>
      ) : null}

      {!validTarget ? (
        <Text style={styles.error} accessibilityRole="alert">
          Utfordringen har ugyldig målposisjon eller radius.
        </Text>
      ) : null}

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      {value && distance !== null ? (
        <View
          style={[
            styles.result,
            !withinRadius && styles.invalidResult,
          ]}
        >
          <Text
            style={withinRadius ? styles.success : styles.error}
          >
            {withinRadius
              ? "Posisjon godkjent"
              : "Utenfor tillatt radius"}
          </Text>

          <Text style={styles.body}>
            Avstand: {distance.toFixed(1)} meter
          </Text>

          <Text style={styles.muted}>
            {value.source === "mock"
              ? "Teste posisjon"
              : "Posisjon hentet fra enheten"}
          </Text>

          <Text style={styles.muted}>
            Kontrollert posisjon: {value.latitude},{" "}
            {value.longitude}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  step: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#202020",
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: {
    color: "#F7F3E8",
    fontSize: 16,
    fontWeight: "700",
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
  label: {
    color: "#202020",
    fontSize: 16,
    fontWeight: "600",
  },
  mockPanel: {
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 12,
    backgroundColor: "#F7F3E8",
  },
  field: {
    gap: 8,
  },
  input: {
    minHeight: 50,
    padding: 14,
    borderWidth: 1,
    borderColor: "#20202080",
    borderRadius: 12,
    fontSize: 16,
    color: "#202020",
    backgroundColor: "#F7F3E8",
  },
  disabledInput: {
    backgroundColor: "#EDE8DC",
  },
  result: {
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: "#3155D9",
    borderRadius: 12,
    backgroundColor: "#E2E8FF",
  },
  invalidResult: {
    borderColor: "#B91C1C",
    backgroundColor: "#FFF1ED",
  },
  success: {
    color: "#2343A7",
    fontSize: 16,
    fontWeight: "700",
  },
  error: {
    color: "#B91C1C",
    fontSize: 15,
    lineHeight: 22,
  },
});