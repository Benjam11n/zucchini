import { DatabaseSync } from "node:sqlite";

import { sql } from "drizzle-orm";

import { createDrizzle } from "./node-sqlite";

describe(createDrizzle, () => {
  function setup() {
    const database = new DatabaseSync(":memory:");
    database.exec("create table items (id integer)");
    const db = createDrizzle(database);
    return {
      add: (id: number) => db.run(sql`insert into items values (${id})`),
      db,
      getIds: () => db.values(sql`select id from items`).flat(),
    };
  }

  it("commits a finished transaction", () => {
    const { add, db, getIds } = setup();

    expect(
      db.transaction(() => {
        add(1);
        return "done";
      })
    ).toBe("done");
    expect(getIds()).toEqual([1]);
  });

  it("rolls back a failed transaction", () => {
    const { add, db, getIds } = setup();

    expect(() =>
      db.transaction(() => {
        add(1);
        throw new Error("failed");
      })
    ).toThrow("failed");
    expect(getIds()).toEqual([]);
  });

  it("rolls back only the nested transaction that failed", () => {
    const { add, db, getIds } = setup();

    db.transaction(() => {
      add(1);
      expect(() =>
        db.transaction(() => {
          add(2);
          throw new Error("failed");
        })
      ).toThrow("failed");
      add(3);
    });

    expect(getIds()).toEqual([1, 3]);
  });
});
