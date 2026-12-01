import { canManageCatalog } from "@/lib/catalog-review";
import { recordPriceChange } from "@/lib/catalog-price";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session=await getSession();if(!session)throw new Error("Unauthorized");ensureVerified(session);
    const {id}=await context.params;const tour=await prisma.tour.findUnique({where:{id}});if(!tour)throw new Error("Not found");
    if(session.platformRole!=="SUPER_ADMIN"&&!session.memberships.some(m=>m.agencyId===tour.agencyId))throw new Error("Forbidden");
    const body = await request.json();
    if (("price" in body || "currency" in body) && !canManageCatalog(session.platformRole)) throw new Error("Forbidden");
    const data=z.object({name:z.string().min(2),description:z.string().min(5),city:z.string().min(2),kind:z.enum(["TOUR","CRUISE"]),price:z.coerce.number().nonnegative().optional(),duration:z.string().min(2),durationDays:z.coerce.number().int().min(1).max(60),isActive:z.boolean(),currency:z.literal("USD").optional()}).parse(body);
    const updated=await prisma.$transaction(async tx=>{const before = await tx.tour.findUniqueOrThrow({ where:{id}, include:{variants:true} }); const result=await tx.tour.update({where:{id},include:{variants:true},data:{...data, reviewStatus:"NEEDS_ADMIN_REVIEW", priceApproved:false}});await recordPriceChange(tx,session.id,before,result,"Legacy tour editor");await tx.auditLog.create({data:{actorUserId:session.id,action:session.platformRole==="SUPER_ADMIN"?"ADMIN_TOUR_UPDATED":"AGENCY_TOUR_UPDATED",entityType:"Tour",entityId:id,agencyId:tour.agencyId}});return result;});
    return NextResponse.json({tour:updated});
  }catch(error){return errorResponse(error);}
}
