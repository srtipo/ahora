import type { SQLiteDatabase } from "expo-sqlite";
import { getDb } from "./database";

/**
 * What can run a query: the database, or a transaction on it.
 *
 * The two have the same methods, so every function of the core takes one of
 * these and does not have to know which one it got.
 *
 * The exclusive transaction is optional because a test double does not have
 * one: without it the function runs against the executor it was given.
 */
export type Executor = Pick<
  SQLiteDatabase,
  "execAsync" | "getAllAsync" | "getFirstAsync" | "runAsync"
> &
  Partial<Pick<SQLiteDatabase, "withExclusiveTransactionAsync">>;

/** Where the executor comes from: the database of the app. */
type Provider = () => Promise<Executor>;

let provider: Provider = () => getDb();

/**
 * Replaces where the executor comes from.
 *
 * It is the seam the tests use: they hand a database of their own and the
 * core writes in it. Passing `null` puts the database of the app back.
 */
export function useExecutorProvider(next: Provider | null): void {
  provider = next ?? (() => getDb());
}

/**
 * Runs something against the database.
 *
 * The function gets the open database and returns what it computes.
 */
export async function withDb<T>(fn: (db: Executor) => Promise<T>): Promise<T> {
  return fn(await provider());
}

/**
 * Runs something against the database, inside a transaction.
 *
 * The transaction is exclusive: it does not run at the same time as
 * another one, so two writes that happen one after the other are two
 * writes and not a write and an error. The function gets the transaction
 * and returns what it computes.
 */
export async function withTransaction<T>(
  fn: (db: Executor) => Promise<T>,
): Promise<T> {
  const db = await provider();

  if (!db.withExclusiveTransactionAsync) return fn(db);

  let result!: T;

  await db.withExclusiveTransactionAsync(async (txn) => {
    result = await fn(txn);
  });

  return result;
}
