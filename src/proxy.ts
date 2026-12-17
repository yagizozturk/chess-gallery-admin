import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Everything except Next's static files, images and the public pages /privacy, /contact and /home (no session, no Supabase call).
    "/((?!_next/static|_next/image|favicon.ico|(?:privacy|contact|home)(?:/|$)|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
