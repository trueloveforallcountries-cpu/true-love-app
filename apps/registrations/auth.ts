import type { Session, User } from "@supabase/supabase-js";
import { requireSupabase } from "./client/lib/supabase";

export type AppUser = { id: string; email: string; name?: string; avatarUrl?: string };
export type SessionState = { user: AppUser | null; canSignIn: boolean };
function appUser(user: User): AppUser {
  return { id: user.id, email: user.email ?? "", name: String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.email ?? "") };
}
function state(session: Session | null): SessionState {
  return { user: session?.user ? appUser(session.user) : null, canSignIn: true };
}
export const session = {
  async get(): Promise<AppUser | null> {
    const { data, error } = await requireSupabase().auth.getUser();
    if (error) return null;
    return data.user ? appUser(data.user) : null;
  },
  async state(): Promise<SessionState> {
    const { data } = await requireSupabase().auth.getSession();
    return state(data.session);
  },
};
export async function signIn() {
  const email = window.prompt("Enter your email to receive a sign-in link:");
  if (!email?.trim()) return;
  const { error } = await requireSupabase().auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) window.alert(error.message);
  else window.alert("Check your email for the secure sign-in link.");
}
export async function signOut() {
  const { error } = await requireSupabase().auth.signOut();
  if (error) window.alert(error.message);
  else window.location.assign("/");
}
