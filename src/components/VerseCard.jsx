import { verseFor } from "../data/verses.js";

// The verse of the day. `now` comes from the app's clock, so it turns over at midnight even when
// the page stays open.
export default function VerseCard({ now }) {
  const { ref, text } = verseFor(now);
  return (
    <figure className="card verse">
      <figcaption>Verse of the day</figcaption>
      <blockquote>{text}</blockquote>
      <cite>{ref} <span>KJV</span></cite>
    </figure>
  );
}
