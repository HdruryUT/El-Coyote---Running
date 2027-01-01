// Proxies the Strava "list athlete activities" call, refreshing the access token
// server-side first. The frontend never sees or handles a Strava token at all.
import { accessTokenFor, reachingStrava } from "../_lib/strava.js";

export default reachingStrava(async (req, res) => {
  const token = await accessTokenFor(req, res);
  if (!token) return;

  const url = new URL(req.url, `http://${req.headers.host}`);
  const perPage = Math.min(Number(url.searchParams.get("per_page")) || 60, 200); // Strava's max
  const page = Math.min(Math.max(Math.floor(Number(url.searchParams.get("page"))) || 1, 1), 20);
  // Optional lower bound (epoch seconds) so a sync can cover the whole history the app shows.
  const after = Number(url.searchParams.get("after"));
  const afterParam = Number.isFinite(after) && after > 0 ? `&after=${Math.floor(after)}` : "";

  const actRes = await fetch(`https://www.strava.com/api/v3/athlete/activities?per_page=${perPage}&page=${page}${afterParam}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!actRes.ok) {
    res.status(actRes.status).json({ error: "strava_api_error" });
    return;
  }

  res.status(200).json(await actRes.json());
});
