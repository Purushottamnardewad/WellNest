const templates = require("./templates");

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";
const TIMEOUT_MS = 10000;

// Links in emails. Never taken from the request, which the sender controls.
const appUrl = (path) =>
  `${(process.env.APP_URL || "http://localhost:5173/wellnest").replace(/\/+$/, "")}${path}`;

const isConfigured = () => Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const toHtml = ({ heading, lines, button }) => `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a">
  <div style="max-width:520px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px">
    <p style="margin:0 0 24px;font-weight:bold;color:#15803d">WellNest</p>
    <h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(heading)}</h1>
    ${lines.map((line) => `<p style="margin:0 0 16px;line-height:1.5">${escapeHtml(line)}</p>`).join("\n    ")}
    ${button ? `<p style="margin:24px 0 0"><a href="${escapeHtml(button.url)}" style="display:inline-block;padding:12px 20px;background:#15803d;color:#ffffff;border-radius:8px;text-decoration:none">${escapeHtml(button.label)}</a></p>` : ""}
  </div>
</body>
</html>`;

const toText = ({ heading, lines, button }) =>
  [heading, ...lines, ...(button ? [`${button.label}: ${button.url}`] : [])].join("\n\n");

/** Hands one email to Brevo. Throws if it wasn't accepted. */
const deliver = async (message) => {
  const res = await fetch(BREVO_URL, {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "WellNest", email: process.env.EMAIL_FROM },
      to: [{ email: message.to.email, name: message.to.name }],
      subject: message.subject,
      htmlContent: message.html,
      textContent: message.text,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    throw new Error(`Brevo answered ${res.status}: ${problem?.message ?? "no reason given"}`);
  }
};

const service = {
  // Replaced in tests
  deliver,

  /** Sends a template from templates.js to a user, for example ("passwordChanged", user). */
  async send(template, user, details = {}) {
    // Their addresses are made up
    if (user.demoId) return;

    const content = templates[template]({ ...details, name: user.name, appUrl });
    const message = { to: user, subject: content.subject, html: toHtml(content), text: toText(content) };

    if (!isConfigured() && service.deliver === deliver) {
      // Links can sign someone in, so they only go to the log while developing
      if (process.env.NODE_ENV !== "production") {
        console.log(`[email not sent, Brevo isn't set up] ${message.subject}\n${message.text}`);
      }
      return;
    }
    await service.deliver(message);
  },

  /** Sends without making anyone wait for it, or fail because of it. */
  sendLater(template, user, details) {
    service.send(template, user, details).catch((err) => {
      console.error(`Could not send ${template} email:`, err.message);
    });
  },

  isConfigured,
};

module.exports = service;
