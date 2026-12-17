import { randomUUID as nodeRandomUUID } from "node:crypto";

/** The stub of `expo-crypto` for the tests: the same UUID v4, from node. */
export function randomUUID(): string {
  return nodeRandomUUID();
}
