"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendInviteEmail } from "@/lib/email";

const invitationSchema = z.object({
  tripId: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(["viewer", "editor"]),
});

export async function sendInvitation(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = invitationSchema.safeParse({
    tripId: formData.get("tripId"),
    email: formData.get("email"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    throw new Error("Validation failed");
  }

  const { tripId, email, role } = parsed.data;

  // Verify user owns the trip
  const { data: trip } = await supabase
    .from("trips")
    .select("id, title")
    .eq("id", tripId)
    .eq("owner_id", user.id)
    .single();

  if (!trip) {
    throw new Error("Trip not found or you are not the owner");
  }

  // Revoke any existing invitation for the same trip + email (all statuses to avoid unique constraint)
  await supabase
    .from("trip_invitations")
    .delete()
    .eq("trip_id", tripId)
    .eq("email", email);

  // Create new invitation
  const { data: invitation, error } = await supabase
    .from("trip_invitations")
    .insert({
      trip_id: tripId,
      invited_by: user.id,
      email,
      role,
    })
    .select()
    .single();

  if (error || !invitation) {
    throw new Error(error?.message ?? "Failed to create invitation");
  }

  // Get inviter's display name
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();

  const inviterName = profile?.display_name ?? "Someone";

  await sendInviteEmail({
    to: email,
    inviterName,
    tripTitle: trip.title,
    role,
    token: invitation.token,
  });

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function revokeInvitation(invitationId: string, tripId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Verify user owns the trip
  const { data: trip } = await supabase
    .from("trips")
    .select("id")
    .eq("id", tripId)
    .eq("owner_id", user.id)
    .single();

  if (!trip) throw new Error("Not authorized");

  const { error } = await supabase
    .from("trip_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("trip_id", tripId);

  if (error) throw new Error("Failed to revoke invitation");

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function removeMember(memberId: string, tripId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Verify user owns the trip
  const { data: trip } = await supabase
    .from("trips")
    .select("id")
    .eq("id", tripId)
    .eq("owner_id", user.id)
    .single();

  if (!trip) throw new Error("Not authorized");

  const { error } = await supabase
    .from("trip_members")
    .delete()
    .eq("id", memberId)
    .eq("trip_id", tripId);

  if (error) throw new Error("Failed to remove member");

  revalidatePath(`/trips/${tripId}/edit`);
}

export async function acceptInvitation(token: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Find pending invitation by token
  const { data: invitation } = await supabase
    .from("trip_invitations")
    .select("*")
    .eq("token", token)
    .eq("status", "pending")
    .single();

  if (!invitation) {
    throw new Error("Invitation not found or already used");
  }

  // Check 7-day expiry
  const createdAt = new Date(invitation.created_at);
  const now = new Date();
  const diffDays = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);

  if (diffDays > 7) {
    throw new Error("Invitation has expired");
  }

  // Verify the logged-in user's email matches the invitation
  const { data: { user: fullUser } } = await supabase.auth.getUser();
  if (!fullUser?.email || fullUser.email.toLowerCase() !== invitation.email.toLowerCase()) {
    throw new Error("This invitation was sent to a different email address");
  }

  // Upsert member (handles race condition with ON CONFLICT)
  const { error: memberError } = await supabase
    .from("trip_members")
    .upsert(
      {
        trip_id: invitation.trip_id,
        user_id: user.id,
        role: invitation.role,
        accepted_at: new Date().toISOString(),
      },
      { onConflict: "trip_id,user_id" }
    );

  if (memberError) throw new Error("Failed to join trip");

  // Mark invitation as accepted
  const { error: invError } = await supabase
    .from("trip_invitations")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  if (invError) throw new Error("Failed to update invitation");

  redirect(`/trips/${invitation.trip_id}/edit`);
}
