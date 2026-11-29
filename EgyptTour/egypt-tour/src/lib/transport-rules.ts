export type TransportModeValue = "DRIVER_ONLY" | "DRIVER_AND_GUIDE" | "GUIDE_AS_DRIVER";
export type TransportPricingValue = "PER_TRIP" | "PER_HOUR" | "PER_DAY";

export function isValidTransportModeOwners(mode: TransportModeValue, driverId?: string | null, guideId?: string | null) {
  if (mode === "DRIVER_ONLY") return Boolean(driverId) && !guideId;
  if (mode === "DRIVER_AND_GUIDE") return Boolean(driverId) && Boolean(guideId);
  return !driverId && Boolean(guideId);
}

export function transportUnits(pricingModel: TransportPricingValue, startAt: Date, endAt: Date) {
  const durationMs = endAt.getTime() - startAt.getTime();
  if (!Number.isFinite(durationMs) || durationMs <= 0) throw new Error("Transport end time must be after its start time.");
  const hours = Math.max(1, Math.ceil(durationMs / 3_600_000));
  const days = Math.max(1, Math.ceil(hours / 24));
  return pricingModel === "PER_HOUR" ? hours : pricingModel === "PER_DAY" ? days : 1;
}

export function calculateTransportEstimate(input: {
  mode: TransportModeValue;
  pricingModel: TransportPricingValue;
  baseRate: number;
  guideDailyRate?: number;
  startAt: Date;
  endAt: Date;
}) {
  if (!Number.isFinite(input.baseRate) || input.baseRate <= 0) throw new Error("Transport rate must be positive.");
  const units = transportUnits(input.pricingModel, input.startAt, input.endAt);
  const days = Math.max(1, Math.ceil((input.endAt.getTime() - input.startAt.getTime()) / 86_400_000));
  const transportPrice = Number((input.baseRate * units).toFixed(2));
  const guidePrice = input.mode === "GUIDE_AS_DRIVER"
    ? Number(((input.guideDailyRate || 0) * days).toFixed(2))
    : 0;
  return { units, days, transportPrice, guidePrice, estimatedPrice: Number((transportPrice + guidePrice).toFixed(2)) };
}
