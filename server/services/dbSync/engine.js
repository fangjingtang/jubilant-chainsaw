
const mysql = require('mysql2/promise');
const config = require('./config');

class SyncEngine {
  constructor() {
    this.poolA = mysql.createPool(config.dbA);
    this.poolB = mysql.createPool(config.dbB);
    this.isSyncing = false;
    this.lastSyncTimes = {
      AtoB: {},
      BtoA: {}
    };
    this.metrics = {
      totalSynced: 0,
      totalFailed: 0,
      lastSyncLatency: 0
    };
    this.dlq = []; // Dead Letter Queue
  }

  async init() {
    console.log('[SyncEngine] Initializing...');
    for (const table of config.tablesToSync) {
      this.lastSyncTimes.AtoB[table.name] = new Date(0);
      this.lastSyncTimes.BtoA[table.name] = new Date(0);
    }
  }

  getMetrics() {
    return {
      ...this.metrics,
      dlqSize: this.dlq.length
    };
  }

  async sync() {
    if (this.isSyncing) return;
    this.isSyncing = true;
    const startTime = Date.now();

    try {
      for (const table of config.tablesToSync) {
        // Sync A to B
        await this.syncTable(this.poolA, this.poolB, table, 'AtoB');
        // Sync B to A
        await this.syncTable(this.poolB, this.poolA, table, 'BtoA');
      }
      this.metrics.lastSyncLatency = Date.now() - startTime;
      console.log(`[SyncEngine] Sync completed in ${this.metrics.lastSyncLatency}ms. Metrics:`, this.getMetrics());
    } catch (error) {
      console.error('[SyncEngine] Sync failed:', error);
    } finally {
      this.isSyncing = false;
    }
  }

  async syncTable(sourcePool, targetPool, tableConfig, direction) {
    const lastSyncTime = this.lastSyncTimes[direction][tableConfig.name];
    const tableName = tableConfig.name;
    const pk = tableConfig.primaryKey;
    const fields = tableConfig.fields;

    try {
      let query = `SELECT * FROM ${tableName}`;
      let params = [];
      if (fields.includes('created_at')) {
        query += ` WHERE created_at > ?`;
        params.push(lastSyncTime);
      }

      const [rows] = await sourcePool.execute(query, params);
      if (rows.length === 0) return;

      console.log(`[SyncEngine] Found ${rows.length} records to sync from ${direction} for table ${tableName}`);

      const fieldNames = fields.join(', ');
      const placeholders = fields.map(() => '?').join(', ');
      const updateClause = fields.map(f => `${f} = VALUES(${f})`).join(', ');
      const upsertQuery = `INSERT INTO ${tableName} (${pk}, ${fieldNames}) VALUES (?, ${placeholders}) ON DUPLICATE KEY UPDATE ${updateClause}`;

      for (const row of rows) {
        const values = [row[pk], ...fields.map(f => row[f])];
        try {
          await targetPool.execute(upsertQuery, values);
          this.metrics.totalSynced++;
        } catch (err) {
          this.metrics.totalFailed++;
          this.dlq.push({
            table: tableName,
            direction,
            recordId: row[pk],
            error: err.message,
            timestamp: new Date()
          });
          console.error(`[SyncEngine] Error syncing row ${row[pk]} for table ${tableName}:`, err.message);
        }
      }

      if (rows.length > 0 && fields.includes('created_at')) {
        const maxTime = new Date(Math.max(...rows.map(r => new Date(r.created_at).getTime())));
        this.lastSyncTimes[direction][tableName] = maxTime;
      }
    } catch (error) {
      console.error(`[SyncEngine] Fatal error syncing table ${tableName}:`, error);
    }
  }

  async stop() {
    await this.poolA.end();
    await this.poolB.end();
  }
}

module.exports = new SyncEngine();
