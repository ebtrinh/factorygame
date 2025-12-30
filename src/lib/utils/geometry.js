/**
 * Snap a value to the nearest grid increment
 */
export function snapToGrid(value, gridSize = 20) {
  return Math.round(value / gridSize) * gridSize;
}

/**
 * Calculate a smooth cubic bezier curve path for SVG
 */
export function calculateCurvePath(x1, y1, x2, y2) {
  const dx = Math.abs(x2 - x1) * 0.5;
  return `M ${x1} ${y1} C ${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`;
}

/**
 * Convert screen coordinates to world coordinates accounting for zoom and pan
 */
export function screenToWorld(screenX, screenY, viewport, canvasRect) {
  const mouseX = screenX - canvasRect.left;
  const mouseY = screenY - canvasRect.top;

  return {
    x: (mouseX - viewport.panX) / viewport.scale,
    y: (mouseY - viewport.panY) / viewport.scale
  };
}

/**
 * Get port position in world coordinates
 */
export function getPortWorldPosition(portElement, viewport) {
  const rect = portElement.getBoundingClientRect();
  const viewportRect = portElement.closest('#viewport')?.getBoundingClientRect();

  if (!viewportRect) return { x: 0, y: 0 };

  return {
    x: (rect.left - viewportRect.left) / viewport.scale + 7,
    y: (rect.top - viewportRect.top) / viewport.scale + 7
  };
}
