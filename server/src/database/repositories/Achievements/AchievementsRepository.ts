/**
 * AchievementsRepository.ts
 * Aggregate queries that feed a user's achievements and favorite equipment
 */

import { knex } from "../../knex/index.js";
import { AchievementStats, computeAchievements } from "../../../achievements/achievements.js";

export interface FavoriteEquipment {
  equipmentID: number;
  name: string;
  uses: number;
  /** Percentage (0-100) of all users who have used this equipment fewer times */
  percentile: number;
}

const num = (v: unknown) => Number(v ?? 0);

export async function getEarnedAchievementIDs(userID: number): Promise<Set<string>> {
  const rows = await knex("UserAchievements").where({ userID }).select("achievementID");
  return new Set(rows.map((r) => r.achievementID));
}

/** Record an achievement against the account; does nothing if already earned */
export async function awardAchievement(userID: number, achievementID: string): Promise<void> {
  await knex("UserAchievements").insert({ userID, achievementID }).onConflict(["userID", "achievementID"]).ignore();
}

/**
 * Check a user's history and permanently record any achievements they have now earned.
 * Call this after any action that can advance an achievement. Errors are logged, never thrown,
 * so a failure here can't break the action that triggered it.
 * @returns the achievement IDs the user has earned (including ones just awarded)
 */
export async function awardEarnedAchievements(userID: number): Promise<Set<string>> {
  const earned = await getEarnedAchievementIDs(userID).catch(() => new Set<string>());
  try {
    const stats = await getAchievementStats(userID);
    for (const a of computeAchievements(stats, earned)) {
      if (a.unlocked && !earned.has(a.id)) {
        await awardAchievement(userID, a.id);
        earned.add(a.id);
      }
    }
  } catch (err) {
    console.error(`Failed to update achievements for user ${userID}`, err);
  }
  return earned;
}

export async function getAchievementStats(userID: number): Promise<AchievementStats> {
  const [
    swipeDays,
    makerspacesPerDay,
    totalMakerspaces,
    perEquipment,
    equipmentPerDay,
    certifications,
    failedQuizzes,
    failedActivations,
    toolsBorrowed,
  ] = await Promise.all([
    knex("RoomSwipes").where({ userID }).distinct(knex.raw(`to_char("dateTime", 'YYYY-MM-DD') as day`)),
    knex("RoomSwipes as s").join("Rooms as r", "r.id", "s.roomID").where("s.userID", userID)
      .whereNotNull("r.makerspaceID")
      .groupByRaw(`date(s."dateTime")`)
      .select(knex.raw(`count(distinct r."makerspaceID") as count`)),
    knex("Makerspaces").count({ count: "*" }).first(),
    knex("EquipmentSessions").where({ userID }).whereNotNull("equipmentID").groupBy("equipmentID").select(knex.raw(`count(*) as count`)),
    knex("EquipmentSessions").where({ userID }).whereNotNull("equipmentID")
      .groupByRaw(`date("start")`)
      .select(knex.raw(`count(distinct "equipmentID") as count`)),
    knex("PassedModules").where({ userID }).count({ count: "*" }).first(),
    knex("ModuleSubmissions").where({ makerID: userID, passed: false }).count({ count: "*" }).first(),
    knex("UnlockAttemptLogs").where({ userID, success: false }).count({ count: "*" }).first(),
    knex("ToolItemInstances").where({ borrowerUserID: userID }).count({ count: "*" }).first(),
  ]);

  const maxOf = (rows: { count?: unknown }[]) => rows.reduce((m, r) => Math.max(m, num(r.count)), 0);

  return {
    signInDays: swipeDays.map((r: { day: string }) => r.day),
    certifications: num(certifications?.count),
    failedQuizzes: num(failedQuizzes?.count),
    failedActivations: num(failedActivations?.count),
    maxActivationsOfOneEquipment: maxOf(perEquipment),
    maxEquipmentInOneDay: maxOf(equipmentPerDay),
    maxMakerspacesInOneDay: maxOf(makerspacesPerDay),
    totalMakerspaces: num(totalMakerspaces?.count),
    toolsBorrowed: num(toolsBorrowed?.count),
  };
}

export async function getFavoriteEquipment(userID: number): Promise<FavoriteEquipment | null> {
  const top = await knex("EquipmentSessions as s")
    .join("Equipment as e", "e.id", "s.equipmentID")
    .where("s.userID", userID)
    .groupBy("e.id", "e.name")
    .select("e.id as equipmentID", "e.name", knex.raw("count(*) as uses"))
    .orderBy("uses", "desc")
    .first();
  if (!top) return null;

  const uses = num(top.uses);
  const totals = await knex.raw(
    `SELECT
       (SELECT count(*) FROM "Users") AS total,
       (SELECT count(*) FROM "Users" u
         WHERE (SELECT count(*) FROM "EquipmentSessions" es
                WHERE es."equipmentID" = ? AND es."userID" = u.id) < ?) AS fewer`,
    [top.equipmentID, uses]
  );
  const { total, fewer } = totals.rows[0];
  const percentile = num(total) > 0 ? Math.round((num(fewer) / num(total)) * 1000) / 10 : 0;

  return { equipmentID: top.equipmentID, name: top.name, uses, percentile };
}
