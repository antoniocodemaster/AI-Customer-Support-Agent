import { Resend } from "resend";
import { config } from "../config";

type Email = { to: string; subject: string; text: string };

const { resendApiKey, from } = config.email;
if (resendApiKey && !from) {
  throw new Error("RESEND_API_KEY is set but EMAIL_FROM is missing (see server/.env.example)");
}
const resend = resendApiKey ? new Resend(resendApiKey) : undefined;

/**
 * Sends through Resend when RESEND_API_KEY is set. Otherwise prints the email to the console,
 * so local development works with no email account (the reset link shows up in the server log).
 */
export const sendEmail = async ({ to, subject, text }: Email) => {
  if (!resend || !from) {
    console.log(
      `\n[email: not sent, RESEND_API_KEY is not set]\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`,
    );
    return;
  }
  const { error } = await resend.emails.send({ from, to, subject, text });
  if (error) throw new Error(`Resend error: ${error.message}`);
};
