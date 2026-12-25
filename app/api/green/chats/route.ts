import {NextResponse} from "next/server";
import {getApiUser} from "@/lib/auth";
import {getChats} from "@/lib/green-api";
import {createAdminClient} from "@/lib/supabase/admin";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){if(!await getApiUser())return NextResponse.json({ok:false,error:"Authentication required"},{status:401});try{const result=await getChats();const rows=result.map(c=>({chat_id:String(c.id??""),title:String(c.name??c.id??"Unknown chat"),contact_type:String(c.type??"user"),archived:Boolean(c.archive),unread_count:Number(c.unreadCount??0),metadata:c,synced_at:new Date().toISOString()})).filter(c=>c.chat_id);if(rows.length){const {error}=await createAdminClient().from("chats").upsert(rows,{onConflict:"chat_id"});if(error)throw error;}return NextResponse.json({ok:true,data:rows},{headers:{"Cache-Control":"private, no-store"}});}catch(e){return NextResponse.json({ok:false,error:e instanceof Error?e.message:"Chat sync failed"},{status:502});}}
