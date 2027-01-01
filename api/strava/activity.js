// One activity in detail, for the Analyzer: mile splits plus the second-by-second streams
// (heart rate, pace, elevation). Streams are optional — Strava may not grant them to every app,
// and not every activity has them — so a failure there still returns the splits.
import { accessTokenFor, reachingStrava } from "../_lib/strava.js";

const API = "https://www.strava.com/api/v3/activities";
const STREAMS = "time,distance,heartrate,velocity_smooth,altitude,cadence";

export default reachingStrava(async (req, res) => {
  const id = new URL(req.url, `http://${req.headers.host}`).searchParams.get("id") || "";
  if (!/^\d+$/.test(id)) {
    res.status(400).json({ error: "bad_id" });
    return;
  }
  const token = await accessTokenFor(req, res);
  if (!token) return;

  const headers = { Authorization: `Bearer ${token}` };
  const [detail, streams] = await Promise.all([
    fetch(`${API}/${id}`, { headers }),
    fetch(`${API}/${id}/streams?keys=${STREAMS}&key_by_type=true`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  if (!detail.ok) {
    res.status(detail.status).json({ error: "strava_api_error" });
    return;
  }
  const d = await detail.json();
  res.setHeader("Cache-Control", "private, no-store");
  res.status(200).json({
    splits_standard: d.splits_standard || [],
    device_name: d.device_name || null,
    streams,
  });
});
