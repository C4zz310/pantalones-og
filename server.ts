import { startFullStackServer } from './server/src/server.js';

startFullStackServer().catch((err) => {
  console.error('[Root Server Error]', err);
  process.exit(1);
});
