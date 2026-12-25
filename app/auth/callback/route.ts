import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next");
  const type = request.nextUrl.searchParams.get("type");
  const destination = next === "/login/update-password" || type === "recovery" ? "/login/update-password" : "/";

  if (!code) {
    return NextResponse.redirect(new URL("/login/reset?error=reset-link", request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/login/reset?error=reset-link", request.url));
  }

  return NextResponse.redirect(new URL(destination, request.url));
}
