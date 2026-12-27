import {NextResponse} from "next/server";
import {getApiUser} from "@/lib/auth";
import {getContacts} from "@/lib/green-api";
import {createAdminClient} from "@/lib/supabase/admin";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(){
  if(!await getApiUser()) return NextResponse.json({ok:false,error:"Authentication required"},{status:401});
  try{
    const contacts=await getContacts();
    const rows=contacts.map(contact=>({
      chat_id:String(contact.id??""),
      display_name:String(contact.name??contact.contactName??contact.id??""),
      phone_number:String(contact.id??"").replace(/@c\.us$/,""),
      contact_type:String(contact.type??"user"),
      metadata:contact,
      synced_at:new Date().toISOString()
    })).filter(contact=>contact.chat_id);
    if(rows.length){
      const {error}=await createAdminClient().from("contacts").upsert(rows,{onConflict:"chat_id"});
      if(error) throw error;
    }
    return NextResponse.json({ok:true,count:rows.length,data:rows},{headers:{"Cache-Control":"private, no-store"}});
  }catch(error){
    return NextResponse.json({ok:false,error:error instanceof Error?error.message:"Contact sync failed"},{status:502});
  }
}
