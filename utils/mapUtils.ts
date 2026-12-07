import type { StyleProp, ViewStyle } from "react-native";
import type { ChallengeData } from "@/utils/challengesData";

export type ChallengesMapViewProps = {
  challenges: ChallengeData[];
  style?: StyleProp<ViewStyle>;
};

// Oslo is shown when no challenges have valid coordinates
const DEFAULT_REGION = {
  latitude: 59.9139,
  longitude: 10.7522,
  latitudeDelta: 0.15,
  longitudeDelta: 0.15,
};

// invalid coordinates must not be passed to the map
export function getChallengesWithLocation(
  challenges: ChallengeData[]
): ChallengeData[] {
  return challenges.filter((challenge) => {
    const location = challenge.targetLocation;

    return (
      location != null &&
      Number.isFinite(location.latitude) &&
      location.latitude >= -90 &&
      location.latitude <= 90 &&
      Number.isFinite(location.longitude) &&
      location.longitude >= -180 &&
      location.longitude <= 180
    );
  });
}

// calculate a region that includes all challenge locations
export function getRegionForChallenges(
  challenges: ChallengeData[]
) {
  const locations = getChallengesWithLocation(challenges).map(
    (challenge) => challenge.targetLocation
  );

  if (locations.length === 0) {
    return DEFAULT_REGION;
  }

  const latitudes = locations.map((location) => location.latitude);
  const longitudes = locations.map((location) => location.longitude);

  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);

  return {
    latitude: (minLatitude + maxLatitude) / 2,
    longitude: (minLongitude + maxLongitude) / 2,

    // add padding and prevent excessive zoom for a single location
    latitudeDelta: Math.max(
      (maxLatitude - minLatitude) * 1.5,
      0.02
    ),
    longitudeDelta: Math.max(
      (maxLongitude - minLongitude) * 1.5,
      0.02
    ),
  };
}