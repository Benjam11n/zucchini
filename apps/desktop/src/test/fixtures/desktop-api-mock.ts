import type { DesktopApi } from "@/shared/contracts/api/desktop-api";
import type { AppCommand } from "@/shared/contracts/ipc/app-command-registry";
import type { AppQuery } from "@/shared/contracts/ipc/app-query-registry";

type Handlers<T extends { type: string }> = {
  [K in T["type"]]?: (request: Extract<T, { type: K }>) => unknown;
};

interface MockDesktopApiOptions extends Partial<
  Omit<DesktopApi, "command" | "query">
> {
  commands?: Handlers<AppCommand>;
  queries?: Handlers<AppQuery>;
}

function createHandler<T extends { type: string }>(handlers: Handlers<T>) {
  return vi.fn(async (request: T) => {
    const handler = handlers[request.type as T["type"]] as
      | ((request: T) => unknown)
      | undefined;
    if (!handler) {
      throw new Error(`No mock for ${request.type}`);
    }
    return await handler(request);
  });
}

/** Installs `window.desktop`. Requests without a handler fail. */
export function installMockDesktopApi({
  commands = {},
  queries = {},
  ...overrides
}: MockDesktopApiOptions = {}) {
  const command = createHandler<AppCommand>(commands);
  const query = createHandler<AppQuery>(queries);
  const desktop = {
    claimFocusTimerCycleCompletion: vi.fn().mockResolvedValue(true),
    claimFocusTimerLeadership: vi.fn().mockResolvedValue(true),
    onFocusSessionRecorded: vi.fn(() => vi.fn()),
    onFocusTimerActionRequested: vi.fn(() => vi.fn()),
    onFocusTimerStateChanged: vi.fn(() => vi.fn()),
    onWindDownNavigationRequested: vi.fn(() => vi.fn()),
    releaseFocusTimerLeadership: vi.fn().mockResolvedValue(null),
    resizeFocusWidget: vi.fn().mockResolvedValue(null),
    showFocusWidget: vi.fn().mockResolvedValue(null),
    showNotification: vi.fn().mockResolvedValue(null),
    ...overrides,
  };

  Object.defineProperty(window, "desktop", {
    configurable: true,
    value: { ...desktop, command, query },
  });

  return { ...desktop, command, query };
}
