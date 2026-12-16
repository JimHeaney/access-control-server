import type { Knex } from "knex";

// A task flagged setsShopOpen switches the makerspace's staff status override to AUTO when a staff member completes it
export async function up(knex: Knex): Promise<void> {
  for (const table of ["ChecklistTemplateTasks", "ChecklistRunTasks"]) {
    if (!(await knex.schema.hasColumn(table, "setsShopOpen"))) {
      await knex.schema.alterTable(table, (t) => {
        t.boolean("setsShopOpen").notNullable().defaultTo(false);
      });
    }
  }
}

export async function down(knex: Knex): Promise<void> {
  for (const table of ["ChecklistTemplateTasks", "ChecklistRunTasks"]) {
    if (await knex.schema.hasColumn(table, "setsShopOpen")) {
      await knex.schema.alterTable(table, (t) => {
        t.dropColumn("setsShopOpen");
      });
    }
  }
}
