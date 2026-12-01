"use server";

import { recordPriceChange, priceVersion } from "@/lib/catalog-price";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { access } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/http";
import { canManageCatalog, catalogStatus, publicationWarnings, tourEditor } from "@/lib/catalog-review";

export async function saveCatalog(form: FormData) {
  const session = await getSession();
  if (!session || !canManageCatalog(session.platformRole)) throw new Error("Forbidden");
  const field = (key: string) => String(form.get(key) ?? "").trim();
  const list = (key: string) => field(key).split("\n").map(s => s.trim()).filter(Boolean);
  const checked = (key: string) => form.get(key) === "on";
  const id = field("id");
  const section = z.enum(["destinations", "attractions", "tours", "regions", "categories"]).parse(field("section"));
  let savedId: string;
  try {
    savedId = await prisma.$transaction(async tx => {
      const name = z.string().trim().min(1).parse(field("name"));
      if (section === "regions") return (id ? await tx.catalogRegion.update({ where: { id }, data: { name } }) : await tx.catalogRegion.create({ data: { name } })).id;
      if (section === "categories") return (id ? await tx.tourCategory.update({ where: { id }, data: { name } }) : await tx.tourCategory.create({ data: { name } })).id;
      const description = field("description");
      const arabicName = field("arabicName"), arabicDescription = field("arabicDescription");
      if (section === "destinations") {
        const data = { name, description, regionId: field("regionId") || null, city: z.string().min(1).parse(field("city")),
          isActive: checked("isActive"), isFeatured: checked("isFeatured"), sortOrder: z.coerce.number().int().parse(field("sortOrder")) };
        const row = id ? await tx.destination.update({ where: { id }, data }) :
          await tx.destination.create({ data: { ...data, slug: slugify(name) || randomUUID() } });
        await tx.destinationTranslation.upsert({
          where: { destinationId_locale: { destinationId: row.id, locale: "en" } },
          create: { id: randomUUID(), destinationId: row.id, locale: "en", name, description, updatedAt: new Date() },
          update: { name, description, updatedAt: new Date() },
        });
        const translation = { name: arabicName, description: arabicDescription, updatedAt: new Date() };
        if (arabicName || arabicDescription || id) await tx.destinationTranslation.upsert({
          where: { destinationId_locale: { destinationId: row.id, locale: "ar" } },
          create: { ...translation, id: randomUUID(), locale: "ar", destinationId: row.id }, update: translation,
        });
        return row.id;
      }
      const destinationId = field("destinationId") || null;
      const reviewStatus = catalogStatus.parse(field("reviewStatus"));
      if (section === "attractions") {
        if (["PUBLISHED", "READY_TO_PUBLISH"].includes(reviewStatus) && (!destinationId || !arabicName || !arabicDescription || !description))
          throw new Error("Assign a destination and complete both translations before publication.");
        const data = { name, description, arabicName, arabicDescription, destinationId, reviewStatus };
        const row = id ? await tx.attraction.update({ where: { id }, data }) :
          await tx.attraction.create({ data: { ...data, slug: slugify(name) || randomUUID() } });
        return row.id;
      }
      const t = tourEditor.parse({ name, description, arabicName, arabicDescription, destinationId, reviewStatus,
        agencyId: field("agencyId") || null, categoryName: field("categoryName"), duration: field("duration") || null, kind: field("kind") || null,
        durationDays: field("durationDays") ? Number(field("durationDays")) : null, maxPartySize: field("maxPartySize") ? Number(field("maxPartySize")) : null,
        pricingModel: field("pricingModel") || null, currency: field("currency") || null, price: field("price") || null, isPrivate: field("access") ? field("access") === "Private" : null,
        guideLanguages: list("guideLanguages"), included: list("included"), excluded: list("excluded"), meetingPoint: field("meetingPoint"),
        pickupInfo: field("pickupInfo"), imagePath: field("imagePath"), imageRights: field("imageRights"),
        availabilityReviewed: checked("availabilityReviewed"), priceApproved: field("approval") === "approve",
        stops: JSON.parse(field("stops")), variants: JSON.parse(field("variants")),
      });
      const dest = t.destinationId ? await tx.destination.findUniqueOrThrow({ where: { id: t.destinationId } }) : null;
      const date = (key: string) => field(key) ? new Date(z.iso.date().parse(field(key)) + "T00:00:00Z") : null;
      const validFrom = date("validFrom"), validUntil = date("validUntil");
      if (validFrom && validUntil && validFrom > validUntil) throw new Error("Price validity ends before it starts.");
      const previous = id ? await tx.tour.findUniqueOrThrow({ where: { id }, include: { variants: true } }) : null;
      if (previous?.agencyId && previous.agencyId !== t.agencyId) throw new Error("An assigned operating agency cannot be changed here.");
      if (previous && field("priceVersion") !== priceVersion(previous)) throw new Error("Prices changed since this form was opened. Reload before saving.");
      if (previous && field("approval") === "keep") {
        const proposed = { ...previous, validFrom, validUntil, currency: t.currency, pricingModel: t.pricingModel,
          price: t.price == null ? null : new Prisma.Decimal(t.price),
          variants: t.variants.map(v => ({ ...v, id: "", tourId: previous.id, price: v.price == null ? null : new Prisma.Decimal(v.price) })) };
        t.priceApproved = previous.priceApproved && priceVersion(previous) === priceVersion(proposed);
      }
      if (t.priceApproved && (t.price == null || !t.currency || !t.pricingModel || t.variants.some(v => v.price == null || !v.currency || !v.priceBasis))) throw new Error("Complete every selling price before approval.");
      if (["PUBLISHED", "READY_TO_PUBLISH"].includes(reviewStatus)) {
        const warnings = publicationWarnings(t);
        if (!dest?.isActive) warnings.push("Activate the destination first.");
        if (!t.agencyId || !await tx.agency.count({ where: { id: t.agencyId, status: "APPROVED" } })) warnings.push("Agency approval missing.");
        if (t.imagePath) {
          try { await access(path.join(process.cwd(), "public", t.imagePath)); } catch { warnings.push("Image file missing."); }
        }
        if (warnings.length) throw new Error(warnings.join(" "));
      }
      const category = t.categoryName ? await tx.tourCategory.upsert({ where: { name: t.categoryName }, create: { name: t.categoryName }, update: {} }) : null;
      const data = { name, description, destinationId: dest?.id ?? null, categoryId: category?.id ?? null, category: category?.name ?? null, city: dest?.city ?? null, validFrom, validUntil,
        duration: t.duration, durationDays: t.durationDays, maxPartySize: t.maxPartySize, kind: t.kind,
        currency: t.currency, price: t.price, isPrivate: t.isPrivate, pricingModel: t.pricingModel,
        agencyId: t.agencyId, guideLanguages: t.guideLanguages, included: t.included, excluded: t.excluded,
        meetingPoint: t.meetingPoint, pickupInfo: t.pickupInfo, imagePath: t.imagePath, imageRights: t.imageRights,
        availabilityReviewed: t.availabilityReviewed, priceApproved: t.priceApproved, reviewStatus };
      // Historical bookings reference (tourId, agencyId). Ownership is immutable in this editor.
      const row = id ? await tx.tour.update({ where: { id }, data }) :
        await tx.tour.create({ data: { ...data, slug: slugify(name) + "-" + randomUUID() } });
      await tx.tourTranslation.upsert({ where: { tourId_locale: { tourId: row.id, locale: "en" } },
        create: { id: randomUUID(), tourId: row.id, locale: "en", name, description, updatedAt: new Date() },
        update: { name, description, updatedAt: new Date() } });
      const tr = { name: arabicName, description: arabicDescription, updatedAt: new Date() };
      await tx.tourTranslation.upsert({ where: { tourId_locale: { tourId: row.id, locale: "ar" } },
        create: { ...tr, id: randomUUID(), tourId: row.id, locale: "ar" }, update: tr });
      await tx.tourItineraryStop.deleteMany({ where: { tourId: row.id } });
      await tx.tourItineraryStop.createMany({ data: t.stops.map((s, position) => ({ ...s, position, id: randomUUID(), tourId: row.id })) });
      await tx.tourVariant.deleteMany({ where: { tourId: row.id } });
      await tx.tourVariant.createMany({ data: t.variants.map(v => ({ ...v, tourId: row.id })) });
      const current = await tx.tour.findUniqueOrThrow({ where: { id: row.id }, include: { variants: true } });
      await recordPriceChange(tx, session.id, previous, current, field("priceReason"));
      if (field("benchmark")) await tx.competitorBenchmark.update({ where: { id: field("benchmark"), tourId: null }, data: { tourId: row.id } });
      return row.id;
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    const message = error instanceof z.ZodError ? error.issues.map(i => i.path.join(".") + " " + i.message).join("; ") :
      error instanceof Error && !("clientVersion" in error) ? error.message : "Record could not be saved. Check for a duplicate or an existing relationship.";
    return { error: message };
  }
  redirect("/admin/catalog?section=" + section + "&id=" + encodeURIComponent(savedId));
}
