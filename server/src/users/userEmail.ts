/**
 * userEmail.ts
 * Maps between emails and the usernames stored in Users.ritUsername. Usernames are the full email
 * under Google sign-in unless GOOGLE_TRIM_EMAIL_DOMAIN is set; SAML usernames never include the domain.
 */

const DEFAULT_EMAIL_DOMAIN = "rit.edu";

export function emailToUsername(email: string): string {
  const normalized = email.trim().toLowerCase();
  const isGoogle = process.env.AUTH_PROVIDER === "google";
  const keepDomain = isGoogle && process.env.GOOGLE_TRIM_EMAIL_DOMAIN !== "true";
  return keepDomain ? normalized : normalized.split("@")[0];
}

export function usernameToEmail(username: string): string {
  return username.includes("@") ? username : `${username}@${DEFAULT_EMAIL_DOMAIN}`;
}

/** Where to send mail for a user: the email an unclaimed account was created with, else derived from the username */
export function emailForUser(user: { ritUsername: string; email?: string | null }): string {
  return user.email ?? usernameToEmail(user.ritUsername);
}
