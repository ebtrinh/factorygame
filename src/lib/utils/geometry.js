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
 * Get a point along a cubic bezier curve at progress t (0 to 1)
 */
export function getPointOnCurve(from, to, t) {
  const x1 = from.x;
  const y1 = from.y;
  const x2 = to.x;
  const y2 = to.y;

  // Control points (same as calculateCurvePath)
  const dx = Math.abs(x2 - x1) * 0.5;
  const cx1 = x1 + dx;
  const cy1 = y1;
  const cx2 = x2 - dx;
  const cy2 = y2;

  // Cubic bezier formula
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;

  return {
    x: mt3 * x1 + 3 * mt2 * t * cx1 + 3 * mt * t2 * cx2 + t3 * x2,
    y: mt3 * y1 + 3 * mt2 * t * cy1 + 3 * mt * t2 * cy2 + t3 * y2
  };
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
