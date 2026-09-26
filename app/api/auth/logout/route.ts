import { clearSessionCookie } from "@/lib/auth";
import { successResponse } from "@/lib/api-response";

export async function POST() {
  clearSessionCookie();
  return successResponse({ loggedOut: true });
}
