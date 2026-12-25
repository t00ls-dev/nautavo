let supported: boolean | undefined;
/** Whether the browser can draw a WebGL map at all, asked once. */
export function webglSupported(): boolean {
  return (supported ??= drawsWebGL());
}
function drawsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
