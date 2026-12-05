// Writes a room's floor plan (dist/<room>-plan.js) as JSON for its Blender
// build: node tools/blender/plan-json.mjs [bedroom|bathroom] > models/<room>/plan.json
const room = process.argv[2] || 'bedroom';
const plan = await import(`../../dist/${room}-plan.js`);
process.stdout.write(JSON.stringify(room === 'bathroom' ? {...plan.A, bedroomEast: (await import('../../dist/bedroom-plan.js')).B.east} : plan.B, null, 1) + '\n');
