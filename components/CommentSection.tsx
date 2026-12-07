import { useEffect, useState } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import ActionButton from "@/components/ActionButton";
import {
  addComment,
  deleteComment,
  getCommentsByIds,
} from "@/api/commentApi";
import { useAuth } from "@/context/AuthContext";
import type { CommentObject } from "@/utils/challengesData";

type CommentSectionProps = {
  challengeId: string;
  commentIds: string[];
  onCommentAdded: () => Promise<void>;
};

export default function CommentSection({
  challengeId,
  commentIds,
  onCommentAdded,
}: CommentSectionProps) {
  const { user } = useAuth();

  const [comments, setComments] = useState<CommentObject[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [message, setMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const busy = posting || deletingId !== null;

  useEffect(() => {
    let active = true;

    async function loadComments() {
      setLoading(true);
      setLoadError("");

      try {
        const data = await getCommentsByIds(commentIds);
        if (active) setComments(data);
      } catch {
        if (active) {
          setLoadError("Kunne ikke hente kommentarene. Prøv igjen.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadComments();

    return () => {
      active = false;
    };
  }, [challengeId, commentIds, retryCount]);

  async function handleSubmit() {
    if (busy) return;

    setSubmitError("");
    setDeleteError("");
    setMessage("");
    setMenuId(null);

    const comment = text.trim();

    if (!comment || comment.length > 1000) {
      setSubmitError(
        "Kommentaren må inneholde mellom 1 og 1000 tegn."
      );
      return;
    }

    setPosting(true);

    try {
      await addComment(challengeId, comment);
    } catch {
      // preserve the input if saving fails.
      setSubmitError("Kunne ikke sende kommentaren. Prøv igjen.");
      setPosting(false);
      return;
    }

    setText("");
    setMessage("Kommentaren er sendt.");

    try {
      await onCommentAdded();
    } catch {
      setSubmitError(
        "Kommentaren er lagret, men listen kunne ikke oppdateres. Åpne detaljsiden på nytt."
      );
    } finally {
      setPosting(false);
    }
  }

  async function handleDelete(item: CommentObject) {
    if (busy || item.comment.authorId !== user?.uid) return;

    setDeletingId(item.id);
    setDeleteError("");
    setSubmitError("");
    setMessage("");

    try {
      await deleteComment(item.id);
    } catch {
      setDeleteError("Kunne ikke slette kommentaren. Prøv igjen.");
      setDeletingId(null);
      return;
    }

    // remove locally only after Firebase confirms deletion.
    setComments((current) =>
      current.filter((comment) => comment.id !== item.id)
    );
    setMenuId(null);
    setMessage("Kommentaren er slettet.");

    try {
      await onCommentAdded();
    } catch {
      setDeleteError(
        "Kommentaren er slettet, men oversikten kunne ikke oppdateres. Åpne detaljsiden på nytt."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.headingRow}>
        <Ionicons
          name="chatbubble-outline"
          size={23}
          color="#3155D9"
        />
        <Text style={styles.heading}>Kommentarer</Text>
      </View>

      {loading ? (
        <ActivityIndicator color="#3155D9" />
      ) : loadError ? (
        <View style={styles.section}>
          <Text style={styles.error} accessibilityRole="alert">
            {loadError}
          </Text>
          <ActionButton
            title="Prøv igjen"
            variant="secondary"
            onPress={() => setRetryCount((count) => count + 1)}
            disabled={busy}
          />
        </View>
      ) : comments.length === 0 ? (
        <Text style={styles.muted}>
          Ingen kommentarer ennå. Bli den første til å kommentere.
        </Text>
      ) : (
        comments.map((item) => (
          <View key={item.id} style={styles.comment}>
            <View style={styles.commentHeader}>
              <Text style={styles.author}>
                {item.comment.authorName}
              </Text>

              {/* only the author sees the comment menu. */}
              {item.comment.authorId === user?.uid ? (
                <Pressable
                  style={styles.menuButton}
                  accessibilityRole="button"
                  accessibilityLabel="Valg for din kommentar"
                  accessibilityState={{
                    expanded: menuId === item.id,
                    disabled: busy,
                  }}
                  disabled={busy}
                  onPress={() => {
                    setMenuId((current) =>
                      current === item.id ? null : item.id
                    );
                    setDeleteError("");
                  }}
                >
                  <Ionicons
                    name="ellipsis-horizontal"
                    size={24}
                    color="#202020"
                  />
                </Pressable>
              ) : null}
            </View>

            {menuId === item.id &&
            item.comment.authorId === user?.uid ? (
              <Pressable
                style={styles.deleteButton}
                accessibilityRole="button"
                accessibilityLabel="Slett kommentar"
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => void handleDelete(item)}
              >
                <Ionicons
                  name="trash-outline"
                  size={19}
                  color="#B91C1C"
                />
                <Text style={styles.deleteText}>
                  {deletingId === item.id
                    ? "Sletter …"
                    : "Slett kommentar"}
                </Text>
              </Pressable>
            ) : null}

            <Text style={styles.body}>{item.comment.comment}</Text>
          </View>
        ))
      )}

      {deleteError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {deleteError}
        </Text>
      ) : null}

      <View style={styles.form}>
        <Text style={styles.label}>Gi din mening</Text>

        <TextInput
          style={[styles.input, busy && styles.disabledInput]}
          value={text}
          placeholder="Skriv en kommentar …"
          placeholderTextColor="#726E65"
          accessibilityLabel="Ny kommentar"
          multiline
          maxLength={1000}
          editable={!busy}
          onChangeText={(value) => {
            setText(value);
            setSubmitError("");
            setMessage("");
          }}
        />

        <Text style={styles.counter}>{text.length}/1000 tegn</Text>

        <ActionButton
          title={posting ? "Sender …" : "Send kommentar"}
          onPress={handleSubmit}
          disabled={busy || !text.trim()}
        />
      </View>

      {submitError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {submitError}
        </Text>
      ) : null}

      {message ? (
        <Text style={styles.success}>{message}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  heading: {
    color: "#202020",
    fontSize: 20,
    fontWeight: "700",
  },
  section: {
    gap: 12,
  },
  comment: {
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 12,
    backgroundColor: "#F7F3E8",
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  author: {
    flex: 1,
    color: "#202020",
    fontFamily: Platform.OS === "android" ? "serif" : "Georgia",
    fontSize: 17,
    fontWeight: "bold",
    textDecorationLine: "underline",
  },
  menuButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#20202040",
    borderRadius: 10,
  },
  deleteButton: {
    minHeight: 44,
    alignSelf: "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#B91C1C",
    borderRadius: 10,
    backgroundColor: "#FFF1ED",
  },
  deleteText: {
    color: "#B91C1C",
    fontSize: 15,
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
  form: {
    marginTop: 8,
    gap: 10,
  },
  label: {
    color: "#202020",
    fontSize: 16,
    fontWeight: "600",
  },
  input: {
    minHeight: 110,
    padding: 14,
    borderWidth: 1,
    borderColor: "#20202080",
    borderRadius: 12,
    fontSize: 16,
    textAlignVertical: "top",
    backgroundColor: "#F7F3E8",
    color: "#202020",
  },
  disabledInput: {
    backgroundColor: "#EDE8DC",
  },
  counter: {
    alignSelf: "flex-end",
    color: "#595650",
    fontSize: 13,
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
  },
});