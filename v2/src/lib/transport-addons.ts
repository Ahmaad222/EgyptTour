import { Prisma } from "@prisma/client";
import type { TransportPricingModel } from "@prisma/client";

export function calculateTransportAddOnPrice(input: {
  unitPrice: Prisma.Decimal | number | string;
  pricingModel: TransportPricingModel;
  durationHours: number;
}) {
  if (!Number.isSafeInteger(input.durationHours) || input.durationHours < 1 || input.durationHours > 24) {
    throw new Error("Transfer duration must be between 1 and 24 hours.");
  }
  const unitPrice = new Prisma.Decimal(input.unitPrice);
  if (!unitPrice.isFinite() || unitPrice.lte(0)) throw new Error("Transport price must be greater than zero.");
  // Each add-on is one dated service segment. PER_DAY is therefore one
  // service day; multiple days are requested as separate dated segments.
  const quantity = input.pricingModel === "PER_HOUR" ? input.durationHours : 1;
  return unitPrice.mul(quantity).toDecimalPlaces(2);
}

export function validateTransferLocation(selection: string, address?: string | null) {
  if (!["AIRPORT", "HOTEL", "CUSTOM", "EGYPTTOUR_SELECTS"].includes(selection)) {
    throw new Error("Choose a valid pickup or drop-off location type.");
  }
  if (selection !== "EGYPTTOUR_SELECTS" && !address?.trim()) {
    throw new Error("Enter the airport, hotel or address, or ask EgyptTour to choose it.");
  }
}
