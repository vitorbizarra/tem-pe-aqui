import "server-only";

import { redirect } from "next/navigation";

import { displayFirstName } from "@/lib/auth/display-name";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  firstName: string;
};

/**
 * The signed-in user, verified from the JWT (getClaims), or null.
 * Never trust getSession() on the server: it reads the cookie without verifying it.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  const metadata = (data.claims.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: data.claims.sub,
    firstName: displayFirstName(metadata.full_name ?? metadata.name),
  };
}

/**
 * The signed-in user, or a redirect to the login page that brings the person
 * back to `returnTo` afterwards. Use at the top of pages that need login.
 */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(returnTo)}`);
  return user;
}
