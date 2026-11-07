import { convertQuantity } from '../utils/unitConverter.js';

console.log('Testing Unit Converter...');

// Test 1: kg to g
const t1 = convertQuantity(2.5, 'kg', 'g');
if (t1.convertedQuantity !== 2500) throw new Error('kg to g failed');
console.log('  ✓ 2.5 kg -> 2500 g');

// Test 2: g to kg
const t2 = convertQuantity(350, 'g', 'kg');
if (t2.convertedQuantity !== 0.35) throw new Error('g to kg failed');
console.log('  ✓ 350 g -> 0.35 kg');

// Test 3: ml to litre
const t3 = convertQuantity(500, 'ml', 'litre');
if (t3.convertedQuantity !== 0.5) throw new Error('ml to litre failed');
console.log('  ✓ 500 ml -> 0.5 litre');

// Test 4: litre to ml
const t4 = convertQuantity(1.5, 'litre', 'ml');
if (t4.convertedQuantity !== 1500) throw new Error('litre to ml failed');
console.log('  ✓ 1.5 litre -> 1500 ml');

// Test 5: tbsp to ml
const t5 = convertQuantity(2, 'tbsp', 'ml');
if (t5.convertedQuantity !== 30) throw new Error('tbsp to ml failed');
console.log('  ✓ 2 tbsp -> 30 ml');

// Test 6: tbsp to litre
const t6 = convertQuantity(2, 'tbsp', 'litre');
if (Math.abs(t6.convertedQuantity - 0.03) > 0.0001) throw new Error('tbsp to litre failed');
console.log('  ✓ 2 tbsp -> 0.03 litre');

// Test 7: dozen to piece
const t7 = convertQuantity(2, 'dozen', 'piece');
if (t7.convertedQuantity !== 24) throw new Error('dozen to piece failed');
console.log('  ✓ 2 dozen -> 24 piece');

// Test 8: piece to dozen
const t8 = convertQuantity(6, 'piece', 'dozen');
if (t8.convertedQuantity !== 0.5) throw new Error('piece to dozen failed');
console.log('  ✓ 6 piece -> 0.5 dozen');

// Test 9: Incompatible unit check (mass vs count)
try {
  convertQuantity(100, 'g', 'piece');
  throw new Error('Should have thrown incompatible unit error');
} catch (e) {
  if (!e.message.includes('Incompatible')) throw e;
  console.log('  ✓ Incompatible unit check passed (g vs piece correctly throws)');
}

// Test 10: Culinary mass to volume equivalence (15 ml -> 0.015 kg)
const t10 = convertQuantity(15, 'ml', 'kg');
if (Math.abs(t10.convertedQuantity - 0.015) > 0.0001) throw new Error('ml to kg failed');
console.log('  ✓ 15 ml -> 0.015 kg (culinary equivalence)');

console.log('All Unit Converter assertions passed!\n');
