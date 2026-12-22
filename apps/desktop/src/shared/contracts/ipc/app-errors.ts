type AppIpcErrorCode =
  | "DATABASE_ERROR"
  | "INTERNAL_ERROR"
  | "UPDATE_ERROR"
  | "VALIDATION_ERROR";

export interface SerializedAppIpcError {
  code: AppIpcErrorCode;
  details?: string[];
  message: string;
}

export type AppIpcResponse<T> =
  | { data: T; ok: true }
  | { error: SerializedAppIpcError; ok: false };

export class AppIpcError extends Error {
  readonly code: AppIpcErrorCode;
  readonly details?: string[];

  constructor({ code, details, message }: SerializedAppIpcError) {
    super(message);
    this.code = code;
    if (details) {
      this.details = details;
    }
    this.name = "AppIpcError";
  }
}
