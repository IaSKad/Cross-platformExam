import { useRef, useState } from "react";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Device from "expo-device";
import * as ImagePicker from "expo-image-picker";
import {
  ActivityIndicator,
  Button,
  Image,
  Modal,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";

type ImageSelectorProps = {
  imageUri: string | null;
  onChange: (uri: string | null) => void;
  disabled?: boolean;
};

// follows the demo, CameraView in a Modal and gallery selection.
export default function ImageSelector({
  imageUri,
  onChange,
  disabled = false,
}: ImageSelectorProps) {
  const [cameraVisible, setCameraVisible] = useState(false);
  const [facing, setFacing] = useState<"back" | "front">("back");
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState("");

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);

  const isSimulator = Platform.OS !== "web" && !Device.isDevice;

  function closeCamera() {
    if (capturing) return;

    setCameraVisible(false);
    setReady(false);
  }

  async function pickFromGallery() {
    if (disabled) return;

    setError("");

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.5,
      });

      if (!result.canceled && result.assets[0]) {
        onChange(result.assets[0].uri);
      }
    } catch {
      setError("Kunne ikke åpne bildevelgeren.");
    }
  }

  async function askPermission() {
    try {
      const result = await requestPermission();

      if (!result.granted) {
        setError(
          "Kameratilgang ble avslått. Tillat kamera i innstillingene, eller velg et bilde."
        );
        setCameraVisible(false);
      }
    } catch {
      setError(
        "Kunne ikke be om kameratilgang. Prøv å velge et bilde."
      );
      setCameraVisible(false);
    }
  }

  async function captureImage() {
    if (!ready || capturing || !cameraRef.current) return;

    setCapturing(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
      });

      if (photo?.uri) {
        onChange(photo.uri);
        setCameraVisible(false);
        setReady(false);
      }
    } catch {
      setError(
        "Kunne ikke ta bildet. Prøv igjen eller velg et bilde."
      );
      setCameraVisible(false);
    } finally {
      setCapturing(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Button
          title="Ta bilde"
          disabled={disabled}
          onPress={() => {
            setError("");
            setReady(false);
            setCameraVisible(true);
          }}
        />

        <Button
          title="Velg bilde"
          disabled={disabled}
          onPress={pickFromGallery}
        />
      </View>

      {imageUri ? (
        <View style={styles.container}>
          <Image
            source={{ uri: imageUri }}
            style={styles.preview}
            resizeMode="contain"
            accessibilityLabel="Valgt bevisbilde"
          />

          <Button
            title="Fjern valgt bilde"
            disabled={disabled}
            onPress={() => onChange(null)}
          />
        </View>
      ) : (
        <Text>Ingen bilder valgt.</Text>
      )}

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Modal
        visible={cameraVisible}
        animationType="slide"
        onRequestClose={closeCamera}
      >
        <View style={styles.cameraContainer}>
          {isSimulator ? (
            <Text style={styles.cameraText}>
              Kamera er ikke tilgjengelig i denne simulatoren.
              Bruk bildevelgeren.
            </Text>
          ) : !permission ? (
            <ActivityIndicator color="white" />
          ) : !permission.granted ? (
            <View style={styles.permission}>
              <Text style={styles.cameraText}>
                Appen trenger kameratilgang for å ta bevisbilder.
              </Text>

              <Button
                title="Gi kameratilgang"
                onPress={askPermission}
              />
            </View>
          ) : (
            // remount after switching cameras so readiness is checked again.
            <CameraView
              key={facing}
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing={facing}
              onCameraReady={() => setReady(true)}
              onMountError={() => {
                setError(
                  "Kunne ikke starte kameraet. Prøv bildevelgeren."
                );
                setCameraVisible(false);
              }}
            />
          )}

          <View style={styles.controls}>
            <Button
              title="Lukk"
              onPress={closeCamera}
              disabled={capturing}
            />

            <Button
              title={capturing ? "Tar bilde …" : "Ta bilde"}
              onPress={captureImage}
              disabled={!ready || capturing || isSimulator}
            />

            <Button
              title="Bytt kamera"
              disabled={!ready || capturing || isSimulator}
              onPress={() => {
                setReady(false);
                setFacing((current) =>
                  current === "back" ? "front" : "back"
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-around",
    gap: 8,
  },
  preview: {
    width: "100%",
    height: 300,
    backgroundColor: "#e5e7eb",
    borderRadius: 8,
  },
  error: {
    color: "#b91c1c",
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: "black",
    justifyContent: "center",
  },
  cameraText: {
    color: "white",
    textAlign: "center",
    padding: 24,
  },
  permission: {
    gap: 16,
  },
  controls: {
    position: "absolute",
    bottom: 40,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 8,
  },
});