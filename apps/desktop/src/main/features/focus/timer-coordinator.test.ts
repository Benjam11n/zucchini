import { createFocusTimerCoordinator } from "@/main/features/focus/timer-coordinator";

describe("focus timer coordinator", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("gives leadership to one instance until its lease expires", () => {
    vi.useFakeTimers();
    const coordinator = createFocusTimerCoordinator();

    expect(coordinator.claimLeadership("instance-1", 5000)).toBe(true);
    expect(coordinator.claimLeadership("instance-2", 5000)).toBe(false);

    vi.advanceTimersByTime(4000);
    expect(coordinator.claimLeadership("instance-1", 5000)).toBe(true);

    vi.advanceTimersByTime(4000);
    expect(coordinator.claimLeadership("instance-2", 5000)).toBe(false);

    vi.advanceTimersByTime(1000);
    expect(coordinator.claimLeadership("instance-2", 5000)).toBe(true);
  });

  it("only lets the leader release leadership", () => {
    const coordinator = createFocusTimerCoordinator();
    coordinator.claimLeadership("instance-1", 5000);

    coordinator.releaseLeadership("instance-2");
    expect(coordinator.claimLeadership("instance-2", 5000)).toBe(false);

    coordinator.releaseLeadership("instance-1");
    expect(coordinator.claimLeadership("instance-2", 5000)).toBe(true);
  });

  it("accepts each completed cycle once", () => {
    const coordinator = createFocusTimerCoordinator();

    expect(coordinator.claimCycleCompletion("cycle-1")).toBe(true);
    expect(coordinator.claimCycleCompletion("cycle-1")).toBe(false);
  });

  it("forgets the oldest cycle when the cache is full", () => {
    const coordinator = createFocusTimerCoordinator();
    for (let index = 0; index < 257; index += 1) {
      coordinator.claimCycleCompletion(`cycle-${index}`);
    }

    expect(coordinator.claimCycleCompletion("cycle-256")).toBe(false);
    expect(coordinator.claimCycleCompletion("cycle-0")).toBe(true);
  });
});
