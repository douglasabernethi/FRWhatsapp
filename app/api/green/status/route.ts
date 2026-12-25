import {NextRequest,NextResponse} from "next/server";
import {getApiUser} from "@/lib/auth";
import {sendMediaStatus,uploadFileToStorage} from "@/lib/green-api";
export const runtime="nodejs";
export const maxDuration=180;
function sameOrigin(req:NextRequest){const origin=req.headers.get("origin"),site=process.env.NEXT_PUBLIC_SITE_URL;if(!origin||!site)return false;try{return new URL(origin).origin===new URL(site).origin;}catch{return false;}}
export async function POST(req:NextRequest){
 if(!await getApiUser())return NextResponse.json({ok:false,error:"Authentication required"},{status:401});
 if(!sameOrigin(req))return NextResponse.json({ok:false,error:"Invalid request origin"},{status:403});
 try{
  const form=await req.formData(),file=form.get("file"),caption=String(form.get("caption")??"");
  if(!(file instanceof File)||file.size<1||file.size>100*1024*1024)return NextResponse.json({ok:false,error:"Choose an image or video up to 100 MB"},{status:400});
  const allowed=file.type.startsWith("image/")||file.type==="video/mp4";
  if(!allowed)return NextResponse.json({ok:false,error:"Media status supports images and MP4 video"},{status:400});
  if(caption.length>1024)return NextResponse.json({ok:false,error:"Caption must be 1,024 characters or fewer"},{status:400});
  let participants:string[]=[];
  const raw=String(form.get("participants")??"[]");
  try{const parsed=JSON.parse(raw);if(!Array.isArray(parsed))throw new Error();participants=parsed.filter((x:unknown)=>typeof x==="string"&&/^[0-9]+@c\\.us$/.test(x));if(participants.length!==parsed.length)throw new Error();}catch{return NextResponse.json({ok:false,error:"Participants must be a JSON array of WhatsApp contact IDs"},{status:400});}
  const uploaded=await uploadFileToStorage(file);
  if(!uploaded.urlFile||!/^https:\/\//i.test(uploaded.urlFile))throw new Error("GREEN-API did not return a usable direct media URL");
  const data=await sendMediaStatus({urlFile:uploaded.urlFile,fileName:file.name,caption,participants});
  return NextResponse.json({ok:true,data:{...data,urlFile:uploaded.urlFile,fileName:file.name}});
 }catch(e){const message=e instanceof Error?e.message:"Media status could not be published";const status=message.includes("403")||message.toLowerCase().includes("forbidden")?403:502;return NextResponse.json({ok:false,error:message},{status});}
}