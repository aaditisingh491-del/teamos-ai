const fs = require('fs');
const path = require('path');
const pool = require('./db');
(async()=>{const client=await pool.connect(); try {await client.query('BEGIN'); await client.query(fs.readFileSync(path.join(__dirname,'migrations/001_initial.sql'),'utf8')); await client.query('COMMIT'); console.log('Migration applied successfully');} catch(e){await client.query('ROLLBACK'); console.error('Migration failed:',e.code || e.message); process.exitCode=1;} finally {client.release(); await pool.end();}})().catch(e=>{console.error('Database unavailable:',e.code||e.message);process.exitCode=1;pool.end();});
