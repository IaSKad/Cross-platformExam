import { useState } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  GoogleMap,
  InfoWindowF,
  MarkerF,
  useJsApiLoader,
} from "@react-google-maps/api";
import {
  getChallengesWithLocation,
  getRegionForChallenges,
  type ChallengesMapViewProps,
} from "@/utils/mapUtils";

export default function ChallengesMapView(
  props: ChallengesMapViewProps
) {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <View style={[styles.center, props.style]}>
        <Text style={styles.error}>
          Google Maps-nøkkelen mangler. Legg til
          EXPO_PUBLIC_GOOGLE_MAPS_API_KEY i .env og start Expo
          på nytt.
        </Text>
      </View>
    );
  }

  return <WebMap {...props} apiKey={apiKey} />;
}

function WebMap({
  challenges,
  style,
  apiKey,
}: ChallengesMapViewProps & { apiKey: string }) {
  const router = useRouter();

  const [activeChallengeId, setActiveChallengeId] =
    useState<string | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: apiKey,
  });

  const locatedChallenges = getChallengesWithLocation(challenges);
  const region = getRegionForChallenges(challenges);

  const activeChallenge = locatedChallenges.find(
    (challenge) => challenge.id === activeChallengeId
  );

  // remount when locations change so the map fits the updated markers
  const mapKey = locatedChallenges
    .map(
      (challenge) =>
        `${challenge.id}:${challenge.targetLocation.latitude}:${challenge.targetLocation.longitude}`
    )
    .join(",");

  function fitAllMarkers(map: google.maps.Map) {
    if (locatedChallenges.length === 0) return;

    if (locatedChallenges.length === 1) {
      const location = locatedChallenges[0].targetLocation;

      map.setCenter({
        lat: location.latitude,
        lng: location.longitude,
      });
      map.setZoom(14);
      return;
    }

    const bounds = new google.maps.LatLngBounds();

    locatedChallenges.forEach((challenge) => {
      bounds.extend({
        lat: challenge.targetLocation.latitude,
        lng: challenge.targetLocation.longitude,
      });
    });

    map.fitBounds(bounds);
  }

  if (loadError) {
    return (
      <View style={[styles.center, style]}>
        <Text style={styles.error}>
          Kunne ikke laste kartet. Sjekk forbindelsen,
          Google Maps-nøkkelen og at Maps JavaScript API er
          aktivert.
        </Text>
      </View>
    );
  }

  if (!isLoaded) {
    return (
      <View style={[styles.center, style]}>
        <ActivityIndicator size="large" />
        <Text>Laster kart …</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <GoogleMap
        key={mapKey}
        mapContainerStyle={mapContainerStyle}
        center={{
          lat: region.latitude,
          lng: region.longitude,
        }}
        zoom={12}
        onLoad={fitAllMarkers}
      >
        {locatedChallenges.map((challenge) => (
          <MarkerF
            key={challenge.id}
            position={{
              lat: challenge.targetLocation.latitude,
              lng: challenge.targetLocation.longitude,
            }}
            onClick={() => setActiveChallengeId(challenge.id)}
          />
        ))}

        {activeChallenge ? (
          <InfoWindowF
            position={{
              lat: activeChallenge.targetLocation.latitude,
              lng: activeChallenge.targetLocation.longitude,
            }}
            onCloseClick={() => setActiveChallengeId(null)}
          >
            {/* Google Maps popups on web use HTML elements. */}
            <div style={popupStyles.container}>
              <p style={popupStyles.title}>
                {activeChallenge.title}
              </p>

              <p>Opprettet av: {activeChallenge.authorName}</p>

              <button
                type="button"
                style={popupStyles.button}
                onClick={() =>
                  router.push({
                    pathname: "/challengeDetails/[id]",
                    params: { id: activeChallenge.id },
                  })
                }
              >
                Se utfordring →
              </button>
            </div>
          </InfoWindowF>
        ) : null}
      </GoogleMap>
    </View>
  );
}

const mapContainerStyle = {
  position: "absolute" as const,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
};

// HTML elements use CSS styles instead of React Native styles.
const popupStyles = {
  container: {
    maxWidth: 240,
    padding: 4,
    color: "#111",
    fontFamily: "system-ui, sans-serif",
  },
  title: {
    margin: "0 0 8px",
    fontSize: 16,
    fontWeight: 700,
  },
  button: {
    minHeight: 44,
    padding: "8px 12px",
    border: "none",
    borderRadius: 6,
    backgroundColor: "#0066cc",
    color: "#fff",
    cursor: "pointer",
  },
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 300,
  },
  center: {
    flex: 1,
    minHeight: 300,
    padding: 24,
    gap: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  error: {
    color: "#b91c1c",
    textAlign: "center",
  },
});