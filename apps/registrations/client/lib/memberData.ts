import { requireSupabase } from "./supabase";

export type MyMember = { id: number; full_name: string; email?: string };
export type DirectoryMember = { id: number; full_name: string; gender: string | null; country: string | null; region_city: string | null; occupation: string | null; marital_status: string | null };

export async function getMyMember(): Promise<MyMember> {
  const db = requireSupabase();
  const { data: auth, error: authError } = await db.auth.getUser();
  if (authError || !auth.user) throw new Error("Please sign in first.");
  const { data, error } = await db.from("registrations").select("id,full_name,email").eq("user_id", auth.user.id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("No registration is linked to this email yet.");
  return data as MyMember;
}

export async function getMemberDirectory(): Promise<DirectoryMember[]> {
  const { data, error } = await requireSupabase().from("member_directory").select("id,full_name,gender,country,region_city,occupation,marital_status").order("id", { ascending: false });
  if (error) throw error;
  return (data ?? []) as DirectoryMember[];
}

export async function getMyLikes(memberId: number): Promise<number[]> {
  const { data, error } = await requireSupabase().from("member_likes").select("to_member_id").eq("from_member_id", memberId);
  if (error) throw error;
  return (data ?? []).map((row: {to_member_id:number}) => row.to_member_id);
}

export async function likeMember(memberId: number, targetId: number): Promise<void> {
  const { error } = await requireSupabase().from("member_likes").upsert(
    { from_member_id: memberId, to_member_id: targetId },
    { onConflict: "from_member_id,to_member_id", ignoreDuplicates: true }
  );
  if (error) throw error;
}

export async function getMyMatches(memberId: number): Promise<DirectoryMember[]> {
  const db = requireSupabase();
  const { data: outgoing, error: outError } = await db.from("member_likes").select("to_member_id").eq("from_member_id", memberId);
  if (outError) throw outError;
  const ids = (outgoing ?? []).map((r: {to_member_id:number}) => r.to_member_id);
  if (!ids.length) return [];
  const { data: incoming, error: inError } = await db.from("member_likes").select("from_member_id").eq("to_member_id", memberId).in("from_member_id", ids);
  if (inError) throw inError;
  const matched = (incoming ?? []).map((r: {from_member_id:number}) => r.from_member_id);
  if (!matched.length) return [];
  const { data, error } = await db.from("member_directory").select("id,full_name,gender,country,region_city,occupation,marital_status").in("id", matched);
  if (error) throw error;
  return (data ?? []) as DirectoryMember[];
}
