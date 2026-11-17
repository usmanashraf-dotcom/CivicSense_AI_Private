import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.ADMIN_NAME?.trim() || 'CivicSense Admin';
  const password = process.env.ADMIN_PASSWORD;

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required.');
  }
  if (!email) {
    throw new Error('ADMIN_EMAIL is required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }
  if (name.length > 100) {
    throw new Error('ADMIN_NAME must be 100 characters or fewer.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      existingUser.role = 'government_admin';
      await existingUser.save();
      console.log(`Promoted existing account ${email} to government_admin. Its password was not changed.`);
      return;
    }

    if (!password || password.length < 8) {
      throw new Error('For a new account, set ADMIN_PASSWORD to at least 8 characters.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({ name, email, passwordHash, role: 'government_admin' });
    console.log(`Created government_admin account ${email}.`);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin().catch(error => {
  console.error(`Admin setup failed: ${error.message}`);
  process.exitCode = 1;
});
