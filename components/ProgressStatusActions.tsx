import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import ActionButton from "@/components/ActionButton";
import {
  reopenChallenge,
  resetChallengeProgress,
} from "@/api/progressApi";
import { deleteMyEvidenceImage } from "@/api/imageApi";

type ProgressStatusActionsProps = {
  challengeId: string;
  completed: boolean;
  disabled?: boolean;
  onStatusChanged: () => Promise<void>;
};

export default function ProgressStatusActions({
  challengeId,
  completed,
  disabled = false,
  onStatusChanged,
}: ProgressStatusActionsProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    "reopen" | "reset" | "cleanup" | null
  >(null);
  const [cleanupPending, setCleanupPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const busy = disabled || pendingAction !== null;

  async function refreshProgress() {
    try {
      await onStatusChanged();
    } catch {
      // saving succeeded even if refreshing the screen failed
      setError(
        "Statusen er endret, men visningen kunne ikke oppdateres. Åpne detaljsiden på nytt."
      );
    }
  }

  async function handleReopen() {
    if (busy) return;

    setPendingAction("reopen");
    setError("");
    setMessage("");

    try {
      await reopenChallenge(challengeId);
    } catch {
      setError("Kunne ikke endre statusen. Prøv igjen.");
      setPendingAction(null);
      return;
    }

    setExpanded(false);
    setConfirmReset(false);
    setMessage(
      "Statusen er Pågår. Bilde og svar er beholdt. Kontroller posisjonen på nytt før fullføring."
    );

    await refreshProgress();
    setPendingAction(null);
  }

  async function handleReset() {
    if (busy || !confirmReset) return;

    setPendingAction("reset");
    setError("");
    setMessage("");

    try {
      const result = await resetChallengeProgress(challengeId);
      setCleanupPending(!result.imageDeleted);
    } catch {
      setError("Kunne ikke nullstille progresjonen. Prøv igjen.");
      setPendingAction(null);
      return;
    }

    setExpanded(false);
    setConfirmReset(false);
    setMessage("Progresjonen er nullstilt til Ikke startet.");

    await refreshProgress();
    setPendingAction(null);
  }

  async function handleCleanup() {
    if (busy) return;

    setPendingAction("cleanup");
    setError("");

    try {
      await deleteMyEvidenceImage(challengeId);
      setCleanupPending(false);
      setMessage("Progresjonen og det tidligere bildet er fjernet.");
    } catch {
      setError("Kunne ikke slette det tidligere bildet. Prøv igjen.");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <View style={styles.container}>
      {completed ? (
        <>
          <ActionButton
            title={expanded ? "Lukk statusvalg" : "Endre status"}
            variant="secondary"
            disabled={busy}
            onPress={() => {
              setExpanded((current) => !current);
              setConfirmReset(false);
              setError("");
              setMessage("");
            }}
          />

          {expanded ? (
            <View style={styles.panel}>
              <Text style={styles.heading}>Endre din progresjon</Text>
              <Text style={styles.muted}>
                Endringen gjelder bare din egen besvarelse.
              </Text>

              <View style={styles.option}>
                <ActionButton
                  title={
                    pendingAction === "reopen"
                      ? "Endrer …"
                      : "Sett til Pågår"
                  }
                  onPress={handleReopen}
                  disabled={busy}
                />
                <Text style={styles.muted}>
                  Behold bilde og svar. Posisjonen må bekreftes
                  på nytt før fullføring.
                </Text>
              </View>

              <View style={styles.option}>
                <ActionButton
                  title="Sett til Ikke startet"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => {
                    setConfirmReset(true);
                    setError("");
                  }}
                />
                <Text style={styles.muted}>
                  Fjern din besvarelse og start på nytt.
                </Text>
              </View>

              {confirmReset ? (
                <View style={styles.confirmation}>
                  <Text style={styles.heading}>
                    Nullstill progresjonen?
                  </Text>
                  <Text style={styles.body}>
                    Svaret, bildet og fullføringen fjernes.
                    Dette kan ikke angres. Selve utfordringen
                    og andre brukeres progresjon beholdes.
                  </Text>

                  <ActionButton
                    title={
                      pendingAction === "reset"
                        ? "Nullstiller …"
                        : "Ja, nullstill"
                    }
                    variant="danger"
                    onPress={handleReset}
                    disabled={busy}
                  />
                  <ActionButton
                    title="Avbryt"
                    variant="secondary"
                    disabled={busy}
                    onPress={() => setConfirmReset(false)}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      ) : null}

      {/* keep cleanup available if only the image deletion failed */}
      {cleanupPending ? (
        <View style={styles.confirmation}>
          <Text style={styles.error} accessibilityRole="alert">
            Progresjonen er nullstilt, men den gamle bildefilen
            kunne ikke slettes. Prøv bildeslettingen igjen før
            du starter utfordringen på nytt.
          </Text>
          <ActionButton
            title={
              pendingAction === "cleanup"
                ? "Sletter bilde …"
                : "Prøv bildesletting igjen"
            }
            variant="secondary"
            onPress={handleCleanup}
            disabled={busy}
          />
        </View>
      ) : null}

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      {message ? (
        <View style={styles.message}>
          <Text style={styles.messageText}>{message}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  panel: {
    padding: 16,
    gap: 20,
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 12,
    backgroundColor: "#F7F3E8",
  },
  option: {
    gap: 8,
  },
  confirmation: {
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: "#B91C1C",
    borderRadius: 12,
    backgroundColor: "#FFF1ED",
  },
  heading: {
    color: "#202020",
    fontSize: 18,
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
  error: {
    color: "#B91C1C",
    fontSize: 15,
    lineHeight: 22,
  },
  message: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: "#E2E8FF",
  },
  messageText: {
    color: "#2343A7",
    fontSize: 15,
    lineHeight: 22,
  },
});