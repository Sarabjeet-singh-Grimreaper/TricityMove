import dotenv from "dotenv";
dotenv.config();
const connection = process.env.DATABASE_URL ??
    "postgresql://tricity:tricity_dev@localhost:5432/tricity_bus";
const config = {
    development: {
        client: "pg",
        connection,
        migrations: {
            directory: "./src/db/migrations",
            extension: "ts",
        },
        seeds: {
            directory: "./src/db/seeds",
            extension: "ts",
        },
    },
    production: {
        client: "pg",
        connection,
        migrations: {
            directory: "./dist/db/migrations",
            extension: "js",
        },
        seeds: {
            directory: "./dist/db/seeds",
            extension: "js",
        },
    },
};
export default config;
//# sourceMappingURL=knexfile.js.map