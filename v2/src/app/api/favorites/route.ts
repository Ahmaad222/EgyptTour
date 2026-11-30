import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
export async function GET(){try{const session=await getSession();if(!session)throw new Error("Unauthorized");ensureVerified(session);const favorites=await prisma.favorite.findMany({where:{touristId:session.id,guide:{status:"APPROVED",OR:[{agency:{status:"APPROVED"}},{agencyId:null}]}},select:{id:true,guide:{select:{id:true,name:true,agency:{select:{name:true}}}}},take:100});return NextResponse.json({favorites});}catch(e){return errorResponse(e);}}
export async function POST(request:Request){try{
    assertSameOrigin(request);const session=await getSession();if(!session)throw new Error("Unauthorized");ensureVerified(session);const {guideId}=z.object({guideId:z.string()}).parse(await request.json());const guide=await prisma.guideProfile.findFirst({where:{id:guideId,status:"APPROVED",OR:[{agency:{status:"APPROVED"}},{agencyId:null}]}});if(!guide)throw new Error("Guide not found");const favorite=await prisma.favorite.upsert({where:{touristId_guideId:{touristId:session.id,guideId}},update:{},create:{touristId:session.id,guideId}});return NextResponse.json({favorite});}catch(e){return errorResponse(e);}}
export async function DELETE(request:Request){try{
    assertSameOrigin(request);const session=await getSession();if(!session)throw new Error("Unauthorized");ensureVerified(session);const {guideId}=z.object({guideId:z.string()}).parse(await request.json());await prisma.favorite.deleteMany({where:{touristId:session.id,guideId}});return NextResponse.json({ok:true});}catch(e){return errorResponse(e);}}
