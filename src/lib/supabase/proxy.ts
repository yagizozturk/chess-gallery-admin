import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { publicEnv } from "@/lib/env";
import { isAdminUser } from "@/lib/roles";

const PUBLIC_PATHS = ["/login"];

/** "/" for visitors: the marketing home page (src/app/home). Admins see the dashboard there. */
const HOME = "/home";

function rewriteHome(request: NextRequest) {
  const target = request.nextUrl.clone();
  target.pathname = HOME;
  return NextResponse.rewrite(target);
}

/** Refreshes the session cookies and lets only admins past /login. */
export async function updateSession(request: NextRequest) {
  // A visitor without a Supabase session cookie gets the home page at once, without asking the Auth server.
  if (request.nextUrl.pathname === "/" && !request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    return rewriteHome(request);
  }

  let response = NextResponse.next({ request });
  const { url, anonKey } = publicEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });

  // getUser() asks the Auth server, so a revoked or banned session is not trusted from the cookie alone.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
  const isAdmin = isAdminUser(user);

  if (!isAdmin && path === "/") {
    const home = rewriteHome(request);
    for (const cookie of response.cookies.getAll()) home.cookies.set(cookie);
    return home;
  }

  if (!isAdmin && !isPublic) {
    const target = request.nextUrl.clone();
    target.pathname = "/login";
    target.search = user ? "?error=not_admin" : path === "/" ? "" : `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  if (isAdmin && path === "/login") {
    const target = request.nextUrl.clone();
    target.pathname = "/";
    target.search = "";
    return NextResponse.redirect(target);
  }

  return response;
}
