import type { Knex } from "knex";

// Achievements are stored once earned, so they stay with the account even if the source data changes.
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasTable("UserAchievements")) return;

  await knex.schema.createTable("UserAchievements", (t) => {
    t.integer("userID").references("id").inTable("Users").notNullable()
      .onUpdate("CASCADE")
      .onDelete("CASCADE");
    t.string("achievementID").notNullable();
    t.timestamp("earnedAt").notNullable().defaultTo(knex.fn.now());
    t.primary(["userID", "achievementID"]);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("UserAchievements");
}
