"use client";

import { useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserPlus, X, Pencil, Eye } from "lucide-react";
import { sendInvitation, removeMember, revokeInvitation } from "@/lib/actions/collaboration";
import type { TripMemberWithProfile, TripInvitation } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

interface Props {
  tripId: string;
  members: TripMemberWithProfile[];
  pendingInvitations: TripInvitation[];
}

export default function MembersSection({ tripId, members, pendingInvitations }: Props) {
  const { t } = useTranslation();
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [isSending, startSending] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const handleSubmit = (formData: FormData) => {
    startSending(async () => {
      await sendInvitation(formData);
      formRef.current?.reset();
      setRole("viewer");
    });
  };

  return (
    <div className="space-y-4">
      <h3 className="font-display font-bold text-sm text-foreground">
        {t("collaboration.members")}
      </h3>

      {/* Invite form */}
      <form ref={formRef} action={handleSubmit} className="space-y-2">
        <input type="hidden" name="tripId" value={tripId} />
        <input type="hidden" name="role" value={role} />
        <Input
          name="email"
          type="email"
          placeholder={t("collaboration.emailPlaceholder")}
          required
          className="font-body text-sm"
        />
        <div className="flex gap-2">
          <Select value={role} onValueChange={(v: "viewer" | "editor") => setRole(v)}>
            <SelectTrigger className="flex-1 font-body text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="viewer">{t("collaboration.viewer")}</SelectItem>
              <SelectItem value="editor">{t("collaboration.editor")}</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit" size="sm" className="font-body" disabled={isSending}>
            <UserPlus className="w-4 h-4 mr-1" />
            {isSending ? t("collaboration.sending") : t("collaboration.invite")}
          </Button>
        </div>
      </form>

      {/* Current members */}
      {members.length > 0 && (
        <ul className="space-y-2">
          {members.map((member) => (
            <li key={member.id} className="flex items-center gap-2">
              {member.profile.avatar_url ? (
                <img
                  src={member.profile.avatar_url}
                  alt={member.profile.display_name ?? ""}
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-body text-muted-foreground">
                  {(member.profile.display_name ?? "?").charAt(0).toUpperCase()}
                </div>
              )}
              <span className="flex-1 font-body text-sm truncate">
                {member.profile.display_name ?? t("collaboration.unknown")}
              </span>
              {member.role === "editor" ? (
                <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
              ) : (
                <Eye className="w-3.5 h-3.5 text-muted-foreground" />
              )}
              <button
                type="button"
                onClick={() => removeMember(member.id, tripId)}
                className="text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Pending invitations */}
      {pendingInvitations.length > 0 && (
        <div className="space-y-2">
          <p className="font-body text-xs text-muted-foreground">
            {t("collaboration.pending")}
          </p>
          <ul className="space-y-2">
            {pendingInvitations.map((inv) => (
              <li key={inv.id} className="flex items-center gap-2">
                <span className="flex-1 font-body text-sm truncate text-muted-foreground">
                  {inv.email}
                </span>
                {inv.role === "editor" ? (
                  <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                )}
                <button
                  type="button"
                  onClick={() => revokeInvitation(inv.id, tripId)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
