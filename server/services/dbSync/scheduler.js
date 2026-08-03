
const config = require('./config');
const engine = require('./engine');

class SyncScheduler {
  constructor() {
    this.timerId = null;
  }

  async start() {
    console.log('[SyncScheduler] Starting sync scheduler...');
    await engine.init();
    this.timerId = setInterval(async () => {
      try {
        await engine.sync();
      } catch (err) {
        console.error('[SyncScheduler] Error during scheduled sync:', err);
      }
    }, config.syncIntervalMs);
  }

  stop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
      console.log('[SyncScheduler] Stopped scheduler');
    }
  }
}

module.exports = new SyncScheduler();
