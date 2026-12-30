const PLACEHOLDER_TOKENS = [
  "placeholder",
  "your_",
  "your-",
  "change-me",
  "changeme",
  "replace_me",
  "example",
  "<set",
];

/**
 * Returns false if an environment credential is empty, bracketed, or clearly a placeholder.
 */
export function hasRealCredential(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (lower === "demo" || lower === "test" || lower === "null" || lower === "undefined") {
    return false;
  }
  if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
    return false;
  }
  return !PLACEHOLDER_TOKENS.some((token) => lower.includes(token));
}
