import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "@/context/AuthContext";
import {
  getAuthErrorMessage,
  logout,
  updateDisplayName,
} from "@/api/authApi";
import { getAllChallenges } from "@/api/challengeApi";
import { getMyProgress } from "@/api/progressApi";

export default function ProfileScreen() {
  const { user } = useAuth();

  const [savedName, setSavedName] = useState(
    user?.displayName ?? ""
  );
  const [name, setName] = useState(savedName);
  const [editing, setEditing] = useState(false);

  const [pendingAction, setPendingAction] =
    useState<"name" | "logout" | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    inProgress: 0,
  });
  const [progressLoading, setProgressLoading] = useState(true);
  const [progressError, setProgressError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const busy = pendingAction !== null;
  const trimmedName = name.trim();

  const canSave =
    trimmedName.length > 0 &&
    trimmedName.length <= 40 &&
    trimmedName !== savedName &&
    !busy;

  const percentage =
    stats.total > 0
      ? Math.round((stats.completed / stats.total) * 100)
      : 0;

  const notStarted =
    stats.total - stats.completed - stats.inProgress;

  const initial = (savedName.trim() || user?.email || "?")
    .charAt(0)
    .toUpperCase();

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadProgress() {
        setProgressLoading(true);
        setProgressError("");

        try {
          const [challenges, progress] = await Promise.all([
            getAllChallenges(),
            getMyProgress(),
          ]);

          // deleted challenges are excluded from the totals
          const completed = challenges.filter(
            (challenge) =>
              progress[challenge.id]?.status === "completed"
          ).length;

          const inProgress = challenges.filter(
            (challenge) =>
              progress[challenge.id]?.status === "in_progress"
          ).length;

          if (active) {
            setStats({
              total: challenges.length,
              completed,
              inProgress,
            });
          }
        } catch {
          if (active) {
            setProgressError(
              "Kunne ikke hente progresjonen. Prøv igjen."
            );
          }
        } finally {
          if (active) {
            setProgressLoading(false);
          }
        }
      }

      void loadProgress();

      return () => {
        active = false;
      };
    }, [user?.uid, retryCount])
  );

  function handleEdit() {
    setName(savedName);
    setError("");
    setMessage("");
    setEditing(true);
  }

  function handleCancel() {
    if (busy) return;

    setName(savedName);
    setError("");
    setMessage("");
    setEditing(false);
  }

  async function handleSaveName() {
    if (busy) return;

    setError("");
    setMessage("");

    if (!trimmedName || trimmedName.length > 40) {
      setError("Navnet må inneholde mellom 1 og 40 tegn.");
      return;
    }

    setPendingAction("name");

    try {
      const displayName = await updateDisplayName(name);

      setSavedName(displayName);
      setName(displayName);
      setEditing(false);
      setMessage("Navnet er oppdatert.");
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPendingAction(null);
    }
  }

  async function handleLogout() {
    if (busy) return;

    setError("");
    setMessage("");
    setPendingAction("logout");

    try {
      await logout();
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text className="text-sm font-semibold tracking-wide text-coal">
        ChallengeResolver
      </Text>

      <View className="flex-row items-center gap-4">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-coal">
          <Text className="text-3xl font-bold text-ivory">
            {initial}
          </Text>
        </View>

        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-2">
            <Text className="shrink text-2xl font-bold text-coal">
              {savedName || "Ingen visningsnavn"}
            </Text>

            {!editing ? (
              <Pressable
                className="h-11 w-11 items-center justify-center rounded-lg active:bg-[#EDE8DC]"
                accessibilityRole="button"
                accessibilityLabel={
                  savedName ? "Rediger navn" : "Legg til navn"
                }
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={handleEdit}
              >
                <Ionicons
                  name="create-outline"
                  size={24}
                  color="#202020"
                />
              </Pressable>
            ) : null}
          </View>

          <Text className="text-base text-coal/70">
            {user?.email}
          </Text>
        </View>
      </View>

      {editing ? (
        <View className="gap-4 rounded-xl border border-coal/30 p-5">
          <Text className="text-base font-semibold text-coal">
            Visningsnavn
          </Text>

          <TextInput
            className="min-h-12 rounded-lg border border-coal/50 bg-ivory px-4 py-3 text-base text-coal"
            value={name}
            placeholder="Skriv navnet ditt"
            placeholderTextColor="#737373"
            accessibilityLabel="Visningsnavn"
            maxLength={40}
            autoCapitalize="words"
            autoCorrect={false}
            autoFocus
            editable={!busy}
            onChangeText={(value) => {
              setName(value);
              setError("");
              setMessage("");
            }}
          />

          <Text className="text-sm leading-5 text-coal/70">
            Navnet brukes på nye kommentarer, likes og
            utfordringer du oppretter.
          </Text>

          <View className="flex-row flex-wrap gap-3">
            <Pressable
              className={
                canSave
                  ? "min-h-12 items-center justify-center rounded-lg bg-royal px-5 py-3"
                  : "min-h-12 items-center justify-center rounded-lg bg-royal px-5 py-3 opacity-40"
              }
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSave }}
              disabled={!canSave}
              onPress={handleSaveName}
            >
              <Text className="text-base font-semibold text-white">
                {pendingAction === "name"
                  ? "Lagrer …"
                  : "Lagre navn"}
              </Text>
            </Pressable>

            <Pressable
              className="min-h-12 items-center justify-center rounded-lg border border-coal/50 px-5 py-3"
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={handleCancel}
            >
              <Text className="text-base font-semibold text-coal">
                Avbryt
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {error ? (
        <Text
          className="text-base text-red-700"
          accessibilityRole="alert"
        >
          {error}
        </Text>
      ) : null}

      {message ? (
        <Text className="text-base text-green-800">
          {message}
        </Text>
      ) : null}

      <View className="gap-5 rounded-2xl bg-coal p-6">
        <Text className="text-2xl font-bold text-ivory">
          Din progresjon
        </Text>

        {progressLoading ? (
          <View className="items-center gap-3 py-5">
            <ActivityIndicator color="#F7F3E8" />
            <Text className="text-base text-ivory">
              Henter progresjon …
            </Text>
          </View>
        ) : progressError ? (
          <View className="gap-4">
            <Text
              className="text-base text-red-300"
              accessibilityRole="alert"
            >
              {progressError}
            </Text>

            <Pressable
              className="min-h-11 self-start items-center justify-center rounded-lg border border-ivory/60 px-4 py-2"
              accessibilityRole="button"
              onPress={() => setRetryCount((count) => count + 1)}
            >
              <Text className="font-semibold text-ivory">
                Prøv igjen
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text className="text-base leading-6 text-ivory">
              {`${stats.completed} av ${stats.total} tilgjengelige utfordringer fullført`}
            </Text>

            <View className="flex-row items-center gap-3">
              <View
                className="h-4 flex-1 overflow-hidden rounded-full bg-[#D9D9D9]"
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel="Andel fullførte utfordringer"
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: percentage,
                  text: `${stats.completed} av ${stats.total} tilgjengelige utfordringer fullført`,
                }}
              >
                {/* dynamic width remains a regular React Native style. */}
                <View
                  className="h-full rounded-full bg-royal"
                  style={{ width: `${percentage}%` }}
                />
              </View>

              <Text className="text-base font-semibold text-ivory">
                {percentage} %
              </Text>
            </View>

            {stats.total === 0 ? (
              <Text className="text-base text-ivory/80">
                Ingen utfordringer tilgjengelig ennå.
              </Text>
            ) : (
              <View className="flex-row border-t border-ivory/30 pt-5">
                <View className="flex-1 items-center gap-2">
                  <Text className="text-xs text-ivory/80">
                    Fullført
                  </Text>
                  <Text className="text-3xl font-bold text-ivory">
                    {stats.completed}
                  </Text>
                </View>

                <View className="flex-1 items-center gap-2 border-x border-ivory/30">
                  <Text className="text-xs text-ivory/80">
                    Pågår
                  </Text>
                  <Text className="text-3xl font-bold text-ivory">
                    {stats.inProgress}
                  </Text>
                </View>

                <View className="flex-1 items-center gap-2">
                  <Text className="text-xs text-ivory/80">
                    Ikke startet
                  </Text>
                  <Text className="text-3xl font-bold text-ivory">
                    {notStarted}
                  </Text>
                </View>
              </View>
            )}
          </>
        )}
      </View>

      <Pressable
        className={
          busy
            ? "min-h-12 flex-row items-center justify-center gap-3 rounded-xl border border-coal/60 px-5 py-3 opacity-40"
            : "min-h-12 flex-row items-center justify-center gap-3 rounded-xl border border-coal/60 px-5 py-3 active:bg-[#EDE8DC]"
        }
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={handleLogout}
      >
        <Ionicons
          name="log-out-outline"
          size={23}
          color="#202020"
        />

        <Text className="text-base font-semibold text-coal">
          {pendingAction === "logout"
            ? "Logger ut …"
            : "Logg ut"}
        </Text>
      </Pressable>
    </ScrollView>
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
    gap: 28,
    width: "100%",
    maxWidth: 800,
    alignSelf: "center",
  },
});