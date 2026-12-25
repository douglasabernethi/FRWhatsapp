"use server";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function signIn(formData:FormData){const email=String(formData.get("email")??"").trim().toLowerCase();const password=String(formData.get("password")??"");if(!email||!password)redirect("/login?error=missing");const supabase=await createClient();const {error}=await supabase.auth.signInWithPassword({email,password});if(error)redirect("/login?error=invalid");redirect("/");}
export async function signUp(formData:FormData){const email=String(formData.get("email")??"").trim().toLowerCase();const password=String(formData.get("password")??"");const fullName=String(formData.get("full_name")??"").trim();if(!email||password.length<12)redirect("/login?error=password");const supabase=await createClient();const {error}=await supabase.auth.signUp({email,password,options:{data:{full_name:fullName},emailRedirectTo:`${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm`}});if(error)redirect("/login?error=signup");redirect("/login?success=confirm");}
export async function signOut(){const supabase=await createClient();await supabase.auth.signOut({scope:"local"});redirect("/login");}
