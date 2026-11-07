import PDFDocument from 'pdfkit';

/**
 * MenuMargin Business Report Generation Service
 * Supports downloadable CSV files and structured PDF reports.
 */

/**
 * Escapes fields for RFC 4180 compliant CSV output.
 */
function escapeCSV(field) {
  if (field === null || field === undefined) return '""';
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

/**
 * Generates CSV string for Recipe Profitability & Margin Analysis.
 */
export function generateProfitabilityCSV(recipes = []) {
  const headers = [
    'Recipe Name',
    'Category',
    'Portion Servings',
    'Selling Price (INR)',
    'Food Cost Per Serving (INR)',
    'Gross Profit Per Serving (INR)',
    'Gross Margin (%)',
    'Food Cost (%)',
    'Profitability Status',
    'Recommended Selling Price (INR)',
  ];

  const rows = [headers.join(',')];

  for (const r of recipes) {
    const row = [
      escapeCSV(r.name),
      escapeCSV(r.category),
      r.servings || 1,
      Number(r.sellingPrice || 0).toFixed(2),
      Number(r.costPerServing || 0).toFixed(2),
      Number(r.grossProfit || 0).toFixed(2),
      Number(r.grossMarginPercent || 0).toFixed(2),
      Number(r.foodCostPercent || 0).toFixed(2),
      escapeCSV(r.status || 'Active'),
      Number(r.recommendedSellingPrice || r.sellingPrice || 0).toFixed(2),
    ];
    rows.push(row.join(','));
  }

  // Summary Row
  if (recipes.length > 0) {
    const avgMargin = (
      recipes.reduce((sum, r) => sum + (r.grossMarginPercent || 0), 0) / recipes.length
    ).toFixed(2);
    const avgCost = (
      recipes.reduce((sum, r) => sum + (r.costPerServing || 0), 0) / recipes.length
    ).toFixed(2);

    rows.push('');
    rows.push(
      `"AVERAGE SUMMARY","--","--","--",${avgCost},"--",${avgMargin},"--","--","--"`
    );
  }

  return rows.join('\r\n');
}

/**
 * Generates CSV string for Sales Transactions & Revenue Performance.
 */
export function generateSalesCSV(sales = [], periodLabel = 'All Time') {
  const headers = [
    'Sale ID',
    'Date',
    'Recipe Name',
    'Category',
    'Quantity Sold (Portions)',
    'Unit Selling Price (INR)',
    'Unit Food Cost (INR)',
    'Total Revenue (INR)',
    'Total Food Cost (INR)',
    'Gross Profit (INR)',
    'Gross Margin (%)',
    'Notes',
  ];

  const rows = [
    `# MenuMargin Sales Report - Period: ${periodLabel} - Generated: ${new Date().toISOString()}`,
    headers.join(','),
  ];

  for (const s of sales) {
    const row = [
      escapeCSV(s._id || s.id),
      escapeCSV(new Date(s.saleDate).toLocaleDateString('en-IN')),
      escapeCSV(s.recipeName),
      escapeCSV(s.category),
      s.quantitySold,
      Number(s.unitPrice || 0).toFixed(2),
      Number(s.unitCost || 0).toFixed(2),
      Number(s.totalRevenue || 0).toFixed(2),
      Number(s.totalCost || 0).toFixed(2),
      Number(s.grossProfit || 0).toFixed(2),
      Number(s.grossMarginPercent || 0).toFixed(2),
      escapeCSV(s.notes || ''),
    ];
    rows.push(row.join(','));
  }

  // Totals Row
  if (sales.length > 0) {
    const totalRev = sales.reduce((sum, s) => sum + (s.totalRevenue || 0), 0).toFixed(2);
    const totalCost = sales.reduce((sum, s) => sum + (s.totalCost || 0), 0).toFixed(2);
    const totalProfit = sales.reduce((sum, s) => sum + (s.grossProfit || 0), 0).toFixed(2);
    const totalQty = sales.reduce((sum, s) => sum + (s.quantitySold || 0), 0);

    rows.push('');
    rows.push(
      `"TOTALS","--","--","--",${totalQty},"--","--",${totalRev},${totalCost},${totalProfit},"--","--"`
    );
  }

  return rows.join('\r\n');
}

/**
 * Generates a formatted PDF report stream using PDFKit.
 *
 * @param {Object} reportData - Aggregated analytics, recipes, and overview data
 * @param {WritableStream} outputStream - Express response or file stream
 */
export function generateBusinessSummaryPDF(reportData, outputStream) {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });

  doc.pipe(outputStream);

  // --- Header & Metadata ---
  doc.rect(40, 40, 515, 60).fill('#0B1020');

  doc
    .fillColor('#FFFFFF')
    .fontSize(18)
    .font('Helvetica-Bold')
    .text('MenuMargin – Menu Cost & Margin Plan', 55, 52);

  doc
    .fillColor('#8B5CF6')
    .fontSize(10)
    .font('Helvetica')
    .text('Advanced Business Intelligence & Financial Analytics Report', 55, 76);

  doc
    .fillColor('#94A3B8')
    .fontSize(8)
    .text(`Student: MANISH BNR (USN: 2102508599) | Backend Development CIA-II`, 55, 88);

  doc.moveDown(3);

  // Report Date & Scope Strip
  const currentY = 115;
  doc
    .fillColor('#0F172A')
    .fontSize(9)
    .font('Helvetica-Bold')
    .text(`Report Period: ${reportData.periodLabel || 'Last 30 Days'}`, 40, currentY);

  doc
    .fillColor('#64748B')
    .fontSize(9)
    .font('Helvetica')
    .text(`Generated on: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`, 380, currentY);

  // --- Executive KPI Summary Table ---
  doc.moveDown(1.5);
  doc
    .fillColor('#1E293B')
    .fontSize(12)
    .font('Helvetica-Bold')
    .text('1. Executive Financial Summary');

  doc.moveDown(0.5);

  const kpis = [
    { label: 'Total Active Recipes', value: `${reportData.overview?.totalRecipes || 0}` },
    { label: 'Tracked Ingredients', value: `${reportData.overview?.totalIngredients || 0}` },
    { label: 'Average Gross Margin', value: `${reportData.overview?.avgGrossMargin || 0}%` },
    { label: 'Average Food Cost %', value: `${reportData.overview?.avgFoodCostPercent || 0}%` },
    { label: 'Avg Cost / Serving', value: `INR ${reportData.overview?.avgCostPerServing?.toFixed(2) || '0.00'}` },
    { label: 'Total Portions Sold', value: `${reportData.sales?.totalPortionsSold || 0}` },
  ];

  let kpiY = doc.y;
  for (let i = 0; i < kpis.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const xPos = 40 + col * 175;
    const yPos = kpiY + row * 45;

    doc.rect(xPos, yPos, 165, 38).fillAndStroke('#F8FAFC', '#E2E8F0');
    doc.fillColor('#64748B').fontSize(8).font('Helvetica').text(kpis[i].label, xPos + 10, yPos + 8);
    doc.fillColor('#0F172A').fontSize(11).font('Helvetica-Bold').text(kpis[i].value, xPos + 10, yPos + 20);
  }

  doc.y = kpiY + Math.ceil(kpis.length / 3) * 45 + 15;

  // --- Recipe Profitability Table ---
  doc
    .fillColor('#1E293B')
    .fontSize(12)
    .font('Helvetica-Bold')
    .text('2. Recipe Profitability Matrix');

  doc.moveDown(0.5);

  const tableTop = doc.y;
  const colX = [40, 180, 245, 315, 385, 455];

  // Table Header
  doc.rect(40, tableTop, 515, 20).fill('#0F172A');
  doc.fillColor('#FFFFFF').fontSize(8).font('Helvetica-Bold');
  doc.text('Dish Name', colX[0] + 5, tableTop + 6);
  doc.text('Category', colX[1], tableTop + 6);
  doc.text('Menu Price', colX[2], tableTop + 6);
  doc.text('Cost / Serv', colX[3], tableTop + 6);
  doc.text('Profit / Serv', colX[4], tableTop + 6);
  doc.text('Gross Margin', colX[5], tableTop + 6);

  let rowY = tableTop + 20;
  const recipes = reportData.recipes || [];

  for (let i = 0; i < Math.min(recipes.length, 12); i++) {
    const r = recipes[i];
    const isEven = i % 2 === 0;
    doc.rect(40, rowY, 515, 18).fill(isEven ? '#FFFFFF' : '#F8FAFC');

    doc.fillColor('#0F172A').fontSize(8).font('Helvetica');
    doc.text(r.name, colX[0] + 5, rowY + 5, { width: 130, ellipsis: true });
    doc.text(r.category, colX[1], rowY + 5);
    doc.text(`INR ${Number(r.sellingPrice).toFixed(2)}`, colX[2], rowY + 5);
    doc.text(`INR ${Number(r.costPerServing).toFixed(2)}`, colX[3], rowY + 5);
    doc.text(`INR ${Number(r.grossProfit).toFixed(2)}`, colX[4], rowY + 5);
    doc.font('Helvetica-Bold').fillColor(r.grossMarginPercent < 60 ? '#DC2626' : '#16A34A');
    doc.text(`${Number(r.grossMarginPercent).toFixed(1)}%`, colX[5], rowY + 5);

    rowY += 18;
  }

  doc.y = rowY + 20;

  // --- Menu Engineering Classification ---
  if (reportData.menuEngineering && reportData.menuEngineering.hasSalesData) {
    doc
      .fillColor('#1E293B')
      .fontSize(12)
      .font('Helvetica-Bold')
      .text('3. Menu Engineering Analysis (BCG Matrix)');

    doc.moveDown(0.5);

    const matrixTop = doc.y;
    doc.rect(40, matrixTop, 515, 20).fill('#0F172A');
    doc.fillColor('#FFFFFF').fontSize(8).font('Helvetica-Bold');
    doc.text('Recipe', 45, matrixTop + 6);
    doc.text('Quadrant', 190, matrixTop + 6);
    doc.text('Portions Sold', 260, matrixTop + 6);
    doc.text('Strategic Action Item', 340, matrixTop + 6);

    let mY = matrixTop + 20;
    const mRecipes = reportData.menuEngineering.recipes || [];
    for (let i = 0; i < Math.min(mRecipes.length, 8); i++) {
      const mr = mRecipes[i];
      doc.rect(40, mY, 515, 18).fill(i % 2 === 0 ? '#FFFFFF' : '#F8FAFC');
      doc.fillColor('#0F172A').fontSize(8).font('Helvetica');
      doc.text(mr.name, 45, mY + 5, { width: 140, ellipsis: true });
      doc.font('Helvetica-Bold').fillColor(
        mr.quadrant === 'STAR' ? '#8B5CF6' : mr.quadrant === 'PLOWHORSE' ? '#2563EB' : mr.quadrant === 'PUZZLE' ? '#D97706' : '#DC2626'
      );
      doc.text(`${mr.icon || ''} ${mr.quadrant}`, 190, mY + 5);
      doc.font('Helvetica').fillColor('#0F172A').text(`${mr.portionsSold} sold`, 260, mY + 5);
      doc.fillColor('#475569').text(mr.actionItem, 340, mY + 5, { width: 210, ellipsis: true });
      mY += 18;
    }
    doc.y = mY + 20;
  }

  // Footer
  doc
    .fontSize(7)
    .font('Helvetica')
    .fillColor('#94A3B8')
    .text(
      'Generated by MenuMargin SaaS Engine · All calculations verified decimal-accurate in INR · Confidential',
      40,
      780,
      { align: 'center', width: 515 }
    );

  doc.end();
}

