import * as ShiftRepo from "../database/repositories/Shifts/ShiftRepository.js";
import * as UserRepo from "../database/repositories/Users/UserRepository.js";
import * as CurrencyAccountRepo from "../database/repositories/Currency/CurrencyAccountsRepository.js";
import { getShiftLimits } from "./shiftLogic.js";
import { shiftCreditCents, shiftCreditDescription } from "./shiftCredits.js";

/** Pays staff for accepted shift time that has ended since the last run */
export async function payCompletedShifts(): Promise<void> {
  const { timeZone } = getShiftLimits();
  for (const a of await ShiftRepo.getPayableAssignments()) {
    const cents = shiftCreditCents(a.startTime, a.endTime, a.rateCents);
    if (!(await ShiftRepo.markAssignmentCredited(a.id))) {
      continue;
    }
    if (cents <= 0) {
      continue;
    }
    try {
      const user = await UserRepo.getUserByIDOrUndefined(a.userID);
      if (!user?.accountID) {
        throw new Error(`User ${a.userID} has no currency account`);
      }
      await CurrencyAccountRepo.adjustAccountBalanceCents(
        user.accountID,
        cents,
        "shift-credit",
        shiftCreditDescription(a.startTime, a.endTime, timeZone)
      );
    } catch (e) {
      console.error(`Shift credit for assignment ${a.id} failed; will retry`, e);
      await ShiftRepo.unmarkAssignmentCredited(a.id);
    }
  }
}
