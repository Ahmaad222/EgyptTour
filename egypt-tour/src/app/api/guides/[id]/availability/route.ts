import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, ensureVerified } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
import { canManageGuideProfile } from "@/lib/guide-access";
export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session=await getSession();if(!session)throw new Error("Unauthorized");ensureVerified(session);const {id}=await context.params;
    const guide=await prisma.guideProfile.findUnique({where:{id}});if(!guide)throw new Error("Not found");
    if(!canManageGuideProfile(session,guide))throw new Error("Forbidden");
    const body=z.object({workingDays:z.array(z.number().int().min(0).max(6)),blockedDates:z.array(z.object({date:z.iso.date(),reason:z.string().max(500).optional()}))}).parse(await request.json());
    await prisma.$transaction(async tx=>{
      await tx.guideWorkingDay.deleteMany({where:{guideId:id}});
      if(body.workingDays.length)await tx.guideWorkingDay.createMany({data:[...new Set(body.workingDays)].map(weekday=>({guideId:id,weekday}))});
      const incoming=new Set(body.blockedDates.map(d=>d.date));
      const old=await tx.guideBlockedDate.findMany({where:{guideId:id}});
      for(const item of old)if(!incoming.has(item.date.toISOString().slice(0,10)))await tx.guideBlockedDate.delete({where:{id:item.id}});
      for(const item of body.blockedDates)await tx.guideBlockedDate.upsert({where:{guideId_date:{guideId:id,date:new Date(`${item.date}T00:00:00Z`)}},update:{reason:item.reason},create:{guideId:id,date:new Date(`${item.date}T00:00:00Z`),reason:item.reason}});
      await tx.auditLog.create({data:{actorUserId:session.id,action:session.platformRole==="SUPER_ADMIN"?"ADMIN_GUIDE_AVAILABILITY_UPDATED":guide.userId===session.id?"GUIDE_SELF_AVAILABILITY_UPDATED":"AGENCY_GUIDE_AVAILABILITY_UPDATED",entityType:"GuideProfile",entityId:id,agencyId:guide.agencyId}});
    });
    return NextResponse.json({ok:true});
  }catch(error){return errorResponse(error);}
}
