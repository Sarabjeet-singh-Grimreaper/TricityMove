import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("vehicles", (table) => {
    table
      .string("bus_type", 20)
      .notNullable()
      .defaultTo("unknown")
      .index();

    table
      .boolean("verified")
      .notNullable()
      .defaultTo(false);

    table.string("data_source", 100).nullable();
    table.timestamp("verified_at").nullable();
  });

  await knex.raw(`
    ALTER TABLE vehicles
    ADD CONSTRAINT vehicles_bus_type_check
    CHECK (bus_type IN ('ac', 'non_ac', 'unknown'))
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE vehicles
    DROP CONSTRAINT IF EXISTS vehicles_bus_type_check
  `);

  await knex.schema.alterTable("vehicles", (table) => {
    table.dropColumn("bus_type");
    table.dropColumn("verified");
    table.dropColumn("data_source");
    table.dropColumn("verified_at");
  });
}
