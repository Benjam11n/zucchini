import { and, asc, desc, eq, gte, lte } from "drizzle-orm";

import { focusSessions } from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import type {
  CreateFocusSessionInput,
  FocusSession,
} from "@/shared/domain/focus-session";

import { mapFocusSession } from "./mappers";

export class SqliteFocusSessionRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  listRecentSessions(limit = 30): FocusSession[] {
    return this.client.db
      .select()
      .from(focusSessions)
      .orderBy(desc(focusSessions.completedAt), desc(focusSessions.id))
      .limit(limit)
      .all()
      .map(mapFocusSession);
  }

  listSessionsInRange(start: string, end: string): FocusSession[] {
    return this.client.db
      .select()
      .from(focusSessions)
      .where(
        and(
          gte(focusSessions.completedDate, start),
          lte(focusSessions.completedDate, end)
        )
      )
      .orderBy(asc(focusSessions.completedAt), asc(focusSessions.id))
      .all()
      .map(mapFocusSession);
  }

  /** A timer session is recorded once per entry kind, even if two windows race. */
  insertSession(input: CreateFocusSessionInput): FocusSession {
    const existingRow = this.client.db
      .select()
      .from(focusSessions)
      .where(
        and(
          eq(focusSessions.timerSessionId, input.timerSessionId),
          eq(focusSessions.entryKind, input.entryKind)
        )
      )
      .get();

    return mapFocusSession(
      existingRow ??
        this.client.db.insert(focusSessions).values(input).returning().get()
    );
  }
}
