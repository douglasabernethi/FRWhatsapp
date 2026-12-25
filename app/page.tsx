import {requireUser} from "@/lib/auth";
import {signOut} from "@/app/login/actions";
import Workspace from "@/components/workspace";
export const dynamic="force-dynamic";
export default async function Home(){const {user,supabase}=await requireUser();const {data:profile}=await supabase.from("profiles").select("display_name,role").eq("id",user.id).maybeSingle();return <Workspace email={user.email??""} displayName={profile?.display_name??""} role={profile?.role??"agent"} signOutAction={signOut}/>;}
