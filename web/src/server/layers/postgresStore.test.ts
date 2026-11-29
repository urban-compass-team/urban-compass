/**
 * Runs the shared LayerStore contract against a real Postgres + PostGIS.
 * Needs TEST_DATABASE_URL (CI starts a PostGIS service container). The
 * database is wiped between tests, so NEVER point it at a real project.
 */
import path from "node:path";
import { afterAll, beforeAll, describe, it } from "vitest";
import { applyMigrations } from "./migrations";
import { connectPostgres } from "./postgresConnection";
import { createPostgresStore } from "./postgresStore";
import { describeLayerStoreContract } from "./storeContract";

const url = process.env.TEST_DATABASE_URL;

if (!url) {
  describe.skip("LayerStore contract: postgres (set TEST_DATABASE_URL to run)", () => {
    it("needs a PostGIS database", () => {});
  });
} else {
  const sql = connectPostgres(url);
  beforeAll(async () => {
    await applyMigrations(sql, path.resolve(__dirname, "../../../db/migrations"));
  });
  afterAll(async () => {
    await sql.end({ timeout: 5 });
  });

  describeLayerStoreContract("postgres", async () => {
    await sql`truncate layers.region_documents, layers.regions, layers.documents, layers.authorities restart identity cascade`;
    return createPostgresStore(sql);
  });
}
