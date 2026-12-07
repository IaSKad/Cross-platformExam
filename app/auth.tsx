import { useState } from "react";
import { Redirect, Stack } from "expo-router";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import ActionButton from "@/components/ActionButton";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { useAuth } from "@/context/AuthContext";
import {
  getAuthErrorMessage,
  login,
  loginWithGoogleWeb,
  register,
} from "@/api/authApi";

export default function AuthScreen() {
  const { user, loading } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [pendingAction, setPendingAction] =
    useState<"email" | "google" | null>(null);
  const [iosGooglePending, setIosGooglePending] = useState(false);
  const [error, setError] = useState("");

  const submitting = pendingAction !== null || iosGooglePending;

  async function handleSubmit() {
    if (submitting) return;

    setError("");

    if (
      isRegistering &&
      (!name.trim() || name.trim().length > 40)
    ) {
      setError("Navnet må inneholde mellom 1 og 40 tegn.");
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError("Fyll inn e-postadresse og passord.");
      return;
    }

    setPendingAction("email");

    try {
      if (isRegistering) {
        await register(email, password, name);
      } else {
        await login(email, password);
      }
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleGoogleWebLogin() {
    if (submitting || Platform.OS !== "web") return;

    setError("");
    setPendingAction("google");

    try {
      await loginWithGoogleWeb();
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPendingAction(null);
    }
  }

  function toggleMode() {
    if (submitting) return;

    setIsRegistering((current) => !current);
    setError("");
    setPassword("");
  }

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#3155D9" />
        <Text style={styles.muted}>Sjekker innlogging …</Text>
      </View>
    );
  }

  // Wait for the active authentication flow to finish.
  if (user && !submitting) {
    return <Redirect href="/" />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <Text style={styles.brandName}>ChallengeResolver</Text>
          <Text style={styles.tagline}>
            Utforsk steder. Løs utfordringer.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.introduction}>
            <Text style={styles.heading}>
              {isRegistering ? "Opprett konto" : "Velkommen"}
            </Text>
            <Text style={styles.muted}>
              {isRegistering
                ? "Lag en konto for å starte din første utfordring."
                : "Logg inn for å fullføre utfordringer"}
            </Text>
          </View>

          {isRegistering ? (
            <View style={styles.field}>
              <Text style={styles.label}>Visningsnavn</Text>
              <TextInput
                style={[
                  styles.input,
                  submitting && styles.disabledInput,
                ]}
                value={name}
                onChangeText={setName}
                placeholder="Navnet som vises til andre"
                placeholderTextColor="#726E65"
                accessibilityLabel="Visningsnavn"
                maxLength={40}
                autoCapitalize="words"
                autoCorrect={false}
                editable={!submitting}
              />
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>E-postadresse</Text>
            <TextInput
              style={[
                styles.input,
                submitting && styles.disabledInput,
              ]}
              value={email}
              onChangeText={setEmail}
              placeholder="navn@eksempel.no"
              placeholderTextColor="#726E65"
              accessibilityLabel="E-postadresse"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!submitting}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Passord</Text>
            <TextInput
              style={[
                styles.input,
                submitting && styles.disabledInput,
              ]}
              value={password}
              onChangeText={setPassword}
              placeholder="Skriv inn passord"
              placeholderTextColor="#726E65"
              accessibilityLabel="Passord"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!submitting}
            />
          </View>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <ActionButton
            title={
              pendingAction === "email"
                ? "Venter …"
                : isRegistering
                  ? "Opprett konto"
                  : "Logg inn"
            }
            onPress={handleSubmit}
            disabled={submitting}
          />

          {Platform.OS === "web" || Platform.OS === "ios" ? (
            <>
              <View style={styles.separator}>
                <View style={styles.line} />
                <Text style={styles.muted}>eller</Text>
                <View style={styles.line} />
              </View>

              {Platform.OS === "web" ? (
                <ActionButton
                  title={
                    pendingAction === "google"
                      ? "Logger inn med Google …"
                      : "Logg inn med Google"
                  }
                  variant="secondary"
                  onPress={handleGoogleWebLogin}
                  disabled={submitting}
                />
              ) : (
                <GoogleSignInButton
                  disabled={submitting}
                  onPendingChange={setIosGooglePending}
                  onError={setError}
                />
              )}
            </>
          ) : null}

          {submitting ? (
            <ActivityIndicator color="#3155D9" />
          ) : null}
        </View>

        <View style={styles.modeSection}>
          <Text style={styles.muted}>
            {isRegistering
              ? "Har du allerede en konto?"
              : "Har du ikke en konto ennå?"}
          </Text>
          <ActionButton
            title={isRegistering ? "Til innlogging" : "Registrer deg"}
            variant="secondary"
            onPress={toggleMode}
            disabled={submitting}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F3E8",
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
    backgroundColor: "#F7F3E8",
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 48,
    gap: 28,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
  },
  brand: {
    gap: 8,
    alignItems: "center",
  },
  brandName: {
    color: "#3155D9",
    fontSize: 27,
    fontWeight: "700",
    textAlign: "center",
  },
  tagline: {
    color: "#595650",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
  },
  card: {
    padding: 20,
    gap: 20,
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 16,
  },
  introduction: {
    gap: 8,
  },
  heading: {
    color: "#202020",
    fontSize: 25,
    fontWeight: "700",
  },
  muted: {
    color: "#595650",
    fontSize: 14,
    lineHeight: 22,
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
    borderWidth: 1,
    borderColor: "#20202080",
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: "#F7F3E8",
    color: "#202020",
  },
  disabledInput: {
    backgroundColor: "#EDE8DC",
  },
  separator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#20202030",
  },
  modeSection: {
    gap: 12,
    alignItems: "stretch",
  },
  error: {
    color: "#B91C1C",
    fontSize: 15,
    lineHeight: 22,
  },
});