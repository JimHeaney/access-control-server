import type { Knex } from "knex";

/**
 * Lets staff confirm when a makerspace is actually open or closed (instead of relying only on its hours).
 * manualStatus is the manager-controlled switch; staffStatus / staffStatusSetAt hold the latest staff choice.
 * A checklist task can set the status automatically when completed.
 */
export async function up(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("Makerspaces", "manualStatus"))) {
    await knex.schema.alterTable("Makerspaces", (t) => {
      t.boolean("manualStatus").notNullable().defaultTo(false);
      t.string("staffStatus").nullable();
      t.timestamp("staffStatusSetAt").nullable();
    });
  }

  if (!(await knex.schema.hasColumn("ChecklistTemplateTasks", "setsSpaceStatus"))) {
    await knex.schema.alterTable("ChecklistTemplateTasks", (t) => {
      t.boolean("setsSpaceStatus").notNullable().defaultTo(false);
    });
  }

  if (!(await knex.schema.hasColumn("ChecklistRunTasks", "setsSpaceStatus"))) {
    await knex.schema.alterTable("ChecklistRunTasks", (t) => {
      t.boolean("setsSpaceStatus").notNullable().defaultTo(false);
    });
  }
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("ChecklistRunTasks", (t) => t.dropColumn("setsSpaceStatus"));
  await knex.schema.alterTable("ChecklistTemplateTasks", (t) => t.dropColumn("setsSpaceStatus"));
  await knex.schema.alterTable("Makerspaces", (t) => {
    t.dropColumn("staffStatusSetAt");
    t.dropColumn("staffStatus");
    t.dropColumn("manualStatus");
  });
}
