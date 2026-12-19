require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env first.`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(PORT, () => console.log(`HireHub API listening on http://localhost:${PORT}`)))
  .catch((err) => { console.error('Database connection failed:', err.message); process.exit(1); });

process.on('unhandledRejection', (err) => { console.error('Unhandled rejection:', err); process.exit(1); });
