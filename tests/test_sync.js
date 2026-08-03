
const mysql = require('mysql2/promise');
const config = require('../server/services/dbSync/config');

async function testSync() {
  console.log('--- Starting Sync Test ---');
  
  const connA = await mysql.createConnection(config.dbA);
  const connB = await mysql.createConnection(config.dbB);

  try {
    // 1. Insert into DB A
    const testUsername = `test_user_${Date.now()}`;
    console.log(`[Test] Inserting user ${testUsername} into DB A...`);
    await connA.execute(
      'INSERT INTO users (username, password, phone, create_time) VALUES (?, ?, ?, ?)',
      [testUsername, 'pass123', '13900001111', new Date()]
    );

    // 2. Wait for sync (config.syncIntervalMs + small buffer)
    console.log(`[Test] Waiting ${config.syncIntervalMs + 1000}ms for sync...`);
    await new Promise(resolve => setTimeout(resolve, config.syncIntervalMs + 1000));

    // 3. Verify in DB B
    console.log('[Test] Verifying user in DB B...');
    const [rowsB] = await connB.execute('SELECT * FROM users WHERE username = ?', [testUsername]);
    if (rowsB.length > 0) {
      console.log('✅ Sync A to B Successful!');
    } else {
      console.error('❌ Sync A to B Failed!');
    }

    // 4. Update in DB B (Reverse Sync)
    console.log('[Test] Updating user phone in DB B...');
    await connB.execute('UPDATE users SET phone = ?, create_time = ? WHERE username = ?', ['13999998888', new Date(), testUsername]);

    // 5. Wait for sync
    console.log(`[Test] Waiting ${config.syncIntervalMs + 1000}ms for reverse sync...`);
    await new Promise(resolve => setTimeout(resolve, config.syncIntervalMs + 1000));

    // 6. Verify in DB A
    console.log('[Test] Verifying update in DB A...');
    const [rowsA] = await connA.execute('SELECT * FROM users WHERE username = ?', [testUsername]);
    if (rowsA.length > 0 && rowsA[0].phone === '13999998888') {
      console.log('✅ Reverse Sync B to A Successful!');
    } else {
      console.error('❌ Reverse Sync B to A Failed!');
    }

  } catch (error) {
    console.error('Test error:', error);
  } finally {
    await connA.end();
    await connB.end();
  }
}

testSync();
