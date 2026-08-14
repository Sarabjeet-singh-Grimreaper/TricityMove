import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // 1. Alter bus_stops table
  await knex.schema.alterTable("bus_stops", (table) => {
    table.string("name_en", 255);
    table.string("name_hi", 255);
    table.string("name_pa", 255);
    table.string("direction", 100);
    table.boolean("shelter_available").defaultTo(false);
    table.boolean("accessible").defaultTo(false);
    table.text("landmark_description");
    table.timestamp("verified_at");
  });

  // 2. Create vehicles table
  await knex.schema.createTable("vehicles", (table) => {
    table.increments("id").primary();
    table.string("official_vehicle_code", 100).notNullable().unique();
    table.string("registration_number", 100).notNullable();
    table.string("operator", 100).notNullable().defaultTo("CTU");
    table.string("status", 50).notNullable().defaultTo("active");
    table.jsonb("accessibility_features").nullable();
    table.timestamps(true, true);
  });

  // 3. Create vehicle_positions table
  await knex.schema.createTable("vehicle_positions", (table) => {
    table.increments("id").primary();
    table
      .integer("vehicle_id")
      .unsigned()
      .notNullable()
      .references("id")
      .inTable("vehicles")
      .onDelete("CASCADE");
    table
      .integer("trip_id")
      .unsigned()
      .nullable()
      .references("id")
      .inTable("trips")
      .onDelete("SET NULL");
    table.decimal("latitude", 10, 8).notNullable();
    table.decimal("longitude", 11, 8).notNullable();
    table.decimal("heading", 5, 2).nullable();
    table.decimal("speed", 5, 2).nullable();
    table.timestamp("recorded_at").notNullable();
    table.timestamp("received_at").notNullable().defaultTo(knex.fn.now());
    table.decimal("quality_score", 3, 2).defaultTo(1.0);
  });

  // 4. Create service_alerts table
  await knex.schema.createTable("service_alerts", (table) => {
    table.increments("id").primary();
    table.enum("severity", ["info", "warning", "critical"]).notNullable().defaultTo("info");
    table.jsonb("title").notNullable(); // { en: string, hi?: string, pa?: string }
    table.jsonb("description").notNullable(); // { en: string, hi?: string, pa?: string }
    table.jsonb("affected_routes").nullable(); // Array of route IDs: number[]
    table.jsonb("affected_stops").nullable(); // Array of stop IDs: number[]
    table.timestamp("start_time").notNullable();
    table.timestamp("end_time").nullable();
    table.string("source", 100).notNullable().defaultTo("admin");
    table.string("status", 50).notNullable().defaultTo("published");
    table.timestamps(true, true);
  });

  // 5. Create feedback_reports table
  await knex.schema.createTable("feedback_reports", (table) => {
    table.increments("id").primary();
    table.string("category", 100).notNullable(); // wrong_location, crowding, safety, etc.
    table
      .integer("route_id")
      .unsigned()
      .nullable()
      .references("id")
      .inTable("routes")
      .onDelete("SET NULL");
    table
      .integer("stop_id")
      .unsigned()
      .nullable()
      .references("id")
      .inTable("bus_stops")
      .onDelete("SET NULL");
    table.text("description").notNullable();
    table.string("photo_url", 500).nullable();
    table.timestamp("submitted_at").notNullable().defaultTo(knex.fn.now());
    table.string("status", 50).notNullable().defaultTo("pending");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("feedback_reports");
  await knex.schema.dropTableIfExists("service_alerts");
  await knex.schema.dropTableIfExists("vehicle_positions");
  await knex.schema.dropTableIfExists("vehicles");

  await knex.schema.alterTable("bus_stops", (table) => {
    table.dropColumn("name_en");
    table.dropColumn("name_hi");
    table.dropColumn("name_pa");
    table.dropColumn("direction");
    table.dropColumn("shelter_available");
    table.dropColumn("accessible");
    table.dropColumn("landmark_description");
    table.dropColumn("verified_at");
  });
}
