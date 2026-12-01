import { z } from "zod";

export const catalogStatus = z.enum(["DRAFT", "NEEDS_ADMIN_REVIEW", "READY_TO_PUBLISH", "PUBLISHED"]);
export function canManageCatalog(role?: string) { return role === "SUPER_ADMIN"; }

const amount = z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter a valid selling price.");
const currency = z.string().regex(/^[A-Z]{3}$/).refine(value =>
  Intl.supportedValuesOf("currency").includes(value), "Select a supported currency.");
const basis = z.enum(["PER_GROUP", "PER_PERSON"]);
export const variantSchema = z.object({
  isExtra: z.boolean().default(false), label: z.string().trim().min(1), isPrivate: z.boolean(),
  price: amount.nullable(), currency: currency.nullable(), priceBasis: basis.nullable(),
});
export const stopSchema = z.object({
  startTime: z.string().nullable().optional(), dayNumber: z.number().int().positive(), title: z.string().trim().min(1), description: z.string().trim(),
});
export const tourEditor = z.object({
  name: z.string().trim().min(1), description: z.string(), arabicName: z.string(), arabicDescription: z.string(),
  agencyId: z.string().nullable(), destinationId: z.string().nullable(), categoryName: z.string().trim(),
  duration: z.string().trim().nullable(), durationDays: z.number().int().min(1).max(365).nullable(),
  kind: z.enum(["TOUR", "CRUISE"]).nullable(), maxPartySize: z.number().int().positive().nullable(),
  currency: currency.nullable(), price: amount.nullable(), pricingModel: basis.nullable(), isPrivate: z.boolean().nullable(),
  guideLanguages: z.array(z.string()), included: z.array(z.string()), excluded: z.array(z.string()),
  meetingPoint: z.string(), pickupInfo: z.string(), imagePath: z.string().regex(/^(?:|\/images\/[a-zA-Z0-9/_-]+\.(?:jpg|jpeg|webp|png))$/),
  imageRights: z.string(), priceApproved: z.boolean(), availabilityReviewed: z.boolean(), reviewStatus: catalogStatus,
  stops: z.array(stopSchema), variants: z.array(variantSchema),
});
export function publicationWarnings(t: z.infer<typeof tourEditor>) {
  const issues: string[] = [];
  if (!t.agencyId || !t.destinationId || !t.categoryName || !t.duration || !t.durationDays || !t.kind || !t.maxPartySize || t.isPrivate == null) issues.push("Complete the supplier, destination and operating details.");
  if (!t.currency || !t.pricingModel || !t.priceApproved || Number(t.price) <= 0 || t.variants.some(v => !v.price || Number(v.price) <= 0 || !v.priceBasis || !v.currency)) issues.push("Price needs review.");
  const days = new Set(t.stops.filter(s => s.description).map(s => s.dayNumber));
  if (days.size !== t.durationDays || t.stops.some(s => s.dayNumber > (t.durationDays ?? 0))) issues.push("Itinerary incomplete.");
  if (!t.description.trim()) issues.push("English description missing.");
  if (!t.arabicName.trim() || !t.arabicDescription.trim()) issues.push("Arabic translation missing.");
  if (!t.availabilityReviewed || !t.guideLanguages.length) issues.push("Guide availability or languages need review.");
  if (!t.imagePath || !t.imageRights.trim()) issues.push("Licensed image missing.");
  if (!t.meetingPoint.trim() || !t.pickupInfo.trim()) issues.push("Meeting point or pickup policy missing.");
  if (!t.included.length || !t.excluded.length) issues.push("Inclusions or exclusions need review.");
  return issues;
}
