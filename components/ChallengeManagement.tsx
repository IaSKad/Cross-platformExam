import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ActionButton from "@/components/ActionButton";
import ChallengeForm from "@/components/ChallengeForm";
import { useAuth } from "@/context/AuthContext";
import {
  deleteChallenge,
  updateChallenge,
} from "@/api/challengeApi";
import type {
  ChallengeData,
  NewChallengeData,
} from "@/utils/challengesData";

type ChallengeManagementProps = {
  challenge: ChallengeData;
  disabled?: boolean;
  onUpdated: (values: NewChallengeData) => void;
  onDeleted: () => void;
  onDeletingChange: (deleting: boolean) => void;
};

export default function ChallengeManagement({
  challenge,
  disabled = false,
  onUpdated,
  onDeleted,
  onDeletingChange,
}: ChallengeManagementProps) {
  const { user } = useAuth();
  const isAuthor = challenge.authorId === user?.uid;

  const [menuVisible, setMenuVisible] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const busy = disabled || deleting;

  async function handleUpdate(values: NewChallengeData) {
    if (!isAuthor || busy) {
      throw new Error("Du kan ikke redigere denne utfordringen.");
    }

    // challengeForm displays errors and closes after a successful save
    await updateChallenge(challenge.id, values);
    onUpdated(values);
    setMessage("Utfordringen er oppdatert.");
  }

  async function handleDelete() {
    if (!isAuthor || !confirmDelete || busy) return;

    setDeleting(true);
    onDeletingChange(true);
    setError("");
    setMessage("");

    try {
      await deleteChallenge(challenge.id);
    } catch {
      setError("Kunne ikke slette utfordringen. Prøv igjen.");
      setDeleting(false);
      onDeletingChange(false);
      return;
    }

    onDeleted();
  }

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{challenge.title}</Text>

        {isAuthor ? (
          <Pressable
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Valg for utfordringen"
            accessibilityState={{
              expanded: menuVisible,
              disabled: busy,
            }}
            disabled={busy}
            onPress={() => {
              setMenuVisible((current) => !current);
              setConfirmDelete(false);
              setError("");
            }}
          >
            <Ionicons
              name="ellipsis-horizontal"
              size={26}
              color="#202020"
            />
          </Pressable>
        ) : null}
      </View>

      {isAuthor && menuVisible ? (
        <View style={styles.menu}>
          <Pressable
            style={styles.menuItem}
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              setMenuVisible(false);
              setConfirmDelete(false);
              setMessage("");
              setEditVisible(true);
            }}
          >
            <Ionicons
              name="create-outline"
              size={21}
              color="#202020"
            />
            <Text style={styles.body}>Rediger utfordring</Text>
          </Pressable>

          <Pressable
            style={styles.menuItem}
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              setMenuVisible(false);
              setError("");
              setMessage("");
              setConfirmDelete(true);
            }}
          >
            <Ionicons
              name="trash-outline"
              size={21}
              color="#B91C1C"
            />
            <Text style={styles.error}>Slett utfordring</Text>
          </Pressable>
        </View>
      ) : null}

      {isAuthor && confirmDelete ? (
        <View style={styles.confirmation}>
          <Text style={styles.heading}>Slett utfordringen?</Text>

          <Text style={styles.body}>
            Utfordringen fjernes fra oversikten og kartet for
            alle brukere når de oppdaterer. Dette kan ikke angres.
          </Text>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <ActionButton
            title={deleting ? "Sletter …" : "Ja, slett utfordringen"}
            variant="danger"
            disabled={busy}
            onPress={handleDelete}
          />

          <ActionButton
            title="Avbryt"
            variant="secondary"
            disabled={busy}
            onPress={() => {
              setConfirmDelete(false);
              setError("");
            }}
          />
        </View>
      ) : null}

      {message ? (
        <Text style={styles.success}>{message}</Text>
      ) : null}

     {isAuthor && editVisible ? (
  <ChallengeForm
    // Mount a fresh form each time the editor opens.
    visible={editVisible}
    initialValues={challenge}
    onClose={() => setEditVisible(false)}
    onSubmit={handleUpdate}
  />
) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  title: {
    flex: 1,
    color: "#202020",
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "700",
  },
  iconButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 10,
  },
  menu: {
    alignSelf: "flex-end",
    padding: 6,
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 12,
    backgroundColor: "#F7F3E8",
  },
  menuItem: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 10,
  },
  confirmation: {
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: "#B91C1C",
    borderRadius: 12,
    backgroundColor: "#FFF1ED",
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