// Writes the bedroom's floor plan (dist/bedroom-plan.js) as JSON for the
// Blender build: node tools/blender/plan-json.mjs > models/bedroom/plan.json
import {B} from '../../dist/bedroom-plan.js';
process.stdout.write(JSON.stringify(B, null, 1) + '\n');
