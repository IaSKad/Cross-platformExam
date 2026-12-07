import * as Location from "expo-location";
import type { ChallengeLocation } from "@/utils/challengesData";

// records whether the coordinates came from GPS or manual testing.
export interface CheckedLocation extends ChallengeLocation {
  source: "gps" | "mock";
}

export class LocationPermissionDeniedError extends Error {
  constructor() {
    super(
      "Posisjonstillatelse ble avslått. Tillat posisjon i innstillingene, eller bruk testposisjon."
    );
    this.name = "LocationPermissionDeniedError";
  }
}

export class InvalidCoordinatesError extends Error {
  constructor() {
    super(
      "Breddegrad må være mellom -90 og 90, og lengdegrad mellom -180 og 180."
    );
    this.name = "InvalidCoordinatesError";
  }
}

// used by both real and simulated positions
function validateCoordinates(latitude: number, longitude: number) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new InvalidCoordinatesError();
  }
}

// same permission and location flow as Session 11
// an address lookup is unnecessary for radius verification
export async function getCurrentLocation(): Promise<CheckedLocation> {
  const { status } = await Location.requestForegroundPermissionsAsync();

  if (status !== "granted") {
    throw new LocationPermissionDeniedError();
  }

  const position = await Location.getCurrentPositionAsync({});
  const { latitude, longitude } = position.coords;

  validateCoordinates(latitude, longitude);

  return { latitude, longitude, source: "gps" };
}

// creates a simulated position without requesting GPS permission
export async function getMockLocation(
  latitude: number,
  longitude: number
): Promise<CheckedLocation> {
  validateCoordinates(latitude, longitude);

  return { latitude, longitude, source: "mock" };
}

// exam-specific addition, distance in metres using the haversine formula
export function getDistanceMeters(
  target: ChallengeLocation,
  current: ChallengeLocation
): number {
  const earthRadius = 6371000;

  function toRadians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }

  const latitudeDifference = toRadians(
    current.latitude - target.latitude
  );
  const longitudeDifference = toRadians(
    current.longitude - target.longitude
  );

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(target.latitude)) *
      Math.cos(toRadians(current.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  // prevents rounding errors from producing an invalid result
  const clampedA = Math.min(1, Math.max(0, a));

  return (
    2 *
    earthRadius *
    Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA))
  );
}