const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const Module = require("node:module");
const { after, before, test } = require("node:test");
const express = require("express");
const bcrypt = require("bcryptjs");

const userPath = require.resolve("../models/User");
const mailerPath = require.resolve("../services/passwordResetMailer");
const originalUserModule = require.cache[userPath];
const originalMailerModule = require.cache[mailerPath];
const originalJwtSecret = process.env.JWT_SECRET;
const jwtSecret = "password-reset-test-secret";
const account = { id: "test-user", email: "person@example.com" };

let accountExists = true;
let resetSucceeds = true;
let issuedHash;
let sentCode;
let submittedReset;
let server;

const fakeUser = {
  async findByEmail() {
    return accountExists ? account : null;
  },
  async issuePasswordReset(_userId, codeHash) {
    issuedHash = codeHash;
    return true;
  },
  async resetPasswordWithCode(email, codeHash, passwordHash) {
    submittedReset = { email, codeHash, passwordHash };
    return resetSucceeds;
  },
};

function mockModule(path, exports) {
  const mocked = new Module(path);
  mocked.filename = path;
  mocked.loaded = true;
  mocked.exports = exports;
  require.cache[path] = mocked;
}

function post(path, body) {
  const { port } = server.address();
  return fetch(`http://127.0.0.1:${port}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

before(async () => {
  process.env.JWT_SECRET = jwtSecret;
  mockModule(userPath, fakeUser);
  mockModule(mailerPath, {
    sendPasswordResetCode: async ({ code }) => {
      sentCode = code;
    },
  });

  const router = require("../routes/auth");
  const app = express();
  app.use(express.json(), router);
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  if (originalUserModule) require.cache[userPath] = originalUserModule;
  else delete require.cache[userPath];
  if (originalMailerModule) require.cache[mailerPath] = originalMailerModule;
  else delete require.cache[mailerPath];
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
});

test("forgot-password sends an 8-digit code and returns a generic response", async () => {
  accountExists = true;
  const response = await post("/forgot-password", {
    email: account.email,
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.match(sentCode, /^\d{8}$/);
  assert.notEqual(issuedHash, sentCode);
  assert.equal(
    issuedHash,
    createHmac("sha256", jwtSecret).update(sentCode).digest("hex"),
  );
  assert.match(body.message, /If an account exists/);
});

test("forgot-password does not disclose unknown email addresses", async () => {
  accountExists = false;
  const response = await post("/forgot-password", {
    email: "missing@example.com",
  });

  assert.equal(response.status, 200);
  assert.match((await response.json()).message, /If an account exists/);
});

test("reset routes reject malformed request bodies", async () => {
  const forgotResponse = await post("/forgot-password", {});
  const resetResponse = await post("/reset-password", {
    email: account.email,
    code: "12345678",
    password: {},
    confirmPassword: "new-password-123",
  });

  assert.equal(forgotResponse.status, 400);
  assert.equal(resetResponse.status, 400);
});

test("reset-password accepts the emailed code and stores a password hash", async () => {
  accountExists = true;
  resetSucceeds = true;
  const response = await post("/reset-password", {
    email: account.email,
    code: sentCode,
    password: "new-password-123",
    confirmPassword: "new-password-123",
  });

  assert.equal(response.status, 200);
  assert.equal(submittedReset.email, account.email);
  assert.equal(submittedReset.codeHash, issuedHash);
  assert.notEqual(submittedReset.passwordHash, "new-password-123");
  assert.equal(
    await bcrypt.compare("new-password-123", submittedReset.passwordHash),
    true,
  );
});

test("reset-password rejects a code the account store does not accept", async () => {
  resetSucceeds = false;
  const response = await post("/reset-password", {
    email: account.email,
    code: "00000000",
    password: "new-password-123",
    confirmPassword: "new-password-123",
  });

  assert.equal(response.status, 400);
  assert.match((await response.json()).message, /invalid or expired/);
});
