// Unlock this browser with the key (POST { key }), or lock it again (DELETE).
import { healthEndpoint, keyMatches, readBody, setSession } from "../_lib/health.js";

export default healthEndpoint(async (req, res) => {
  if (req.method === "POST") {
    if (!keyMatches(readBody(req).key)) return res.status(401).json({ error: "bad_key" });
    setSession(res, true);
  } else if (req.method === "DELETE") {
    setSession(res, false);
  } else {
    return res.status(405).json({ error: "method" });
  }
  res.status(200).json({ ok: true });
});
