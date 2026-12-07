import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ChallengeCard from "@/components/ChallengeCard";
import ChallengeForm from "@/components/ChallengeForm";
import {
  createChallenge,
  getAllChallenges,
} from "@/api/challengeApi";
import { getMyProgress } from "@/api/progressApi";
import type {
  ChallengeData,
  NewChallengeData,
} from "@/utils/challengesData";
import type {
  ChallengeProgressData,
  ChallengeStatus,
} from "@/utils/progressData";

type StatusFilter = "all" | ChallengeStatus;

const filters: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Alle" },
  { value: "not_started", label: "Ikke startet" },
  { value: "in_progress", label: "Pågår" },
  { value: "completed", label: "Fullført" },
];

export default function ChallengesScreen() {
  const [challenges, setChallenges] = useState<ChallengeData[]>([]);
  const [progress, setProgress] = useState<
    Record<string, ChallengeProgressData>
  >({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [formVisible, setFormVisible] = useState(false);
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [availableWidth, setAvailableWidth] = useState(0);

  // measure the card area rather than the entire browser window
  const columns =
    Platform.OS === "web" && availableWidth >= 700 ? 2 : 1;

  const loadChallenges = useCallback(async () => {
    setError("");

    try {
      const [items, userProgress] = await Promise.all([
        getAllChallenges(),
        getMyProgress(),
      ]);

      setChallenges(items);
      setProgress(userProgress);
    } catch {
      setError("Kunne ikke hente utfordringene. Prøv igjen.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadChallenges();
    }, [loadChallenges])
  );

  async function handleRefresh() {
    setRefreshing(true);
    await loadChallenges();
    setRefreshing(false);
  }

  async function handleNewChallenge(values: NewChallengeData) {
    await createChallenge(values);

    // closing a Modal does not trigger useFocusEffect
    await loadChallenges();
  }

  const filteredChallenges = challenges.filter((challenge) => {
    const status = progress[challenge.id]?.status ?? "not_started";

    return statusFilter === "all" || status === statusFilter;
  });

  const selectedFilterLabel = filters.find(
    (filter) => filter.value === statusFilter
  )?.label;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-ivory">
        <ActivityIndicator size="large" color="#3155D9" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-ivory">
      <View
        style={styles.container}
        onLayout={(event) =>
          setAvailableWidth(event.nativeEvent.layout.width)
        }
      >
        <FlatList
          // flatList must remount when the column count changes
          key={`columns-${columns}`}
          style={styles.flatList}
          numColumns={columns}
          data={filteredChallenges}
          extraData={progress}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const personalProgress = progress[item.id];

            return (
              <View
                style={{
                  width: columns === 2 ? "50%" : "100%",
                }}
              >
                <ChallengeCard
                  challenge={item}
                  status={
                    personalProgress?.status ?? "not_started"
                  }
                  imagePath={personalProgress?.imagePath}
                />
              </View>
            );
          }}
          ListHeaderComponent={
            <View className="gap-5 px-4 pb-2 pt-6">
              <Text className="text-sm font-semibold tracking-wide text-coal">
                ChallengeResolver
              </Text>

              <Text className="text-3xl font-bold text-coal">
                Utfordringer
              </Text>

              <View className="flex-row flex-wrap items-center justify-between gap-3">
                <Pressable
                  className="min-h-12 flex-row items-center gap-2 rounded-xl border border-coal/50 px-4 py-3 active:bg-[#EDE8DC]"
                  accessibilityRole="button"
                  accessibilityLabel={`Filter: ${selectedFilterLabel}`}
                  accessibilityState={{
                    expanded: filtersVisible,
                  }}
                  onPress={() =>
                    setFiltersVisible((current) => !current)
                  }
                >
                  <Ionicons
                    name="filter-outline"
                    size={20}
                    color="#202020"
                  />

                  <Text className="text-base font-medium text-coal">
                    Filter: {selectedFilterLabel}
                  </Text>

                  <Ionicons
                    name={
                      filtersVisible
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={16}
                    color="#202020"
                  />
                </Pressable>

                <Pressable
                  className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-royal px-4 py-3 active:opacity-80"
                  accessibilityRole="button"
                  accessibilityLabel="Opprett utfordring"
                  onPress={() => setFormVisible(true)}
                >
                  <Ionicons
                    name="add"
                    size={22}
                    color="#fff"
                  />

                  <Text className="text-base font-semibold text-white">
                    Opprett
                  </Text>
                </Pressable>
              </View>

              {filtersVisible ? (
                <View className="flex-row flex-wrap gap-2">
                  {filters.map((filter) => {
                    const selected =
                      statusFilter === filter.value;

                    return (
                      <Pressable
                        key={filter.value}
                        className={
                          selected
                            ? "min-h-11 justify-center rounded-lg border border-royal bg-royal px-4 py-2"
                            : "min-h-11 justify-center rounded-lg border border-coal/40 bg-ivory px-4 py-2"
                        }
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => {
                          setStatusFilter(filter.value);
                          setFiltersVisible(false);
                        }}
                      >
                        <Text
                          className={
                            selected
                              ? "text-sm font-semibold text-white"
                              : "text-sm font-medium text-coal"
                          }
                        >
                          {filter.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {error ? (
                <View className="gap-3">
                  <Text
                    className="text-base text-red-700"
                    accessibilityRole="alert"
                  >
                    {error}
                  </Text>

                  <Pressable
                    className="min-h-11 self-start justify-center rounded-lg border border-royal px-4 py-2"
                    accessibilityRole="button"
                    onPress={() => void loadChallenges()}
                  >
                    <Text className="font-semibold text-royal">
                      Prøv igjen
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            error ? null : (
              <Text className="m-6 text-center text-base text-coal">
                {challenges.length === 0
                  ? "Ingen utfordringer ennå. Trykk Opprett for å lage en."
                  : "Ingen utfordringer med denne statusen."}
              </Text>
            )
          }
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#3155D9"
              colors={["#3155D9"]}
            />
          }
        />
      </View>

      <ChallengeForm
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        onSubmit={handleNewChallenge}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // explicit width prevents the measured area shrinking to one card
  container: {
    flex: 1,
    width: "100%",
    paddingHorizontal: Platform.OS === "web" ? 24 : 0,
  },
  flatList: {
    flex: 1,
    width: "100%",
  },
  list: {
    flexGrow: 1,
    paddingBottom: 32,
    width: "100%",
  },
});