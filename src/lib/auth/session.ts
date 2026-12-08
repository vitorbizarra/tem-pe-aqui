import "server-only";

import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { displayFirstName } from "@/lib/auth/display-name";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  firstName: string;
  isAdmin: boolean;
};

/**
 * The signed-in user, verified from the JWT (getClaims), or null.
 * Never trust getSession() on the server: it reads the cookie without verifying it.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  // The role lives only in profiles (never in user metadata, which users can edit).
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.claims.sub)
    .maybeSingle();

  const metadata = (data.claims.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: data.claims.sub,
    firstName: displayFirstName(metadata.full_name ?? metadata.name),
    isAdmin: profile?.role === "admin",
  };
});

/**
 * The signed-in user, or a redirect to the login page that brings the person
 * back to `returnTo` afterwards. Use at the top of pages that need login.
 */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/**
 * The signed-in admin. Anyone else gets a 404, so the admin pages do not
 * reveal that they exist. The database checks the role again on every call.
 */
export async function requireAdmin(returnTo: string): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (!user.isAdmin) notFound();
  return user;
}
