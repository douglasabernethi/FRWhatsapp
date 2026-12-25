import {NextResponse} from "next/server";
import {getApiUser} from "@/lib/auth";
import {getInstanceState} from "@/lib/green-api";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){if(!await getApiUser())return NextResponse.json({ok:false,error:"Authentication required"},{status:401});try{return NextResponse.json({ok:true,data:await getInstanceState()},{headers:{"Cache-Control":"private, no-store"}});}catch(e){return NextResponse.json({ok:false,error:e instanceof Error?e.message:"Instance check failed"},{status:502});}}
