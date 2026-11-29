const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a YouTube video ID from standard watch, youtu.be, shorts, or embed URLs.
 * Returns `{ valid, videoId, embedUrl, thumbnailUrl, error }`.
 */
export function parseYouTubeUrl(rawUrl) {
  const input = String(rawUrl || "").trim();
  if (!input) {
    return { valid: false, videoId: "", embedUrl: "", thumbnailUrl: "", error: "Please enter a YouTube video URL." };
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return {
      valid: false,
      videoId: "",
      embedUrl: "",
      thumbnailUrl: "",
      error: "Invalid URL format. Paste a valid YouTube link (e.g. https://www.youtube.com/watch?v=...).",
    };
  }

  const host = parsed.hostname.replace(/^www\./, "").replace(/^m\./, "").toLowerCase();
  let videoId = "";

  if (host === "youtu.be") {
    videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parsed.pathname === "/watch") {
      videoId = parsed.searchParams.get("v") || "";
    } else if (parts[0] === "shorts" || parts[0] === "embed") {
      videoId = parts[1] || "";
    }
  }

  if (!YOUTUBE_ID_PATTERN.test(videoId)) {
    return {
      valid: false,
      videoId: "",
      embedUrl: "",
      thumbnailUrl: "",
      error: "Unsupported YouTube URL. Use a watch, youtu.be, shorts, or embed link with a valid video ID.",
    };
  }

  return {
    valid: true,
    videoId,
    embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    error: "",
  };
}
