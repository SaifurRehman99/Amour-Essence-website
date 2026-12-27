export type DeviceTier = 'high' | 'low' | 'fallback';
export const getDeviceCapabilities = (): DeviceTier => {
  if (typeof window === 'undefined') return 'fallback';
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'fallback';
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return 'fallback';
    const hardwareConcurrency = navigator.hardwareConcurrency || 4;
    const deviceMemory = (navigator as any).deviceMemory || 4; 
    if (hardwareConcurrency <= 4 || deviceMemory < 4 || window.innerWidth < 768) return 'low';
    return 'high';
  } catch (error) { return 'fallback'; }
};
