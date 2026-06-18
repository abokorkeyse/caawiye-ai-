import { Resend } from "resend";

export async function sendNotificationEmail(input: {
  to: string;
  subject: string;
  html: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Caawiye AI <noreply@example.com>";

  if (!apiKey) {
    throw new Error("Resend is not configured.");
  }

  const resend = new Resend(apiKey);
  return resend.emails.send({ from, ...input });
}
