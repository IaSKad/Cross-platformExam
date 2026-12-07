import MapView, { Marker } from "react-native-maps";
import { useRouter } from "expo-router";
import {
  getChallengesWithLocation,
  getRegionForChallenges,
  type ChallengesMapViewProps,
} from "@/utils/mapUtils";

export default function ChallengesMapView({
  challenges,
  style,
}: ChallengesMapViewProps) {
  const router = useRouter();

  const locatedChallenges = getChallengesWithLocation(challenges);

  // Remount when locations change so initialRegion is recalculated.
  const mapKey = locatedChallenges
    .map(
      (challenge) =>
        `${challenge.id}:${challenge.targetLocation.latitude}:${challenge.targetLocation.longitude}`
    )
    .join(",");

  return (
    <MapView
      key={mapKey}
      style={[{ flex: 1 }, style]}
      initialRegion={getRegionForChallenges(challenges)}
    >
      {locatedChallenges.map((challenge) => (
        <Marker
          key={challenge.id}
          coordinate={challenge.targetLocation}
          title={challenge.title}
          description="Trykk på informasjonsboksen for å åpne"
          onCalloutPress={() =>
            router.push({
              pathname: "/challengeDetails/[id]",
              params: { id: challenge.id },
            })
          }
        />
      ))}
    </MapView>
  );
}