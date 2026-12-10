import { z } from "zod";

const configuration = z.object({
  apiKey: z.string().trim().min(1),
  from: z.string().trim().min(1),
});

function getConfiguration() {
  return configuration.safeParse({
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.MAIL_FROM,
  });
}

export function hasLicenseEmailConfig() {
  return getConfiguration().success;
}

export async function sendLicenseEmail(input: { orderId: string; email: string; key: string }) {
  const config = getConfiguration();
  if (!config.success) throw new Error("License email is unavailable.");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.data.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `soundi-pro-license/${input.orderId}`,
    },
    body: JSON.stringify({
      from: config.data.from,
      to: [input.email],
      subject: "Your Soundi Pro key",
      text: [
        "Thank you for buying Soundi Pro.",
        "",
        input.key,
        "",
        "Open Soundi on the PC you want to activate. In the Soundi Pro activation screen, enter this key and the email address you used at checkout.",
        "",
        "One key activates one PC. Keep this email for your records.",
      ].join("\n"),
    }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error("License email could not be sent.");
}
