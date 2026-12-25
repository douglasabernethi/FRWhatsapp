import "server-only";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function getApiUser(){if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)return null;const supabase=await createClient();const {data,error}=await supabase.auth.getUser();return error||!data.user?null:{supabase,user:data.user};}
export async function requireUser(){const result=await getApiUser();if(!result)redirect("/login");return result;}
