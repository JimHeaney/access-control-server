/**
 * EquipmentSessionsRepository.ts
 * DB Operations for Equipment Sessions
 */

import { knex } from "../../knex/index.js";
import { awardEarnedAchievements } from "../Achievements/AchievementsRepository.js";
import { EquipmentSessionRow } from "../../knex/tables.js";

/**
 * Insert a new Equipment Session into table
 * @param equipmentID ID of equipment in use
 * @param userID ID of user who activated equipment
 * @param readerSlug name of ACS reader representing instance of equipment
 * @returns created Equipment Session
 */
export async function createEquipmentSession(equipmentID: number, userID: number, readerSlug?: string): Promise<EquipmentSessionRow> {
    const [result] = await knex("EquipmentSessions").insert({ equipmentID, userID, readerSlug }).returning("*");
    void awardEarnedAchievements(userID);
    return result;
}

/**
 * Fetch all equipment sessions where the length is not 0
 * @returns all finished Equipment Sessions
 */
export async function getEquipmentSessions(): Promise<EquipmentSessionRow[]> {
    return await knex("EquipmentSessions").select().where("sessionLength", "!=", 0);
}

/**
 * Update the last session made with the noted equipment and reader with a new session Length
 * @param equipmentID ID of equipment to filter by
 * @param sessionLength new session length in seconds
 * @param readerSlug readerSlug to filter by
 * @returns updated Equipment Session
 */
export async function endLatestEquipmentSession(equipmentID: number, readerSlug: string) {
    const latest = await knex("EquipmentSessions").select()
        .where({ equipmentID, readerSlug })
        .orderBy("start", "desc")
        .first();
    if (latest == undefined) return undefined;
    const result = await knex("EquipmentSessions")
        .update({ sessionLength: Math.floor(((new Date()).getTime() - latest.start.getTime()) / 1000) })
        .where({ id: latest.id });
    if (latest.userID) void awardEarnedAchievements(latest.userID);
    return result;
}

/**
 * Delete all EquipmentSessions with sessionLength still set to NULL
 * @returns number of rows deleted
 */
export async function pruneNullLengthEquipmentSessions(): Promise<number> {
    return await knex("EquipmentSessions").delete().havingNull("sessionLength");
}