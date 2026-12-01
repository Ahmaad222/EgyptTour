import { describe, expect, it } from "vitest";
import { canManageCatalog, publicationWarnings, tourEditor, variantSchema } from "./catalog-review";
import { publicTourFields, publicTourFilter } from "./public-catalog";

describe("catalog publication", () => {
  it("restricts management to platform administrators", () => {
    expect(canManageCatalog("SUPER_ADMIN")).toBe(true);
    for (const role of [undefined, "USER", "GUIDE", "TOURIST", "OWNER", "STAFF"]) expect(canManageCatalog(role)).toBe(false);
  });
  it("selects published inventory and explicitly projects public fields", () => {
    expect(publicTourFilter().reviewStatus).toBe("PUBLISHED");
    for (const key of ["benchmarks","amount","sourceUrl","imageRights","availabilityReviewed","priceApproved"]) {
      expect(publicTourFields).not.toHaveProperty(key);
    }
  });
  it("allows shared and private options with independently priced currencies and bases", () => {
    for (const [isPrivate, priceBasis, currency] of [[true,"PER_GROUP","EUR"],[false,"PER_PERSON","EGP"]]) {
      expect(variantSchema.safeParse({ label:"Option", isPrivate, priceBasis, currency, price:"13.40" }).success).toBe(true);
    }
    expect(variantSchema.safeParse({ label:"Unpriced", isPrivate:true, priceBasis:null, currency:null, price:null }).success).toBe(true);
  });
  it("requires complete daily content, translations, rights, reviewed prices and operations", () => {
    const draft = tourEditor.parse({
      name:"Journey",description:"English",arabicName:"",arabicDescription:"",agencyId:"a",destinationId:"d",
      categoryName:"Archaeology",duration:"Two days",durationDays:2,kind:"TOUR",maxPartySize:4,currency:"USD",
      price:"25.00",pricingModel:"PER_GROUP",isPrivate:true,guideLanguages:["English"],included:["Guide"],excluded:["Lunch"],
      meetingPoint:"Office",pickupInfo:"Meet on site",imagePath:"",imageRights:"",priceApproved:false,availabilityReviewed:false,
      reviewStatus:"DRAFT",stops:[{dayNumber:1,title:"First stop",description:"Details"}], variants:[],
    });
    expect(publicationWarnings(draft)).toHaveLength(5);
    expect(publicationWarnings({ ...draft, arabicName:"رحلة",arabicDescription:"وصف",imagePath:"/images/example.webp",
      imageRights:"Owned",priceApproved:true,availabilityReviewed:true,stops:[...draft.stops,{dayNumber:2,title:"Next stop",description:"Details"}] })).toEqual([]);
  });
});
