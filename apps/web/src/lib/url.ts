import { decodeShare, encodeShare, type SharePayload } from "@hlw/core";

export function buildResultHref(payload: SharePayload): string {
  return `/result${encodeShare(payload)}`;
}

export function parseShareFromLocation(search: string): SharePayload | null {
  return decodeShare(new URLSearchParams(search));
}
