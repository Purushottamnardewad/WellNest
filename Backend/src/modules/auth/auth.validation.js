const { z } = require("zod");

const email = z.string("Email is required").trim().toLowerCase().pipe(z.email("Enter a valid email address"));

const password = z
  .string("Password is required")
  .min(8, "Password must be at least 8 characters")
  // bcrypt ignores everything after 72 bytes
  .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long");

const account = {
  name: z.string("Name is required").trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
  email,
  password,
};

// Moderators are deliberately missing: they are created with a script.
const registerSchema = z.discriminatedUnion(
  "role",
  [
    z.object({ ...account, role: z.literal("patient") }),
    z.object({
      ...account,
      role: z.literal("doctor"),
      specialty: z.string("Specialty is required").trim().min(2, "Specialty is required").max(80, "Specialty is too long"),
      licenseNumber: z
        .string("Medical license number is required")
        .trim()
        .min(3, "Medical license number is required")
        .max(50, "Medical license number is too long"),
    }),
  ],
  "Role must be patient or doctor"
);

const loginSchema = z.object({
  email,
  password: z.string("Password is required").min(1, "Password is required").max(200, "Password is too long"),
});

const forgotPasswordSchema = z.object({ email });

const resetPasswordSchema = z.object({
  token: z.string("This link isn't valid").min(20, "This link isn't valid").max(200, "This link isn't valid"),
  password,
});

const changePasswordSchema = z.object({
  currentPassword: z.string("Enter your current password").min(1, "Enter your current password").max(200),
  password,
});

module.exports = { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema };
