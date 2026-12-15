import type { Knex } from "knex";

// Keeps a history of tool loans so loaner-tool achievements survive returns.
export async function up(knex: Knex): Promise<void> {
  if (await knex.schema.hasTable("ToolLoans")) return;

  await knex.schema.createTable("ToolLoans", (t) => {
    t.increments("id").primary();
    t.integer("userID").references("id").inTable("Users").notNullable()
      .onUpdate("CASCADE")
      .onDelete("CASCADE");
    t.integer("toolItemInstanceID").nullable();
    t.timestamp("borrowedAt").notNullable().defaultTo(knex.fn.now());
    t.index(["userID"]);
  });

  // Loans that are already out count as history
  await knex.raw(`
    INSERT INTO "ToolLoans" ("userID", "toolItemInstanceID", "borrowedAt")
    SELECT "borrowerUserID", "id", COALESCE("borrowedAt", NOW())
    FROM "ToolItemInstances"
    WHERE "borrowerUserID" IS NOT NULL
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("ToolLoans");
}
