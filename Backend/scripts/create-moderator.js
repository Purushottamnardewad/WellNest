/**
 * Creates a moderator. Moderators can't sign up through the website.
 *
 *   npm run create-moderator -- "Full Name" email@example.com
 *
 * Uses MONGO_URI from .env. Set MODERATOR_PASSWORD to choose the password,
 * otherwise a random one is generated and printed once.
 */
require("dotenv").config();

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../src/modules/users/user.model");
const { registerSchema } = require("../src/modules/auth/auth.validation");

const main = async () => {
  const [name, email] = process.argv.slice(2);
  const chosen = process.env.MODERATOR_PASSWORD;
  const password = chosen || crypto.randomBytes(12).toString("base64url");

  // Reuses the signup rules for name, email and password
  const parsed = registerSchema.safeParse({ name, email, password, role: "patient" });
  if (!parsed.success) {
    console.error('Usage: npm run create-moderator -- "Full Name" email@example.com');
    throw new Error(parsed.error.issues.map((issue) => issue.message).join("\n"));
  }

  await mongoose.connect(process.env.MONGO_URI);
  const { host, name: database } = mongoose.connection;

  if (await User.exists({ email: parsed.data.email })) {
    throw new Error(`${parsed.data.email} already has an account in ${database} on ${host}`);
  }

  await User.create({
    ...parsed.data,
    role: "moderator",
    password: await bcrypt.hash(password, 10),
  });

  console.log(`Moderator ${parsed.data.email} created in ${database} on ${host}`);
  if (!chosen) console.log(`Password (shown only once): ${password}`);
};

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
