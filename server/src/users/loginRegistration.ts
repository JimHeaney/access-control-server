/**
 * loginRegistration.ts
 * Shared by every auth provider: turns a successful login into a user row, creating the account
 * or claiming an unclaimed one, and sending the welcome email either way.
 */

import { claimUser, createUser } from "../database/repositories/Users/UserRepository.js";
import { UserRow } from "../database/knex/tables.js";
import { send_welcome_email } from "../integrations/email/email.js";
import { emailForUser } from "./userEmail.js";

export async function registerLogin(
  existing: UserRow | undefined,
  profile: { firstName: string; lastName: string; ritUsername: string }
): Promise<UserRow> {
  let user = existing;
  if (!user) {
    user = await createUser(profile);
  } else if (!user.claimed) {
    user = await claimUser(user.id, profile.firstName, profile.lastName);
  } else {
    return user;
  }

  // Not awaited: a mail failure must never block login
  void send_welcome_email(emailForUser(user), user.firstName);
  return user;
}
