import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useAuth } from "@/context/AuthContext";

// keeps the main screen behind directly opened detail screens
export const unstable_settings = {
  anchor: "(tabs)",
};

// same loading -> authentication -> stack pattern as the demo
export default function ProtectedLayout() {
  const { user, loading } = useAuth();
  if (loading) {
    return <View style={styles.loading}><ActivityIndicator size="large" /></View>;
  }
  if (!user) return <Redirect href="/auth" />;

  return (
    <Stack screenOptions={{
    headerStyle: { backgroundColor: "#F7F3E8" },
    headerTintColor: "#202020",
    headerShadowVisible: false,
    contentStyle: { backgroundColor: "#F7F3E8" },
  }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Hjem" }} />
      <Stack.Screen name="challengeDetails/[id]" options={{ title: "Utfordringsdetaljer" }} />
      <Stack.Screen name="resolveChallenge/[id]" options={{ title: "Løs utfordring" }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
});
