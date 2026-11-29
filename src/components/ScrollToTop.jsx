import useScrollToHash from "../hooks/useScrollToHash";

// Route-level scroll manager: top of page on navigation, smooth scroll for `/#section` links.
export default function ScrollToTop() {
  useScrollToHash();
  return null;
}
