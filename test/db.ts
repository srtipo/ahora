import { DatabaseSync } from "node:sqlite";
import { useExecutorProvider, type Executor } from "@/core/db";
import { SCHEMA } from "@/core/db/schema";

/**
 * A database for one test: the real schema, in memory.
 *
 * It speaks the same four methods the core uses, so the repositories and the
 * handlers run against it exactly as they run against the phone.
 */
export function createTestDb(): Executor {
  const database = new DatabaseSync(":memory:");

  database.exec(SCHEMA);

  const db = {
    async execAsync(sql: string) {
      database.exec(sql);
    },
    async getAllAsync(sql: string, params: unknown[] = []) {
      return database.prepare(sql).all(...(params as never[]));
    },
    async getFirstAsync(sql: string, params: unknown[] = []) {
      return database.prepare(sql).get(...(params as never[])) ?? null;
    },
    async runAsync(sql: string, params: unknown[] = []) {
      database.prepare(sql).run(...(params as never[]));
    },
  };

  return db as unknown as Executor;
}

/** Makes the core write in the given database until it is put back. */
export function useTestDb(): Executor {
  const db = createTestDb();

  useExecutorProvider(async () => db);

  return db;
}

/** Puts the database of the app back. */
export function resetDb(): void {
  useExecutorProvider(null);
}
