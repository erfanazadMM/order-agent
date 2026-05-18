// ── validator.js ──────────────────────────────────────────────────────────────

const VALID_UNITS = ['kg', 'bags', 'pcs', 'm2', 'rolls', 'sections', 'cartridges', 'units']
const MIN_QUANTITIES = { kg: 10, bags: 1, pcs: 1, m2: 1 }

function validateOrder(extracted) {
  const errors = []

  if (!extracted.customerName?.trim()) {
    errors.push('Missing customer name')
  }

  if (!extracted.deliveryAddress?.trim()) {
    errors.push('Missing delivery address')
  }

  if (!extracted.items || extracted.items.length === 0) {
    errors.push('No items found in order')
  }

  for (const item of extracted.items || []) {
    if (!item.name) errors.push(`Item missing name`)
    if (!item.quantity || item.quantity <= 0) errors.push(`Invalid quantity for: ${item.name}`)
    if (!VALID_UNITS.includes(item.unit)) errors.push(`Invalid unit "${item.unit}" for: ${item.name}`)

    const minQty = MIN_QUANTITIES[item.unit]
    if (minQty && item.quantity < minQty) {
      errors.push(`Quantity too low for ${item.name}: minimum ${minQty} ${item.unit}`)
    }
  }

  return { valid: errors.length === 0, errors }
}

module.exports = { validateOrder }
