export type ScenePresentation = {
  scale: number;
  targetY: number;
};

/** Keep the full diorama readable on portrait screens without changing slot coordinates. */
export function scenePresentationForAspect(aspect: number): ScenePresentation {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const portrait = Math.max(0, Math.min(1, (0.9 - safeAspect) / 0.5));
  return {
    scale: 1 - portrait * 0.16,
    targetY: 1.05 - portrait * 0.08,
  };
}
