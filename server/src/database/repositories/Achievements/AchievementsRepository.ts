/**
 * AchievementsRepository.ts
 * Aggregate queries that feed a user's achievements and favorite equipment
 */

import { knex } from "../../knex/index.js";
import { AchievementStats, computeAchievements, longestGapDays } from "../../../achievements/achievements.js";
import { getMakerspaceHoursOnDay } from "../Makerspaces/MakerspaceHoursRepository.js";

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

export async function getEarnedDates(userID: number): Promise<Map<string, string>> {
  const rows = await knex("UserAchievements").where({ userID }).select("achievementID", "earnedAt");
  return new Map(rows.map((r) => [r.achievementID, new Date(r.earnedAt).toISOString()]));
}

/** Percentage (0-100) of all users who have earned each achievement */
export async function getAchievementRarity(): Promise<Map<string, number>> {
  const [{ count: total }] = await knex("Users").count({ count: "*" });
  const rows = await knex("UserAchievements").groupBy("achievementID").select<{ achievementID: string; count: unknown }[]>("achievementID", knex.raw("count(*) as count"));
  const totalUsers = Math.max(num(total), 1);
  return new Map(rows.map((r) => [r.achievementID, (num(r.count) / totalUsers) * 100]));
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

const SIGN_IN_WINDOW_MINUTES = 10;
const CLOSER_WINDOW_MINUTES = 30;
const MAKERSPACE_TIMEZONE = "America/New_York";

/** Record that the user signed into the website today, then award anything that unlocks. Errors are logged, never thrown. */
export async function recordSiteVisit(userID: number): Promise<void> {
  try {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: MAKERSPACE_TIMEZONE }).format(new Date());
    await knex("UserSiteVisits").insert({ userID, day }).onConflict(["userID", "day"]).ignore();
    await awardEarnedAchievements(userID);
  } catch (err) {
    console.error(`Failed to record site visit for user ${userID}`, err);
  }
}

/**
 * Award Early Bird (sign-in within 10 minutes of opening) and Closer (sign-in within 30 minutes of closing).
 * Checked at sign-in time since opening hours can change afterwards. Errors are logged, never thrown.
 */
