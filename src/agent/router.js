// ── router.js ─────────────────────────────────────────────────────────────────
// Maps order items to production zones based on SKU prefix or material name keywords.
// Mirrors the zone logic used in the Shablon-Saaz production system.

const ZONES = {
  A: 'Main Warehouse — Rebar & Cement',
  B: 'Production Floor 2 — Steel & Structural',
  C: 'Glass Division — Floor 1',
  D: 'Electrical & Conduit Bay',
  E: 'Finishing & Insulation Store',
}

const SKU_ZONE_MAP = {
  RBR: 'A', CMT: 'A', WRE: 'A',        // Rebar, Cement, Wire
  STL: 'B', ANK: 'B', HEA: 'B',        // Steel, Anchors, HEA beams
  GLS: 'C', SLN: 'C',                   // Glass, Sealant
  PVC: 'D', JBX: 'D', CBT: 'D',        // Conduit, Junction boxes, Cable trays
  INS: 'E', VBR: 'E', ROF: 'E',        // Insulation, Vapour barrier, Roofing
}

const KEYWORD_ZONE_MAP = {
  A: ['rebar', 'cement', 'wire', 'binding', 'concrete', 'aggregate'],
  B: ['steel', 'beam', 'anchor', 'bolt', 'structural', 'hea', 'column'],
  C: ['glass', 'sealant', 'glazing', 'silicone', 'panel'],
  D: ['conduit', 'junction', 'cable', 'electrical', 'pvc', 'tray'],
  E: ['insulation', 'foam', 'vapour', 'barrier', 'roofing', 'finishing'],
}

function detectZone(items) {
  const zoneCounts = { A: 0, B: 0, C: 0, D: 0, E: 0 }

  for (const item of items) {
    // Try SKU prefix first
    if (item.sku) {
      const prefix = item.sku.substring(0, 3).toUpperCase()
      if (SKU_ZONE_MAP[prefix]) {
        zoneCounts[SKU_ZONE_MAP[prefix]]++
        continue
      }
    }

    // Fall back to keyword matching on item name
    const nameLower = item.name.toLowerCase()
    for (const [zone, keywords] of Object.entries(KEYWORD_ZONE_MAP)) {
      if (keywords.some(kw => nameLower.includes(kw))) {
        zoneCounts[zone]++
        break
      }
    }
  }

  // Return zone with highest count, default to E
  const topZone = Object.entries(zoneCounts)
    .sort(([, a], [, b]) => b - a)
    .find(([, count]) => count > 0)

  return topZone ? topZone[0] : 'E'
}

module.exports = { detectZone, ZONES }
