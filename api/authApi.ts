import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth } from "@/firebaseConfig";

// creates the account and saves the display name.
export async function register(
  email: string,
  password: string,
  name: string
) {
  const displayName = name.trim();

  if (!displayName || displayName.length > 40) {
    throw new Error("Navnet må inneholde mellom 1 og 40 tegn.");
  }

  const { user } = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  await updateProfile(user, {
    displayName,
  });
}

export async function login(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

// Firebase handles googles popup flow on web.
export async function loginWithGoogleWeb() {
  const provider = new GoogleAuthProvider();

  provider.setCustomParameters({
    prompt: "select_account",
  });

  await signInWithPopup(auth, provider);
}

// AuthSession obtains the google ID token, firebase verifies it.
export async function signInWithGoogleIdToken(
  idToken: string
): Promise<void> {
  if (!idToken.trim()) {
    throw new Error(
      "Google-innloggingen manglet et ID-token. Prøv igjen."
    );
  }

  const credential = GoogleAuthProvider.credential(idToken);

  await signInWithCredential(auth, credential);
}

export async function logout() {
  await signOut(auth);
}

// updates the authenticated users display name.
export async function updateDisplayName(
  name: string
): Promise<string> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Du må være innlogget.");
  }

  const displayName = name.trim();

  if (!displayName || displayName.length > 40) {
    throw new Error("Navnet må inneholde mellom 1 og 40 tegn.");
  }

  await updateProfile(user, {
    displayName,
  });

  return displayName;
}

// converts firebase errors into user-facing messages.
export function getAuthErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    return error instanceof Error
      ? error.message
      : "Noe gikk galt. Prøv igjen.";
  }

  switch (error.code) {
    case "auth/invalid-email":
      return "Skriv inn en gyldig e-postadresse.";

    case "auth/email-already-in-use":
      return "E-postadressen er allerede registrert.";

    case "auth/weak-password":
      return "Passordet er for svakt. Prøv et lengre passord.";

    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Feil e-postadresse eller passord.";

    case "auth/too-many-requests":
      return "For mange forsøk. Vent litt før du prøver igjen.";

    case "auth/network-request-failed":
      return "Kunne ikke koble til. Sjekk internettforbindelsen.";

    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google-innloggingen ble avbrutt.";

    case "auth/popup-blocked":
      return "Nettleseren blokkerte innloggingsvinduet. Tillat popup-vinduer og prøv igjen.";

    case "auth/unauthorized-domain":
      return "Denne nettadressen er ikke godkjent for innlogging i Firebase.";

    case "auth/operation-not-allowed":
      return "Denne innloggingsmetoden er ikke aktivert i Firebase.";

    case "auth/account-exists-with-different-credential":
      return "Du har allerede en konto med en annen innloggingsmetode. Bruk den metoden først.";

    default:
      return "Kunne ikke fullføre handlingen. Prøv igjen.";
  }
}