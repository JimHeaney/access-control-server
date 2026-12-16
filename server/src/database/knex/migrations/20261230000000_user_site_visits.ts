import type { Knex } from "knex";

// One row per user per calendar day they signed into the website (as opposed to a makerspace)
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasTable("UserSiteVisits")) return;

  await knex.schema.createTable("UserSiteVisits", (t) => {
    t.integer("userID").references("id").inTable("Users").notNullable()
      .onUpdate("CASCADE")
      .onDelete("CASCADE");
    t.string("day", 10).notNullable();
    t.primary(["userID", "day"]);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("UserSiteVisits");
}
