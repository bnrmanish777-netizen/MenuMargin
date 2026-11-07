/**
 * Unit conversion utility for MenuMargin recipe cost calculations.
 * Supports mass, volume, count, and culinary liquid mass-volume equivalence.
 */

// Normalized base factors to SI units (Mass in kg, Volume in litre, Count in piece)
const UNIT_GROUPS = {
  mass: {
    kg: 1,
    g: 0.001,
  },
  volume: {
    litre: 1,
    ml: 0.001,
    cup: 0.24, // 1 metric cup = 240 ml
    tbsp: 0.015, // 1 tablespoon = 15 ml
    tsp: 0.005, // 1 teaspoon = 5 ml
  },
  count: {
    piece: 1,
    dozen: 12,
  },
};

/**
 * Finds which unit group a unit belongs to.
 */
function findUnitGroup(unit) {
  const normalized = unit?.toLowerCase()?.trim();
  for (const [groupName, units] of Object.entries(UNIT_GROUPS)) {
    if (units[normalized] !== undefined) {
      return { groupName, factorToBase: units[normalized] };
    }
  }
  return null;
}

/**
 * Converts a numeric quantity from `fromUnit` to `toUnit`.
 *
 * @param {number} quantity - Quantity in recipe formulation
 * @param {string} fromUnit - Unit specified in recipe (e.g. 'g', 'ml', 'tbsp')
 * @param {string} toUnit - Base unit specified on ingredient (e.g. 'kg', 'litre')
 * @returns {{ convertedQuantity: number, factor: number }}
 */
export function convertQuantity(quantity, fromUnit, toUnit) {
  const qty = Number(quantity);
  if (isNaN(qty) || qty < 0) {
    throw new Error(`Invalid quantity value: ${quantity}`);
  }

  // If no recipe unit is specified or units are identical, no conversion is needed
  if (!fromUnit || fromUnit.toLowerCase().trim() === toUnit.toLowerCase().trim()) {
    return { convertedQuantity: qty, factor: 1 };
  }

  const normalizedFrom = fromUnit.toLowerCase().trim();
  const normalizedTo = toUnit.toLowerCase().trim();

  const fromGroup = findUnitGroup(normalizedFrom);
  const toGroup = findUnitGroup(normalizedTo);

  if (!fromGroup || !toGroup) {
    throw new Error(
      `Unsupported unit for conversion: from "${fromUnit}" to "${toUnit}"`
    );
  }

  // Count cannot be converted to mass/volume
  if (fromGroup.groupName === 'count' || toGroup.groupName === 'count') {
    if (fromGroup.groupName !== toGroup.groupName) {
      throw new Error(
        `Incompatible unit conversion from "${fromUnit}" (${fromGroup.groupName}) to "${toUnit}" (${toGroup.groupName}). Count units cannot be converted to mass or volume.`
      );
    }
  }

  // If converting between mass and volume (e.g. ml to kg for oils, milk, sauces):
  // Culinary industry standard: 1 litre = 1 kg (1 ml = 0.001 kg = 1 g)
  if (fromGroup.groupName !== toGroup.groupName) {
    // Both are either mass or volume
    const factor = fromGroup.factorToBase / toGroup.factorToBase;
    const convertedQuantity = Number((qty * factor).toFixed(6));
    return { convertedQuantity, factor };
  }

  // Same group conversion: Convert `from` -> base -> `to`
  const factor = fromGroup.factorToBase / toGroup.factorToBase;
  const convertedQuantity = Number((qty * factor).toFixed(6));

  return { convertedQuantity, factor };
}
