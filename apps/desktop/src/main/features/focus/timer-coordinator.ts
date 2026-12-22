/**
 * Serializes focus timer work across windows: only one window owns the running
 * timer at a time, and each completed cycle is recorded once.
 */
export type FocusTimerCoordinator = ReturnType<
  typeof createFocusTimerCoordinator
>;

const MAX_COMPLETED_CYCLES = 256;

export function createFocusTimerCoordinator() {
  let leader: { expiresAt: number; instanceId: string } | null = null;
  const completedCycles = new Set<string>();

  return {
    claimCycleCompletion(cycleId: string): boolean {
      if (completedCycles.has(cycleId)) {
        return false;
      }

      completedCycles.add(cycleId);
      if (completedCycles.size > MAX_COMPLETED_CYCLES) {
        const [oldest = cycleId] = completedCycles;
        completedCycles.delete(oldest);
      }
      return true;
    },
    claimLeadership(instanceId: string, ttlMs: number): boolean {
      const now = Date.now();
      if (
        leader &&
        leader.instanceId !== instanceId &&
        leader.expiresAt > now
      ) {
        return false;
      }

      leader = { expiresAt: now + ttlMs, instanceId };
      return true;
    },
    releaseLeadership(instanceId: string): void {
      if (leader?.instanceId === instanceId) {
        leader = null;
      }
    },
  };
}
