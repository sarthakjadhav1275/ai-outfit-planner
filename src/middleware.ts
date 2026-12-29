import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/planner", "/closet", "/history", "/settings"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (/\.(jpg|jpeg|png|webp|gif|svg|ico)$/i.test(pathname)) {
    return NextResponse.next();
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  if (!isProtected) return NextResponse.next();

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.sub) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/planner/:path*", "/closet/:path*", "/history/:path*", "/settings/:path*"],
};
