export interface KalmanState {
  lat: number;
  lng: number;
  variance: number;
}

export class KalmanFilter1D {
  private estimate: number;
  private errorEstimate: number;
  private readonly processNoise: number;
  private readonly measurementNoise: number;

  constructor(
    initialValue: number,
    initialError = 1,
    processNoise = 0.01,
    measurementNoise = 0.1
  ) {
    this.estimate = initialValue;
    this.errorEstimate = initialError;
    this.processNoise = processNoise;
    this.measurementNoise = measurementNoise;
  }

  update(measurement: number): number {
    const predictedError = this.errorEstimate + this.processNoise;
    const kalmanGain =
      predictedError / (predictedError + this.measurementNoise);
    this.estimate =
      this.estimate + kalmanGain * (measurement - this.estimate);
    this.errorEstimate = (1 - kalmanGain) * predictedError;
    return this.estimate;
  }

  get value(): number {
    return this.estimate;
  }
}

export class BusPositionSmoother {
  private latFilter: KalmanFilter1D;
  private lngFilter: KalmanFilter1D;
  private bearingFilter: KalmanFilter1D;
  private lastUpdate: number;

  constructor(lat: number, lng: number, bearing = 0) {
    this.latFilter = new KalmanFilter1D(lat, 1, 0.005, 0.05);
    this.lngFilter = new KalmanFilter1D(lng, 1, 0.005, 0.05);
    this.bearingFilter = new KalmanFilter1D(bearing, 1, 0.02, 0.2);
    this.lastUpdate = Date.now();
  }

  smooth(lat: number, lng: number, bearing: number): {
    lat: number;
    lng: number;
    bearing: number;
  } {
    const now = Date.now();
    this.lastUpdate = now;

    const smoothedLat = this.latFilter.update(lat);
    const smoothedLng = this.lngFilter.update(lng);
    let smoothedBearing = this.bearingFilter.update(bearing);
    smoothedBearing = ((smoothedBearing % 360) + 360) % 360;

    return {
      lat: smoothedLat,
      lng: smoothedLng,
      bearing: smoothedBearing,
    };
  }
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * Math.max(0, Math.min(1, t));
}

export function interpolatePosition(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  t: number
): { lat: number; lng: number } {
  return {
    lat: lerp(from.lat, to.lat, t),
    lng: lerp(from.lng, to.lng, t),
  };
}
