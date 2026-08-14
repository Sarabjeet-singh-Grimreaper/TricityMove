import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw("CREATE EXTENSION IF NOT EXISTS postgis");

  await knex.schema.createTable("bus_stops", (table) => {
    table.increments("id").primary();
    table.string("stop_name", 255).notNullable();
    table.string("sector_code", 50).notNullable();
    table.specificType("geom", "geometry(Point, 4326)").notNullable();
    table.timestamps(true, true);

    table.index("sector_code");
  });

  await knex.raw(
    "CREATE INDEX bus_stops_geom_idx ON bus_stops USING GIST (geom)"
  );

  await knex.schema.createTable("routes", (table) => {
    table.increments("id").primary();
    table.string("route_number", 20).notNullable().unique();
    table.string("route_name", 255).notNullable();
    table.specificType("polyline_path", "geometry(LineString, 4326)").notNullable();
    table.decimal("fare", 8, 2).notNullable().defaultTo(15.0);
    table.timestamps(true, true);
  });

  await knex.raw(
    "CREATE INDEX routes_polyline_path_idx ON routes USING GIST (polyline_path)"
  );

  await knex.schema.createTable("route_stops", (table) => {
    table.increments("id").primary();
    table
      .integer("route_id")
      .unsigned()
      .notNullable()
      .references("id")
      .inTable("routes")
      .onDelete("CASCADE");
    table
      .integer("stop_id")
      .unsigned()
      .notNullable()
      .references("id")
      .inTable("bus_stops")
      .onDelete("CASCADE");
    table.integer("stop_sequence").notNullable();
    table.unique(["route_id", "stop_id"]);
    table.unique(["route_id", "stop_sequence"]);
  });

  await knex.schema.createTable("trips", (table) => {
    table.increments("id").primary();
    table
      .integer("route_id")
      .unsigned()
      .notNullable()
      .references("id")
      .inTable("routes")
      .onDelete("CASCADE");
    table.string("bus_number", 20).notNullable();
    table.string("driver_id", 50).notNullable();
    table
      .enum("status", ["scheduled", "active", "completed", "cancelled"])
      .notNullable()
      .defaultTo("scheduled");
    table.timestamps(true, true);

    table.index(["route_id", "status"]);
  });

  await knex.schema.createTable("passes", (table) => {
    table.increments("id").primary();
    table.string("pass_code", 64).notNullable().unique();
    table.string("pass_type", 50).notNullable();
    table.decimal("amount", 8, 2).notNullable();
    table.timestamp("valid_from").notNullable();
    table.timestamp("valid_until").notNullable();
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("passes");
  await knex.schema.dropTableIfExists("trips");
  await knex.schema.dropTableIfExists("route_stops");
  await knex.schema.dropTableIfExists("routes");
  await knex.schema.dropTableIfExists("bus_stops");
}
