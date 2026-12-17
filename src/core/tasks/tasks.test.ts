import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addTask,
  completeTask,
  getTask,
  getTasks,
  getTasksDoneToday,
  markTask,
  moveTaskToInbox,
  moveTaskToNow,
} from "@/core";
import { resetDb, useTestDb } from "../../../test/db";

describe("tasks", () => {
  beforeEach(() => {
    useTestDb();
  });

  afterEach(() => {
    resetDb();
  });

  describe("addTask", () => {
    it("writes a task of now in now, marked", async () => {
      await addTask({ name: "Una", marked: true, status: "now" });

      const [task] = await getTasks("now");

      expect(task.name).toBe("Una");
      expect(task.status).toBe("now");
      expect(task.marked).toBe(true);
      expect(task.completedAt).toBeUndefined();
    });

    it("writes a task of the inbox in the inbox, unmarked", async () => {
      await addTask({ name: "Una", marked: false, status: "inbox" });

      const [task] = await getTasks("inbox");

      expect(task.status).toBe("inbox");
      expect(task.marked).toBe(false);
    });

    it("has no limit: a fifth task of now does not push any out", async () => {
      for (const name of ["1", "2", "3", "4", "5"]) {
        await addTask({ name, marked: false, status: "now" });
      }

      expect(await getTasks("now")).toHaveLength(5);
      expect(await getTasks("inbox")).toHaveLength(0);
    });

    it("does not accept an empty name", async () => {
      await expect(
        addTask({ name: "   ", marked: false, status: "now" }),
      ).rejects.toThrow();
    });
  });

  describe("getTasks", () => {
    it("orders the marked one first and the rest by age", async () => {
      vi.useFakeTimers();

      try {
        vi.setSystemTime(new Date("2026-01-01T10:00:00Z"));
        await addTask({ name: "vieja", marked: false, status: "now" });

        vi.setSystemTime(new Date("2026-01-01T10:00:01Z"));
        await addTask({ name: "nueva", marked: false, status: "now" });

        vi.setSystemTime(new Date("2026-01-01T10:00:02Z"));
        await addTask({ name: "marcada", marked: true, status: "now" });

        const names = (await getTasks("now")).map((task) => task.name);

        expect(names).toEqual(["marcada", "vieja", "nueva"]);
      } finally {
        vi.useRealTimers();
      }
    });

    it("only returns the tasks of the status it is asked for", async () => {
      await addTask({ name: "en ahora", marked: false, status: "now" });
      await addTask({ name: "en el buzón", marked: false, status: "inbox" });

      expect(await getTasks("now")).toHaveLength(1);
      expect(await getTasks("inbox")).toHaveLength(1);
      expect(await getTasks("done")).toHaveLength(0);
    });
  });

  describe("markTask", () => {
    it("marks and unmarks only the task it is given", async () => {
      await addTask({ name: "una", marked: false, status: "now" });
      await addTask({ name: "otra", marked: false, status: "now" });

      const [una] = await getTasks("now");

      await markTask(una.id);
      await markTask(una.id);

      const tasks = await getTasks("now");

      expect(tasks.find((task) => task.id === una.id)?.marked).toBe(false);
      expect(tasks.every((task) => !task.marked)).toBe(true);
    });

    it("marks a task of the inbox too", async () => {
      await addTask({ name: "una", marked: false, status: "inbox" });

      const [task] = await getTasks("inbox");

      await markTask(task.id);

      expect((await getTasks("inbox"))[0].marked).toBe(true);
    });

    it("does nothing when the id is not one of ours", async () => {
      await markTask("no-existe");

      expect(await getTasks("now")).toHaveLength(0);
    });
  });

  describe("moveTaskToInbox", () => {
    it("sends a task of now to the inbox and nothing comes up", async () => {
      await addTask({ name: "una", marked: true, status: "now" });
      await addTask({ name: "otra", marked: false, status: "now" });
      await addTask({ name: "esperando", marked: false, status: "inbox" });

      const [una] = await getTasks("now");

      await moveTaskToInbox(una.id);

      expect(await getTasks("now")).toHaveLength(1);
      expect((await getTasks("inbox")).map((task) => task.name)).toEqual([
        "una",
        "esperando",
      ]);
    });

    it("keeps the id, the mark and the age of the task that leaves", async () => {
      await addTask({ name: "una", marked: true, status: "now" });

      const [before] = await getTasks("now");

      await moveTaskToInbox(before.id);

      const [after] = await getTasks("inbox");

      expect(after.id).toBe(before.id);
      expect(after.marked).toBe(true);
      expect(after.createdAt).toBe(before.createdAt);
    });

    it("does not move a task that is already done", async () => {
      await addTask({ name: "una", marked: false, status: "now" });

      const [task] = await getTasks("now");

      await completeTask(task.id);
      await moveTaskToInbox(task.id);

      expect(await getTasks("inbox")).toHaveLength(0);
      expect(await getTasks("done")).toHaveLength(1);
    });

    it("does nothing when the id is not one of ours", async () => {
      await moveTaskToInbox("no-existe");

      expect(await getTasks("inbox")).toHaveLength(0);
    });
  });

  describe("moveTaskToNow", () => {
    it("sends a task of the inbox to now, keeping its mark and its age", async () => {
      await addTask({ name: "una", marked: true, status: "inbox" });

      const [before] = await getTasks("inbox");

      await moveTaskToNow(before.id);

      const now = await getTasks("now");

      expect(now).toHaveLength(1);
      expect(now[0].id).toBe(before.id);
      expect(now[0].marked).toBe(true);
      expect(now[0].createdAt).toBe(before.createdAt);
      expect(await getTasks("inbox")).toHaveLength(0);
    });

    it("does not move a task that is already done", async () => {
      await addTask({ name: "una", marked: false, status: "now" });

      const [task] = await getTasks("now");

      await completeTask(task.id);
      await moveTaskToNow(task.id);

      expect(await getTasks("now")).toHaveLength(0);
      expect(await getTasks("done")).toHaveLength(1);
    });

    it("does nothing when the id is not one of ours", async () => {
      await moveTaskToNow("no-existe");

      expect(await getTasks("now")).toHaveLength(0);
    });
  });

  describe("completeTask", () => {
    it("marks the task as done with its moment, and nothing comes up", async () => {
      await addTask({ name: "una", marked: false, status: "now" });
      await addTask({ name: "otra", marked: false, status: "now" });
      await addTask({ name: "esperando", marked: false, status: "inbox" });

      const [una] = await getTasks("now");

      await completeTask(una.id);

      const done = await getTask(una.id);

      expect(done?.status).toBe("done");
      expect(typeof done?.completedAt).toBe("number");
      expect(await getTasks("now")).toHaveLength(1);
      expect(await getTasks("inbox")).toHaveLength(1);
    });
  });

  describe("getTasksDoneToday", () => {
    it("returns the completed of today, the most recent first, up to three", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-01T10:00:00Z"));

      try {
        for (const name of ["1", "2", "3", "4"]) {
          vi.setSystemTime(new Date(`2026-01-01T10:00:0${name}Z`));

          await addTask({ name, marked: false, status: "now" });

          const [task] = (await getTasks("now")).filter((t) => t.name === name);

          await completeTask(task.id);
        }

        const done = await getTasksDoneToday();

        expect(done).toHaveLength(3);
        expect(done.map((task) => task.name)).toEqual(["4", "3", "2"]);
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
