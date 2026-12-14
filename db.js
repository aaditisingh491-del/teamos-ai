require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');
// Preserve PostgreSQL DATE values without local-timezone conversion.
types.setTypeParser(1082, value => value);
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const url = new URL(process.env.DATABASE_URL);
// libpq SSL URL options override the pg ssl object; reject ambiguous configurations.
for (const key of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey']) if (url.searchParams.has(key)) throw new Error(`Remove ${key} from DATABASE_URL; configure TLS with DB_SSL_CA instead`);
const local = ['localhost','127.0.0.1','::1'].includes(url.hostname.replace(/^\[|\]$/g,''));
const caPath = process.env.DB_SSL_CA || (url.hostname.endsWith('.supabase.com') || url.hostname.endsWith('.supabase.co') ? path.join(__dirname,'certs/supabase-ca.crt') : '');
module.exports = new Pool({ connectionString: process.env.DATABASE_URL, ssl: local && process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: true, ...(caPath ? { ca: fs.readFileSync(caPath,'utf8') } : {}) }, connectionTimeoutMillis: 10000, max: 5 });
