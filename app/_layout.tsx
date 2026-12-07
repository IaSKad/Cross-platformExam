import "../global.css";
import { Stack } from "expo-router";
import { AuthProvider } from "@/context/AuthContext";

// the provider wraps the navigator; the auth guard lives in the protected layout
export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack>
        <Stack.Screen
          name="(protected)"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="auth"
          options={{ title: "Innlogging" }}
        />
      </Stack>
    </AuthProvider>
  );
}