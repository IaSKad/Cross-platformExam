import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Button,
  StyleSheet,
  Text,
  View,
} from "react-native";
import ChallengesMapView from "@/components/ChallengesMapView";
import { getAllChallenges } from "@/api/challengeApi";
import { getChallengesWithLocation } from "@/utils/mapUtils";
import type { ChallengeData } from "@/utils/challengesData";

export default function MapScreen() {
  const [challenges, setChallenges] = useState<ChallengeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadChallenges() {
        setLoading(true);
        setError("");

        try {
          const data = await getAllChallenges();

          if (active) {
            setChallenges(data);
          }
        } catch {
          if (active) {
            setError(
              "Kunne ikke hente utfordringene til kartet. Prøv igjen."
            );
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      // reload when the tab opens so new challenges appear
      void loadChallenges();

      return () => {
        active = false;
      };
    }, [retryCount])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Henter utfordringer …</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>

        <Button
          title="Prøv igjen"
          onPress={() => setRetryCount((count) => count + 1)}
        />
      </View>
    );
  }

  const locatedCount =
    getChallengesWithLocation(challenges).length;

  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          {locatedCount === 0
            ? "Ingen utfordringer med gyldig posisjon ennå."
            : `${locatedCount} ${
                locatedCount === 1 ? "utfordring" : "utfordringer"
              } på kartet. Trykk på en markør for mer informasjon.`}
        </Text>
      </View>

      <ChallengesMapView
        challenges={challenges}
        style={styles.map}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    padding: 24,
    gap: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  banner: {
    padding: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  bannerText: {
    color: "#333",
    textAlign: "center",
  },
  map: {
    flex: 1,
  },
  error: {
    color: "#b91c1c",
    textAlign: "center",
  },
});