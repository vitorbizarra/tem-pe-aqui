import { NextResponse, type NextRequest } from "next/server";

import { safeRedirectPath } from "@/lib/auth/safe-redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * OAuth return route: exchanges the one-time code for a session cookie and
 * sends the user back to where they started.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeRedirectPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  const signInUrl = new URL("/entrar", origin);
  signInUrl.searchParams.set("erro", "1");
  signInUrl.searchParams.set("next", next);
  return NextResponse.redirect(signInUrl);
}
