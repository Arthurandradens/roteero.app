import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { defaultLocale, isValidLocale } from "@/lib/i18n/config";

function getPathnameLocale(pathname: string): string | null {
  const segment = pathname.split("/")[1];
  return isValidLocale(segment) ? segment : null;
}

function negotiateLocale(request: NextRequest): string {
  const cookieLocale = request.cookies.get("locale")?.value;
  if (cookieLocale && isValidLocale(cookieLocale)) return cookieLocale;

  const acceptLang = request.headers.get("accept-language") || "";
  if (/pt/i.test(acceptLang)) return "pt-BR";
  if (/en/i.test(acceptLang)) return "en";

  return defaultLocale;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip locale handling for API routes, auth routes, and authenticated app routes
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/trips")
  ) {
    return await updateSession(request);
  }

  // Check if path already has a locale prefix
  const pathnameLocale = getPathnameLocale(pathname);

  if (pathnameLocale) {
    // Set locale cookie for future visits
    const response = await updateSession(request);
    response.cookies.set("locale", pathnameLocale, { path: "/", maxAge: 60 * 60 * 24 * 365 });
    return response;
  }

  // Bare root "/" or public route without locale → redirect to locale-prefixed version
  const locale = negotiateLocale(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.redirect(url);
  response.cookies.set("locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
