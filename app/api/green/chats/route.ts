import {NextResponse} from "next/server";
import {getApiUser} from "@/lib/auth";
import {getChats} from "@/lib/green-api";
import {createAdminClient} from "@/lib/supabase/admin";

export const runtime="nodejs";
export const dynamic="force-dynamic";

function asRecord(value:unknown):Record<string,unknown>{
  return typeof value==="object"&&value!==null&&!Array.isArray(value)?value as Record<string,unknown>:{};
}
function previewOf(chat:Record<string,unknown>){
  const last=asRecord(chat.lastMessage);
  const textData=asRecord(last.textMessageData);
  const extended=asRecord(last.extendedTextMessageData);
  const image=asRecord(last.imageMessageData);
  const file=asRecord(last.fileMessageData);
  const video=asRecord(last.videoMessageData);
  const candidate=textData.textMessage??extended.text??image.caption??file.caption??video.caption;
  if(typeof candidate==="string"&&candidate.trim()) return candidate.trim().slice(0,240);
  if(last.typeMessage==="imageMessage") return "Photo";
  if(last.typeMessage==="videoMessage") return "Video";
  if(last.typeMessage==="audioMessage"||last.typeMessage==="voiceMessage") return "Audio";
  if(last.typeMessage==="documentMessage"||last.typeMessage==="fileMessage") return "Attachment";
  return "";
}

export async function GET(){
  if(!await getApiUser()) return NextResponse.json({ok:false,error:"Authentication required"},{status:401});
  try{
    const result=await getChats();
    const rows=result.map(chat=>{
      const id=String(chat.id??"");
      const last=asRecord(chat.lastMessage);
      const timestamp=typeof last.timestamp==="number"?new Date(last.timestamp*1000).toISOString():null;
      return {
        chat_id:id,
        title:String(chat.name??id??"Unknown chat"),
        contact_type:String(chat.type??(id.endsWith("@g.us")?"group":"user")),
        archived:Boolean(chat.archive),
        unread_count:Math.max(0,Number(chat.unreadCount??0)||0),
        last_message_at:timestamp,
        last_message_preview:previewOf(chat),
        metadata:chat,
        synced_at:new Date().toISOString()
      };
    }).filter(chat=>chat.chat_id);
    if(rows.length){
      const {error}=await createAdminClient().from("chats").upsert(rows,{onConflict:"chat_id"});
      if(error) throw error;
    }
    return NextResponse.json({ok:true,data:rows},{headers:{"Cache-Control":"private, no-store"}});
  }catch(error){
    return NextResponse.json({ok:false,error:error instanceof Error?error.message:"Chat sync failed"},{status:502});
  }
}
