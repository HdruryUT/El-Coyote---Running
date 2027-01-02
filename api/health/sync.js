// Where the iPhone Shortcut sends Health data. Answers with a sentence the Shortcut can show.
import { healthEndpoint, keyMatches, readBody, saveDays } from "../_lib/health.js";
import { parseUpload } from "../_lib/healthParse.js";

const plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

export default healthEndpoint(async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ message: "Set the Method to POST." });
  if (!keyMatches((req.headers.authorization || "").replace(/^Bearer\s+/i, ""))) {
    return res.status(401).json({ error: "bad_key", message: "El Coyote didn't accept the key. Check the Authorization header." });
  }
  const { days, uneven, skipped } = parseUpload(readBody(req));
  await saveDays(days);
  const list = Object.values(days), count = (k) => list.filter((d) => d[k] != null).length;
  const trouble = uneven.length ? ` Skipped ${uneven.join(", ")}: its lists were different lengths.` : "";
  // The first thing that couldn't be read, so a Shortcut set up slightly wrong can be fixed from its own message.
  const unread = skipped.lines ? ` Couldn't read ${plural(skipped.lines, "item")}, such as "${skipped.example}".` : "";
  res.status(list.length || !uneven.length ? 200 : 422).json({
    message: (list.length ? `Saved ${plural(count("sleep"), "night")} of sleep, HRV for ${plural(count("hrv"), "day")}, resting heart rate for ${plural(count("rhr"), "day")}.` : "No Health data arrived.") + trouble + unread,
  });
});
