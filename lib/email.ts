import { Resend } from "resend";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface SendInviteEmailParams {
  to: string;
  inviterName: string;
  tripTitle: string;
  role: "viewer" | "editor";
  token: string;
}

export async function sendInviteEmail({
  to,
  inviterName,
  tripTitle,
  role,
  token,
}: SendInviteEmailParams) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const inviteUrl = `${baseUrl}/invite/${token}`;

  const roleLabel = role === "editor" ? "an editor" : "a viewer";
  const safeName = escapeHtml(inviterName);
  const safeTitle = escapeHtml(tripTitle);

  await getResend().emails.send({
    from: "Roteero <noreply@roteero.com>",
    to,
    subject: `${inviterName} invited you to collaborate on "${tripTitle}"`,
    html: `
      <div style="font-family: 'DM Sans', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
        <h1 style="font-family: 'Playfair Display', serif; font-size: 24px; color: #1a1a1a; margin-bottom: 16px;">
          You're invited!
        </h1>
        <p style="font-size: 16px; color: #4a4a4a; line-height: 1.6;">
          <strong>${safeName}</strong> has invited you as <strong>${roleLabel}</strong> on the trip <strong>&ldquo;${safeTitle}&rdquo;</strong>.
        </p>
        <a href="${inviteUrl}" style="display: inline-block; margin-top: 24px; padding: 12px 32px; background-color: #1a1a1a; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 500;">
          Accept Invitation
        </a>
        <p style="font-size: 13px; color: #999; margin-top: 24px;">
          This invitation expires in 7 days. If you didn't expect this email, you can ignore it.
        </p>
      </div>
    `,
  });
}