export async function awardHoursAchievements(userID: number, roomID: number): Promise<void> {
  try {
    const room = await knex("Rooms").where({ id: roomID }).first("makerspaceID");
    if (!room?.makerspaceID) return;

    const now = new Date();
    const hours = await getMakerspaceHoursOnDay(now, room.makerspaceID);
    if (hours.closed || !hours.open || !hours.close) return;

    const toMinutes = (t: string) => {
      const [h, m] = String(t).split(":").map(Number);
      return h * 60 + m;
    };
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: MAKERSPACE_TIMEZONE, hour: "numeric", minute: "numeric", hourCycle: "h23",
    }).formatToParts(now);
    const nowMinutes = Number(parts.find((p) => p.type === "hour")?.value) * 60 + Number(parts.find((p) => p.type === "minute")?.value);

    if (Math.abs(nowMinutes - toMinutes(hours.open)) <= SIGN_IN_WINDOW_MINUTES) {
      await awardAchievement(userID, "early-bird");
    }
    const untilClose = toMinutes(hours.close) - nowMinutes;
    if (untilClose >= 0 && untilClose <= CLOSER_WINDOW_MINUTES) {
      await awardAchievement(userID, "closer");
    }
  } catch (err) {
    console.error(`Failed to check hours achievements for user ${userID}`, err);
  }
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
    longestSession,
    distinctEquipment,
    quizOutcomes,
    quizPassDays,
    makerspaceCoverage,
    siteVisits,
  ] = await Promise.all([
    knex("RoomSwipes").where({ userID }).distinct<{ day: string }[]>(knex.raw(`to_char("dateTime", 'YYYY-MM-DD') as day`)),
    knex("RoomSwipes as s").join("Rooms as r", "r.id", "s.roomID").where("s.userID", userID)
      .whereNotNull("r.makerspaceID")
      .groupByRaw(`date(s."dateTime")`)
      .select<{ count: unknown }[]>(knex.raw(`count(distinct r."makerspaceID") as count`)),
    knex("Makerspaces").count({ count: "*" }).first(),
    knex("EquipmentSessions").where({ userID }).whereNotNull("equipmentID").groupBy("equipmentID").select<{ count: unknown }[]>(knex.raw(`count(*) as count`)),
    knex("EquipmentSessions").where({ userID }).whereNotNull("equipmentID")
      .groupByRaw(`date("start")`)
      .select<{ count: unknown }[]>(knex.raw(`count(distinct "equipmentID") as count`)),
    knex("PassedModules").where({ userID }).count({ count: "*" }).first(),
    knex("ModuleSubmissions").where({ makerID: userID, passed: false }).count({ count: "*" }).first(),
    knex("UnlockAttemptLogs").where({ userID, success: false }).count({ count: "*" }).first(),
    knex("ToolItemInstances").where({ borrowerUserID: userID }).count({ count: "*" }).first(),
    knex("EquipmentSessions").where({ userID }).max({ longest: "sessionLength" }).first(),
    knex("EquipmentSessions").where({ userID }).whereNotNull("equipmentID").countDistinct({ count: "equipmentID" }).first(),
    knex.raw(
      `SELECT
         count(*) FILTER (WHERE first_passed) AS first_try,
         count(*) FILTER (WHERE NOT first_passed AND ever_passed) AS retry
       FROM (
         SELECT
           (array_agg(passed ORDER BY "submissionDate", id))[1] AS first_passed,
           bool_or(passed) AS ever_passed
         FROM "ModuleSubmissions"
         WHERE "makerID" = ?
         GROUP BY "moduleID"
       ) q`,
      [userID]
    ),
    knex("ModuleSubmissions").where({ makerID: userID, passed: true })
      .groupByRaw(`date("submissionDate")`)
      .select<{ count: unknown }[]>(knex.raw(`count(distinct "moduleID") as count`)),
    // ACS-equipped means at least one instance is paired to a reader
    knex.raw(
      `SELECT r."makerspaceID" AS id,
              count(*) AS total,
              count(*) FILTER (WHERE EXISTS (
                SELECT 1 FROM "EquipmentSessions" u WHERE u."equipmentID" = e.id AND u."userID" = ?
              )) AS used
       FROM "Equipment" e
       JOIN "Rooms" r ON r.id = e."roomID"
       WHERE e.archived = false AND r."makerspaceID" IS NOT NULL
         AND EXISTS (SELECT 1 FROM "EquipmentInstances" i WHERE i."equipmentID" = e.id AND i."accessControllerID" IS NOT NULL)
       GROUP BY r."makerspaceID"`,
      [userID]
    ),
    knex("UserSiteVisits").where({ userID }).select<{ day: string }[]>("day"),
  ]);

  const maxOf = (rows: { count?: unknown }[]) => rows.reduce((m, r) => Math.max(m, num(r.count)), 0);

  // Closest makerspace to being fully covered
  const best = (makerspaceCoverage.rows as { total: unknown; used: unknown }[])
    .map((r) => ({ total: num(r.total), used: num(r.used) }))
    .sort((a, b) => b.used / b.total - a.used / a.total || b.total - a.total)[0];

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
    earlyBirdSignIns: 0,
    longestSessionSeconds: num(longestSession?.longest),
    firstTryPasses: num(quizOutcomes.rows[0]?.first_try),
    retryPasses: num(quizOutcomes.rows[0]?.retry),
    distinctEquipmentUsed: num(distinctEquipment?.count),
    longestSignInGapDays: longestGapDays(swipeDays.map((r: { day: string }) => r.day)),
    fullHouseUsed: best?.used ?? 0,
    fullHouseTotal: best?.total ?? 0,
    maxQuizPassesInOneDay: maxOf(quizPassDays),
    siteVisitDays: siteVisits.map((r) => r.day),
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
