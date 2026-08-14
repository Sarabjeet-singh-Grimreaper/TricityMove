import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable("routes", (table) => {
    table.string("gtfs_route_id", 100).nullable().index();
  });

  await knex.schema.alterTable("trips", (table) => {
    table.string("gtfs_trip_id", 100).nullable().index();
  });

  await knex.schema.alterTable("vehicles", (table) => {
    table.string("gtfs_vehicle_id", 100).nullable().index();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("vehicles", (table) => {
    table.dropColumn("gtfs_vehicle_id");
  });

  await knex.schema.alterTable("trips", (table) => {
    table.dropColumn("gtfs_trip_id");
  });

  await knex.schema.alterTable("routes", (table) => {
    table.dropColumn("gtfs_route_id");
  });
}
