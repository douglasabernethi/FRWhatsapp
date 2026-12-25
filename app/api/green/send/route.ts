import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {getApiUser} from "@/lib/auth";
import {sendTextMessage} from "@/lib/green-api";
import {createAdminClient} from "@/lib/supabase/admin";
const schema=z.object({chatId:z.string().trim().min(5).max(128).regex(/^[0-9]+@(c\\.us|g\\.us)$/),message:z.string().trim().min(1).max(4096)});
export async function POST(req:NextRequest){const auth=await getApiUser();if(!auth)return NextResponse.json({ok:false,error:"Authentication required"},{status:401});try{const parsed=schema.safeParse(await req.json());if(!parsed.success)return NextResponse.json({ok:false,error:"Invalid chatId or message"},{status:400});const sent=await sendTextMessage(parsed.data.chatId,parsed.data.message);const {error}=await createAdminClient().from("audit_logs").insert({actor_id:auth.user.id,action:"message.send",resource_type:"chat",resource_id:parsed.data.chatId,metadata:{provider_message_id:sent.idMessage??null}});if(error)throw error;return NextResponse.json({ok:true,data:sent},{headers:{"Cache-Control":"private, no-store"}});}catch(e){return NextResponse.json({ok:false,error:e instanceof Error?e.message:"Message could not be sent"},{status:502});}}
