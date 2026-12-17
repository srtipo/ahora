/**
 * The stub of `expo-sqlite` for the tests.
 *
 * The tests never open the database of the app: they hand their own executor
 * to the core (`useExecutorProvider`), so nothing of this module is used at
 * runtime. It exists so that importing `core/db` does not fail in node.
 */
export type SQLiteDatabase = unknown;

export async function openDatabaseAsync(): Promise<never> {
  throw new Error("expo-sqlite is not available in the tests");
}
