import {timingSafeEqual} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {processGreenWebhook} from "@/lib/green-webhook";
export const runtime="nodejs";
function valid(req:NextRequest){const expected=process.env.GREEN_WEBHOOK_BEARER_TOKEN;const header=req.headers.get("authorization")??"";if(!expected||!header.startsWith("Bearer "))return false;const a=Buffer.from(header.slice(7)),b=Buffer.from(expected);return a.length===b.length&&timingSafeEqual(a,b);}
export async function POST(req:NextRequest){if(!valid(req))return NextResponse.json({error:"Unauthorized"},{status:401});let body:unknown;try{body=await req.json();}catch{return NextResponse.json({error:"Invalid JSON"},{status:400});}if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid payload"},{status:400});try{await processGreenWebhook(body as Record<string,any>);return NextResponse.json({accepted:true});}catch{return NextResponse.json({error:"Webhook processing failed"},{status:500});}}
