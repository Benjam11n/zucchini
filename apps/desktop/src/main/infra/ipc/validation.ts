import { z } from "zod";
import type { ZodType } from "zod";

import { appCommandSchemas } from "@/shared/contracts/ipc/app-command-registry";
import type { AppCommand } from "@/shared/contracts/ipc/app-command-registry";
import { appQuerySchemas } from "@/shared/contracts/ipc/app-query-registry";
import type { AppQuery } from "@/shared/contracts/ipc/app-query-registry";

export class IpcValidationError extends Error {
  readonly details: string[];

  constructor(message: string, details: string[]) {
    super(message);
    this.details = details;
    this.name = "IpcValidationError";
  }
}

export function validate<T>(
  label: string,
  schema: ZodType<T>,
  value: unknown,
  pathPrefix: PropertyKey[] = []
): T {
  const result = schema.safeParse(value);
  if (result.success) {
    return result.data;
  }

  throw new IpcValidationError(
    `Invalid payload for ${label}.`,
    result.error.issues.map(({ message, path }) => {
      const fullPath = [...pathPrefix, ...path].join(".");
      return fullPath ? `${fullPath}: ${message}` : message;
    })
  );
}

function validateMessage(
  label: string,
  payloadSchemas: Record<string, ZodType>,
  value: unknown
) {
  const { payload, type } = validate(
    label,
    z.strictObject({
      payload: z.unknown().optional(),
      type: z.enum(Object.keys(payloadSchemas)),
    }),
    value
  );

  return {
    payload: validate(label, payloadSchemas[type] ?? z.never(), payload, [
      "payload",
    ]),
    type,
  };
}

export function validateAppCommand(value: unknown): AppCommand {
  return validateMessage("app command", appCommandSchemas, value) as AppCommand;
}

export function validateAppQuery(value: unknown): AppQuery {
  return validateMessage("app query", appQuerySchemas, value) as AppQuery;
}
