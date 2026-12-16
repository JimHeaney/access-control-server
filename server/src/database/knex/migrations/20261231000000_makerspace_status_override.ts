import type { Knex } from "knex";

// Optional staff-controlled open/close override. statusOverrideDay is the (New York) calendar day it was set; overrides expire at day end.
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasColumn("Makerspaces", "statusControlEnabled")) return;
  await knex.schema.alterTable("Makerspaces", (t) => {
    t.boolean("statusControlEnabled").notNullable().defaultTo(false);
    t.string("statusOverride", 10).notNullable().defaultTo("AUTO");
    t.string("statusOverrideDay", 10).nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  if (!(await knex.schema.hasColumn("Makerspaces", "statusControlEnabled"))) return;
  await knex.schema.alterTable("Makerspaces", (t) => {
    t.dropColumns("statusControlEnabled", "statusOverride", "statusOverrideDay");
  });
}
