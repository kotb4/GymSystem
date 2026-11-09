import { errValidation } from "./errors";

export const MAX_SEARCH_LENGTH = 200;

export function sanitizeSearchQuery(query?: string | null): string {
  if (!query) return "";
  const trimmed = query.trim();
  if (trimmed.length > MAX_SEARCH_LENGTH) {
    throw errValidation("errors.searchQueryTooLong", { max: MAX_SEARCH_LENGTH });
  }
  return trimmed.replace(/%{3,}/g, "%%");
}

export function toLikePattern(query?: string | null): string | null {
  const sanitized = sanitizeSearchQuery(query);
  if (!sanitized) return null;
  return `%${sanitized}%`;
}
