import { PrismaClient, PlatformRole, AgencyMemberRole, AgencyStatus, GuideStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DESTINATIONS, TOURS } from "../src/data/destinations";
const prisma = new PrismaClient();
const LOCAL_DEMO_PASSWORD = "Demo-12345!"; // Local development only; hosted Preview must provide SEED_DEMO_PASSWORD.
const agencies = [
  { slug: "nile-horizon-tours", name: "Nile Horizon Tours", city: "Luxor", email: "owner@nilehorizon.local", status: AgencyStatus.APPROVED },
  { slug: "pharaohs-path", name: "Pharaoh’s Path", city: "Cairo & Giza", email: "owner@pharaohspath.local", status: AgencyStatus.APPROVED },
  { slug: "nubian-gate-travel", name: "Nubian Gate Travel", city: "Aswan", email: "owner@nubiangate.local", status: AgencyStatus.APPROVED },
  { slug: "delta-discovery", name: "Delta Discovery", city: "Cairo & Giza", email: "owner@deltadiscovery.local", status: AgencyStatus.PENDING },
];
const guides = [
  { agency: "nile-horizon-tours", name: "Mariam Hassan", languages: ["English", "French"], cities: ["Cairo & Giza", "Luxor"], price: "80.00", years: 9, bio: "Egyptologist who makes Pharaonic history easy to follow." },
  { agency: "nile-horizon-tours", name: "Omar Fathy", languages: ["English", "German"], cities: ["Luxor", "Aswan", "Nile cruises"], price: "75.00", years: 12, bio: "Nile cruise specialist with 12 years on the river." },
  { agency: "pharaohs-path", name: "Hossam Adel", languages: ["English", "Spanish"], cities: ["Cairo & Giza", "Upper Egypt"], price: "70.00", years: 7, bio: "Pyramids, Saqqara and Old Cairo at a relaxed pace." },
  { agency: "pharaohs-path", name: "Laila Samir", languages: ["English", "Italian", "Arabic"], cities: ["Luxor", "Upper Egypt"], price: "85.00", years: 10, bio: "Temples and tombs of Upper Egypt, great with families." },
  { agency: "nubian-gate-travel", name: "Ahmed Abdel-Nour", languages: ["English", "Arabic"], cities: ["Aswan", "Nile cruises"], price: "65.00", years: 8, bio: "Born in Aswan, shares Nubian culture and food." },
  { agency: "nubian-gate-travel", name: "Salma Youssef", languages: ["English", "Russian"], cities: ["Cairo & Giza", "Aswan"], price: "72.00", years: 5, bio: "Photography-friendly tours at quiet hours." },
];
const tourAgency: Record<string,string> = { "Cairo & Giza":"pharaohs-path", "Upper Egypt":"pharaohs-path", Luxor:"nile-horizon-tours", "Nile cruises":"nile-horizon-tours", Aswan:"nubian-gate-travel" };
const slugify=(s:string)=>s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
async function main() {
  const isProd = process.env.NODE_ENV === "production";
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase(); const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD before seeding.");
  if (isProd && password.length < 12) throw new Error("Production Super Admin password must contain at least 12 characters.");
  const allowPreviewDemo = isProd && process.env.VERCEL_ENV === "preview" && process.env.ALLOW_PREVIEW_DEMO_SEED === "true";
  const shouldSeedDemo = process.env.SEED_DEMO === "true" && (!isProd || allowPreviewDemo);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.platformRole !== PlatformRole.SUPER_ADMIN) throw new Error(`${email} already belongs to a normal user. Seed will not promote that account.`);
  const adminPasswordHash = await bcrypt.hash(password, 12);
  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { name: "Platform Admin", passwordHash: adminPasswordHash, emailVerifiedAt: existing.emailVerifiedAt ?? new Date(), isActive: true },
    });
  } else {
    await prisma.user.create({
      data: { email, name: "Platform Admin", platformRole: PlatformRole.SUPER_ADMIN, passwordHash: adminPasswordHash, emailVerifiedAt: new Date() },
    });
  }
  // Remove the retired combined record; Dendera and Abydos now have separate brochures.
  await prisma.destination.deleteMany({ where: { slug: "dendera-abydos" } });
  for (const d of DESTINATIONS) {
    const slug = slugify(d.name);
    const destination = await prisma.destination.upsert({
      where: { slug },
      update: { city: d.city, region: d.region, name: d.name, description: d.description, isFeatured: Boolean(d.isFeatured), isActive: true, sortOrder: d.sortOrder },
      create: { slug, city: d.city, region: d.region, name: d.name, description: d.description, isFeatured: Boolean(d.isFeatured), isActive: true, sortOrder: d.sortOrder },
    });
    await prisma.destinationTranslation.upsert({
      where: { destinationId_locale: { destinationId: destination.id, locale: "en" } },
      update: { name: d.name, description: d.description },
      create: { destinationId: destination.id, locale: "en", name: d.name, description: d.description },
    });
    await prisma.destinationTranslation.upsert({
      where: { destinationId_locale: { destinationId: destination.id, locale: "ar" } },
      update: { name: d.nameAr, description: d.descriptionAr },
      create: { destinationId: destination.id, locale: "ar", name: d.nameAr, description: d.descriptionAr },
    });
  }
  if (!shouldSeedDemo) return;
  const demoPassword = process.env.SEED_DEMO_PASSWORD ?? LOCAL_DEMO_PASSWORD;
  if (!demoPassword || (isProd && demoPassword.length < 16)) throw new Error("Preview demo password must be set and contain at least 16 characters.");
  if (demoPassword === password) throw new Error("Preview demo password must differ from the Super Admin password.");
  const demoHash = await bcrypt.hash(demoPassword, 12); const ids: Record<string,string> = {};
  for (const a of agencies) {
    const agency = await prisma.agency.upsert({ where: { slug: a.slug }, update: {}, create: { ...a, phone: "+20 100 000 0000", address: `${a.city}, Egypt`, licenseNumber: `LIC-${a.slug.toUpperCase().replace(/-/g, "").slice(0,6)}`, approvedAt: a.status === "APPROVED" ? new Date() : null } });
    ids[a.slug]=agency.id;
    const owner=await prisma.user.upsert({where:{email:a.email},update:{passwordHash:demoHash,emailVerifiedAt:new Date(),isActive:true},create:{email:a.email,name:`${a.name} owner`,passwordHash:demoHash,emailVerifiedAt:new Date()}});
    await prisma.agencyMember.upsert({where:{userId_agencyId:{userId:owner.id,agencyId:agency.id}},update:{},create:{userId:owner.id,agencyId:agency.id,role:AgencyMemberRole.OWNER}});
  }
  const staff=await prisma.user.upsert({where:{email:"staff@nilehorizon.local"},update:{passwordHash:demoHash,emailVerifiedAt:new Date(),isActive:true},create:{email:"staff@nilehorizon.local",name:"Nile Horizon staff",passwordHash:demoHash,emailVerifiedAt:new Date()}});
  await prisma.agencyMember.upsert({where:{userId_agencyId:{userId:staff.id,agencyId:ids["nile-horizon-tours"]}},update:{},create:{userId:staff.id,agencyId:ids["nile-horizon-tours"],role:AgencyMemberRole.STAFF}});
  const guideDemoUser = await prisma.user.upsert({
    where: { email: "guide.demo@egypt-tour-preview.local" },
    update: { name: "Mariam Hassan", passwordHash: demoHash, emailVerifiedAt: new Date(), isActive: true },
    create: { email: "guide.demo@egypt-tour-preview.local", name: "Mariam Hassan", passwordHash: demoHash, emailVerifiedAt: new Date() },
  });
  for (const g of guides) {
    const agencyId=ids[g.agency]; let guide=await prisma.guideProfile.findFirst({where:{agencyId,name:g.name}});
    if(!guide) guide=await prisma.guideProfile.create({data:{agencyId,userId:g.name === "Mariam Hassan" ? guideDemoUser.id : undefined,name:g.name,bio:g.bio,yearsExperience:g.years,languages:g.languages,cities:g.cities,pricePerDay:g.price,currency:"USD",status:GuideStatus.APPROVED}});
    else if (g.name === "Mariam Hassan") guide = await prisma.guideProfile.update({where:{id:guide.id},data:{userId:guideDemoUser.id,status:GuideStatus.APPROVED}});
    await prisma.guideWorkingDay.createMany({data:[0,1,2,3,4,5,6].map(weekday=>({guideId:guide!.id,weekday})),skipDuplicates:true});
  }
  for (const t of TOURS) {
    const agencyId = ids[tourAgency[t.city]];
    const slug = slugify(t.name);
    const match = t.duration.match(/(\d+) nights?/);
    const durationDays = match ? Number(match[1]) + 1 : 1;
    const category = t.category ?? (t.kind === "CRUISE" ? "Nile & Sailing" : /food/i.test(t.name) ? "Food & Drink" : "Culture & History");
    const pricingModel = t.pricingModel ?? "PER_GROUP";
    const tour = await prisma.tour.upsert({
      where: { agencyId_slug: { agencyId, slug } },
      update: { category, pricingModel, isPrivate: true, maxPartySize: 8 },
      create: {
        agencyId, slug, city: t.city, kind: t.kind, name: t.name, description: t.description,
        category, price: t.priceUsd, pricingModel, currency: "USD", duration: t.duration, durationDays,
        maxPartySize: 8, meetingPoint: t.city + ", Egypt", isPrivate: true,
        included: ["Private local guide", "Personalized itinerary"],
        excluded: ["Monument admission tickets unless stated", "Personal expenses"],
        cancellationPolicy: "Cancellation terms are confirmed by the provider before checkout.",
      },
    });
    await prisma.tourTranslation.upsert({
      where: { tourId_locale: { tourId: tour.id, locale: "en" } },
      update: { name: t.name, description: t.description },
      create: { tourId: tour.id, locale: "en", name: t.name, description: t.description },
    });
    if (t.nameAr && t.descriptionAr) {
      await prisma.tourTranslation.upsert({
        where: { tourId_locale: { tourId: tour.id, locale: "ar" } },
        update: { name: t.nameAr, description: t.descriptionAr },
        create: { tourId: tour.id, locale: "ar", name: t.nameAr, description: t.descriptionAr },
      });
    }
  }
  await prisma.user.upsert({where:{email:"emma@tourist.local"},update:{passwordHash:demoHash,emailVerifiedAt:new Date(),isActive:true},create:{email:"emma@tourist.local",name:"Emma Clarke",nationality:"United Kingdom",passwordHash:demoHash,emailVerifiedAt:new Date()}});
}
main().then(()=>console.log("Seed finished.")).catch((e)=>{console.error(e);process.exit(1);}).finally(()=>prisma.$disconnect());
