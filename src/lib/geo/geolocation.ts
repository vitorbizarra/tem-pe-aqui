export type Coordinates = {
  lat: number;
  lng: number;
  /** Accuracy radius in meters reported by the device. */
  accuracy: number;
};

export class GeolocationFailure extends Error {
  constructor(
    public readonly reason: "unsupported" | "denied" | "unavailable" | "timeout",
    message: string,
  ) {
    super(message);
    this.name = "GeolocationFailure";
  }
}

// GeolocationPositionError codes (spec values; the constants are not available on the server).
const PERMISSION_DENIED = 1;
const POSITION_UNAVAILABLE = 2;

/** Portuguese, user-facing message for a GeolocationPositionError code. */
export function geolocationFailureFromCode(code: number): GeolocationFailure {
  if (code === PERMISSION_DENIED) {
    return new GeolocationFailure(
      "denied",
      "Você não permitiu o acesso à localização. Para usar “perto de mim”, libere a localização nas configurações do navegador.",
    );
  }
  if (code === POSITION_UNAVAILABLE) {
    return new GeolocationFailure(
      "unavailable",
      "Não foi possível descobrir sua localização agora. Confira se o GPS está ligado e tente de novo.",
    );
  }
  return new GeolocationFailure("timeout", "A localização demorou demais para responder. Tente de novo.");
}

/**
 * Asks the browser for the current position. Only call this from a user
 * action (button tap): the permission prompt must never appear on page load.
 */
export function getCurrentPosition(options: PositionOptions = {}): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new GeolocationFailure("unsupported", "Seu navegador não informa a localização."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }),
      (error) => reject(geolocationFailureFromCode(error.code)),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000, ...options },
    );
  });
}
