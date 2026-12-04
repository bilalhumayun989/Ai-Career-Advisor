const express = require("express");
const bcrypt = require("bcryptjs");
const { createHmac, randomInt } = require("node:crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendPasswordResetCode } = require("../services/passwordResetMailer");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET must be set in the server environment.");
}

async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Sign in to update your account." });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.userId);
    if (!user) return res.status(401).json({ message: "Account not found." });
    if (
      user.passwordChangedAt &&
      payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
    ) {
      return res.status(401).json({ message: "Your password changed. Sign in again." });
    }
    req.accountUser = user;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Your session expired. Sign in again." });
    }
    console.error("Account authentication failed:", err.message);
    return res.status(500).json({ message: "Could not verify your account." });
  }
}

// Signup Route
router.post("/signup", async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name || !email || !password || !confirmPassword)
    return res.status(400).json({ message: "All fields are required" });

  if (password !== confirmPassword)
    return res.status(400).json({ message: "Passwords do not match" });

  try {
    const userExists = await User.findByEmail(email);
    if (userExists)
      return res.status(400).json({ message: "Email already registered" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword });
    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("Signup error:", err.stack || err);
    if (err.code === "23505") {
      return res.status(400).json({ message: "Email already registered" });
    }
    res.status(500).json({ message: "Server error" });
  }
});

// Login Route
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "All fields are required" });

  try {
    const user = await User.findByEmail(email);
    
    if (!user)
      return res.status(400).json({ message: "Invalid email or password" });
     
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid email or password" });
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
    res.status(200).json({ token, user: { name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/forgot-password", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }

  const genericMessage =
    "If an account exists for that email, a reset code will be sent. Check your inbox and spam folder.";

  try {
    const user = await User.findByEmail(email);
    if (!user) return res.json({ message: genericMessage });

    const code = randomInt(10000000, 100000000).toString();
    const codeHash = createHmac("sha256", JWT_SECRET).update(code).digest("hex");
    const issued = await User.issuePasswordReset(user.id, codeHash);
    if (!issued) return res.json({ message: genericMessage });

    try {
      await sendPasswordResetCode({ email: user.email, code });
    } catch (error) {
      console.error("Password reset email delivery failed:", error.message);
    }

    return res.json({ message: genericMessage });
  } catch (error) {
    console.error("Password reset request failed:", error.message);
    return res.status(500).json({ message: "Could not process the password reset request." });
  }
});

router.post("/reset-password", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const { password, confirmPassword } = body;

  if (
    !email ||
    !/^\d{8}$/.test(code) ||
    typeof password !== "string" ||
    typeof confirmPassword !== "string" ||
    !password ||
    !confirmPassword
  ) {
    return res.status(400).json({ message: "Complete all reset fields." });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ message: "Passwords do not match." });
  }

  try {
    const codeHash = createHmac("sha256", JWT_SECRET).update(code).digest("hex");
    const passwordHash = await bcrypt.hash(password, 10);
    const reset = await User.resetPasswordWithCode(email, codeHash, passwordHash);
    if (!reset) {
      return res.status(400).json({
        message: "That reset code is invalid or expired. Request a new code and try again.",
      });
    }
    return res.json({
      message: "Password reset successfully. Sign in with your new password.",
    });
  } catch (error) {
    console.error("Password reset failed:", error.message);
    return res.status(500).json({ message: "Could not reset the password." });
  }
});

router.patch("/profile", requireAuth, async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    return res.status(400).json({ message: "Name must be between 2 and 80 characters." });
  }

  try {
    const user = await User.updateName(req.accountUser.id, name);
    return res.json({ user: { name: user.name, email: user.email } });
  } catch (err) {
    console.error("Profile update failed:", err.message);
    return res.status(500).json({ message: "Could not update your profile." });
  }
});

router.patch("/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ message: "Complete all password fields." });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: "New password must be at least 8 characters." });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ message: "New passwords do not match." });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ message: "Choose a password you have not used here." });
  }

  try {
    const matches = await bcrypt.compare(currentPassword, req.accountUser.password);
    if (!matches) return res.status(400).json({ message: "Current password is incorrect." });
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await User.updatePassword(req.accountUser.id, passwordHash);
    return res.json({ message: "Password changed successfully." });
  } catch (err) {
    console.error("Password update failed:", err.message);
    return res.status(500).json({ message: "Could not change your password." });
  }
});

module.exports = router;
