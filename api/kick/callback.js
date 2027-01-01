const REDIRECT_URI = "https://tv.grudge-studio.com/api/kick/callback";

// Confirms the Kick login works. Tokens are not stored or shown.
module.exports = async (req, res) => {
  const { code, state } = req.query;
  const cookies = Object.fromEntries(
    (req.headers.cookie || "").split(";").map((c) => c.trim().split("=")),
  );
  const clear = "Path=/api/kick; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
  res.setHeader("Set-Cookie", [`kick_verifier=; ${clear}`, `kick_state=; ${clear}`]);
  res.setHeader("Content-Type", "text/plain; charset=utf-8");

  if (!code || !state || state !== cookies.kick_state || !cookies.kick_verifier) {
    return res.status(400).send("Kick login failed: start again at /api/kick/login");
  }
  const { KICK_CLIENT_ID } = process.env;
  const KICK_CLIENT_SECRET = process.env.KICK_CLIENT_SECRET || process.env.KICK_API_KEY;
  if (!KICK_CLIENT_ID || !KICK_CLIENT_SECRET) {
    return res.status(500).send("Kick environment variables are not set");
  }

  const token = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: KICK_CLIENT_ID,
      client_secret: KICK_CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      code_verifier: cookies.kick_verifier,
      code,
    }),
  });
  if (!token.ok) return res.status(502).send(`Kick token exchange failed (HTTP ${token.status})`);

  res.status(200).send("Kick connected.");
};
