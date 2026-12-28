import { createDesk } from './js/desk.js';
import { bench, notes, sums, clock, armonica, guide } from './js/apps.js';
const desk = createDesk();
for (const [id, app] of Object.entries({ bench, notes, sums, clock, armonica, guide })) desk.add(id, app);
desk.start();
