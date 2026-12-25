import {NextResponse} from "next/server";
import {getApiUser} from "@/lib/auth";
import {getContacts} from "@/lib/green-api";
import {createAdminClient} from "@/lib/supabase/admin";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){if(!await getApiUser())return NextResponse.json({ok:false,error:"Authentication required"},{status:401});try{const contacts=await getContacts();const rows=contacts.map(c=>({chat_id:String(c.id??""),display_name:String(c.name??c.contactName??c.id??""),phone_number:String(c.id??"").replace(/@c\\.us$/,""),contact_type:String(c.type??"user"),metadata:c,synced_at:new Date().toISOString()})).filter(c=>c.chat_id);if(rows.length){const {error}=await createAdminClient().from("contacts").upsert(rows,{onConflict:"chat_id"});if(error)throw error;}return NextResponse.json({ok:true,count:rows.length},{headers:{"Cache-Control":"private, no-store"}});}catch(e){return NextResponse.json({ok:false,error:e instanceof Error?e.message:"Contact sync failed"},{status:502});}}
