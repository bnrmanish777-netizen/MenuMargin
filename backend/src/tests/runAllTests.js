import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const testSuites = [
  { name: 'Step 8: Production Security & Audit Tests', file: 'securityTest.js' },
  { name: 'Step 7: Advanced Analytics & BI Tests', file: 'analyticsTest.js' },
  { name: 'Step 6: Price Impact Analysis Tests', file: 'priceImpactTest.js' },
  { name: 'Step 5: Advanced Cost Engine Tests', file: 'calculationEngineTest.js' },
  { name: 'Steps 3 & 4: REST API & Integration Tests', file: 'apiTest.js' },
];

console.log('\n=============================================================');
console.log('🚀 MENUMARGIN: FULL REGRESSION TEST RUNNER (ALL STEPS 3–8)');
console.log('=============================================================\n');

let totalPassedSuites = 0;
let totalFailedSuites = 0;

for (const suite of testSuites) {
  const filePath = path.join(__dirname, suite.file);
  console.log(`\n▶️ Running Suite: ${suite.name} (${suite.file})...`);

  const result = spawnSync('node', [filePath], {
    stdio: 'inherit',
    env: process.env,
  });

  if (result.status === 0) {
    totalPassedSuites++;
    console.log(`\n✨ Suite "${suite.name}" COMPLETED SUCCESSFULLY.`);
  } else {
    totalFailedSuites++;
    console.error(`\n💥 Suite "${suite.name}" FAILED with exit code ${result.status}.`);
  }
}

console.log('\n=============================================================');
console.log(`🏁 FINAL SUMMARY: ${totalPassedSuites} / ${testSuites.length} Test Suites Passed`);
console.log('=============================================================\n');

if (totalFailedSuites === 0) {
  console.log('🎉 ALL PROJECT TEST SUITES PASSED! 100% SUCCESS RATE.\n');
  process.exit(0);
} else {
  console.error(`❌ ${totalFailedSuites} test suite(s) failed.\n`);
  process.exit(1);
}

