// The saved Health summaries, for a browser that has unlocked them. DELETE erases them all.
import { healthEndpoint, hasSession, readDays, deleteDays } from "../_lib/health.js";

export default healthEndpoint(async (req, res) => {
  if (!hasSession(req)) return res.status(401).json({ error: "locked" });
  if (req.method === "DELETE") {
    await deleteDays();
    return res.status(200).json({ days: [] });
  }
  if (req.method !== "GET") return res.status(405).json({ error: "method" });
  res.status(200).json({ days: await readDays() });
});
