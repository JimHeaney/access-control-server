import type { Knex } from "knex";

/**
 * Hourly Construct Credit pay for shifts.
 * - ShiftCreditRates holds the hourly rate (in cents) every staff member earns for shifts in a makerspace; no row or 0 means no pay.
 * - ShiftAssignments.creditedAt is set once an assignment has been paid out (or deliberately skipped) so it is never paid twice.
 */
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasTable("ShiftCreditRates"))) {
    await knex.schema.createTable("ShiftCreditRates", (t) => {
      t.integer("makerspaceID").primary().references("id").inTable("Makerspaces").onDelete("CASCADE");
      t.integer("rateCents").notNullable().defaultTo(0);
    });
  }

  if (!(await knex.schema.hasColumn("ShiftAssignments", "creditedAt"))) {
    await knex.schema.alterTable("ShiftAssignments", (t) => {
      t.timestamp("creditedAt", { useTz: true }).nullable();
    });
    // Assignments that already ended before this feature existed are never paid retroactively.
    await knex("ShiftAssignments").where("endTime", "<=", knex.fn.now()).update({ creditedAt: knex.fn.now() });
  }
}

export async function down(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("ShiftAssignments", "creditedAt")) {
    await knex.schema.alterTable("ShiftAssignments", (t) => {
      t.dropColumn("creditedAt");
    });
  }
  await knex.schema.dropTableIfExists("ShiftCreditRates");
}
