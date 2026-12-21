import dotenv from 'dotenv';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/briefready';

async function bootstrap() {
  try {
    await connectDatabase(MONGODB_URI);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err instanceof Error ? err.message : err);
    process.exit(1);
  }

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`BriefReady API listening on http://localhost:${PORT}`);
  });
}

bootstrap();
