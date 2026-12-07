import { useEffect, useRef, useState } from "react";
import { Platform, Text } from "react-native";
import ActionButton from "@/components/ActionButton";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import {
  getAuthErrorMessage,
  signInWithGoogleIdToken,
} from "@/api/authApi";

WebBrowser.maybeCompleteAuthSession();

type GoogleSignInButtonProps = {
  disabled: boolean;
  onPendingChange: (pending: boolean) => void;
  onError: (message: string) => void;
};

export default function GoogleSignInButton(
  props: GoogleSignInButtonProps
) {
  const iosClientId =
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();

  if (Platform.OS !== "ios") {
    return null;
  }

  if (!iosClientId) {
    return (
      <Text style={{ color: "#b91c1c" }}>
        Google-innlogging mangler iOS Client ID i .env.
      </Text>
    );
  }

  return <IOSGoogleSignInButton {...props} clientId={iosClientId} />;
}

function IOSGoogleSignInButton({
  disabled,
  onPendingChange,
  onError,
  clientId,
}: GoogleSignInButtonProps & { clientId: string }) {
  const [busy, setBusy] = useState(false);

  // must match the google URL scheme registered in app.json.
  const redirectUri = makeRedirectUri({
    native: `${clientId.split(".").reverse().join(".")}:/`,
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    iosClientId: clientId,
    redirectUri,
    responseType: "code",
    scopes: ["openid", "profile", "email"],
    extraParams: {
      prompt: "select_account",
    },
  });

  // prevent processing the same response again after a rerender.
  const handledResponse = useRef<typeof response>(null);

  useEffect(() => {
    if (!response || handledResponse.current === response) return;

    handledResponse.current = response;

    async function finishLogin() {
      try {
        if (response?.type === "success") {
          // The Google hook exchanges the code using PKCE.
          const idToken = response.authentication?.idToken;

          if (!idToken) {
            throw new Error(
              "Google-innloggingen manglet et ID-token. Prøv igjen."
            );
          }

          await signInWithGoogleIdToken(idToken);
        } else if (
          response?.type === "cancel" ||
          response?.type === "dismiss"
        ) {
          onError("Google-innloggingen ble avbrutt.");
        } else {
          onError("Kunne ikke logge inn med Google. Prøv igjen.");
        }
      } catch (error) {
        onError(getAuthErrorMessage(error));
      } finally {
        setBusy(false);
        onPendingChange(false);
      }
    }

    void finishLogin();
  }, [response, onError, onPendingChange]);

  async function handlePress() {
    if (disabled || busy || !request) return;

    onError("");
    setBusy(true);
    onPendingChange(true);

    try {
      // the response effect finishes Firebase login after the redirect.
      await promptAsync();
    } catch {
      onError("Kunne ikke åpne Google-innloggingen. Prøv igjen.");
      setBusy(false);
      onPendingChange(false);
    }
  }
return (
  <ActionButton
    title={busy ? "Logger inn med Google …" : "Logg inn med Google"}
    variant="secondary"
    onPress={handlePress}
    disabled={disabled || busy || !request}
  />
);
}