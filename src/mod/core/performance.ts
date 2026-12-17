import {
  ensurePerformanceLoaded,
  getLastMeasuredFps,
  getPerformanceMode,
  getPerformanceState,
  initPerformanceMode,
  setPerformanceMode,
  subscribePerformanceState,
  type PerformanceModeSetting,
  type PerformanceState,
} from "~/mod/features/performance/mode";

export type PerformanceProfile = "ultra" | "balanced" | "eco";

export interface PerformanceSnapshot extends PerformanceState {
  profile: PerformanceProfile;
  fps: number | null;
}

export const PERFORMANCE_PROFILE_LABELS: Record<PerformanceProfile, string> = {
  ultra: "Максимум",
  balanced: "Баланс",
  eco: "Экономия",
};

export function profileFromMode(mode: PerformanceModeSetting): PerformanceProfile {
  if (mode === "on") return "eco";
  if (mode === "auto") return "balanced";
  return "ultra";
}

export function modeFromProfile(profile: PerformanceProfile): PerformanceModeSetting {
  if (profile === "eco") return "on";
  if (profile === "balanced") return "auto";
  return "off";
}

export function initCorePerformance(): void {
  initPerformanceMode();
  void ensurePerformanceLoaded();
}

export function setPerformanceProfile(profile: PerformanceProfile): void {
  setPerformanceMode(modeFromProfile(profile));
}

export function getPerformanceSnapshot(): PerformanceSnapshot {
  const state = getPerformanceState();
  return {
    ...state,
    mode: getPerformanceMode(),
    profile: profileFromMode(getPerformanceMode()),
    fps: getLastMeasuredFps(),
  };
}

export function subscribePerformance(listener: (snapshot: PerformanceSnapshot) => void): () => void {
  return subscribePerformanceState(() => listener(getPerformanceSnapshot()));
}
