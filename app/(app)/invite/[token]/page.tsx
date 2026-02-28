import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { acceptInvitation } from "@/lib/actions/collaboration";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: Props) {
  const { token } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/en/login?next=/invite/${token}`);
  }

  // Validate the token
  const { data: invitation } = await supabase
    .from("trip_invitations")
    .select("*")
    .eq("token", token)
    .eq("status", "pending")
    .single();

  if (!invitation) {
    notFound();
  }

  // Check 7-day expiry
  const createdAt = new Date(invitation.created_at);
  const now = new Date();
  const daysDiff =
    (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
  if (daysDiff > 7) {
    notFound();
  }

  // Accept the invitation (this will redirect)
  await acceptInvitation(token);

  // Fallback redirect
  redirect("/dashboard");
}
