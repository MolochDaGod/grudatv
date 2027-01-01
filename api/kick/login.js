const crypto = require("crypto");

const REDIRECT_URI = "https://tv.grudge-studio.com/api/kick/callback";

module.exports = (req, res) => {
  const clientId = process.env.KICK_CLIENT_ID;
  if (!clientId) return res.status(500).send("KICK_CLIENT_ID is not set");

  const verifier = crypto.randomBytes(32).toString("base64url");
  const state = crypto.randomBytes(16).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");

  const cookie = "Path=/api/kick; HttpOnly; Secure; SameSite=Lax; Max-Age=600";
  res.setHeader("Set-Cookie", [`kick_verifier=${verifier}; ${cookie}`, `kick_state=${state}; ${cookie}`]);

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    scope: "user:read",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
  });
  res.writeHead(302, { Location: `https://id.kick.com/oauth/authorize?${params}` });
  res.end();
};
