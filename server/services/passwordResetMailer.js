const nodemailer = require("nodemailer");

let transporter;

function getTransporter() {
  if (transporter) return transporter;

  if (process.env.MAIL_MAILER !== "smtp") {
    throw new Error("MAIL_MAILER must be set to smtp.");
  }

  const host = process.env.MAIL_HOST;
  const port = Number(process.env.MAIL_PORT);
  const username = process.env.MAIL_USERNAME;
  const password = process.env.MAIL_PASSWORD;
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 ||
      !username || !password) {
    throw new Error("SMTP host, port, username, and password must be configured.");
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.MAIL_ENCRYPTION === "ssl" || port === 465,
    requireTLS: process.env.MAIL_ENCRYPTION === "tls",
    auth: { user: username, pass: password },
  });
  return transporter;
}

async function sendPasswordResetCode({ email, code }) {
  const fromAddress = process.env.MAIL_FROM_ADDRESS || process.env.MAIL_USERNAME;
  if (!fromAddress) {
    throw new Error("MAIL_FROM_ADDRESS must be configured.");
  }

  const appName = process.env.APP_NAME || "Noesis";
  const configuredFromName = process.env.MAIL_FROM_NAME || appName;
  const fromName = configuredFromName.replace("${APP_NAME}", appName);

  await getTransporter().sendMail({
    from: { name: fromName, address: fromAddress },
    to: email,
    subject: `${appName} password reset code`,
    text: `Your ${appName} password reset code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
    html: `<p>Your <strong>${appName}</strong> password reset code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${code}</p><p>This code expires in 10 minutes. If you did not request this, you can ignore this email.</p>`,
  });
}

module.exports = { sendPasswordResetCode };
