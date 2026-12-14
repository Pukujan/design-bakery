import { loadServerEnv } from '../config/env.js';
import { syncProjectPostSnapshots } from './projectPostSnapshots.js';

loadServerEnv();
syncProjectPostSnapshots()
  .then((result) => console.log(JSON.stringify(result)))
  .catch((error) => {
    console.error('[journal] one-shot sync failed:', error instanceof Error ? error.message : 'unknown');
    process.exitCode = 1;
  });
