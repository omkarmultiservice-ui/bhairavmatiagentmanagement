import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { adminCookieName } from "@/lib/demo-auth";
export const runtime="nodejs";
function safeEqual(a:string,b:string){const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);}
export async function POST(req:NextRequest){const configured=process.env.ADMIN_ACCESS_CODE;if(!configured)return NextResponse.json({error:"Admin access code is not configured."},{status:503});let body:{code?:string};try{body=await req.json();}catch{return NextResponse.json({error:"Invalid request."},{status:400});}if(typeof body.code!=="string"||!safeEqual(body.code,configured))return NextResponse.json({error:"Invalid access code."},{status:401});const response=NextResponse.json({ok:true});response.cookies.set(adminCookieName,configured,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:28800});return response;}
export async function DELETE(){const response=NextResponse.json({ok:true});response.cookies.set(adminCookieName,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:0});return response;}
