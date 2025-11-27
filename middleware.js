import { NextResponse } from "next/server";

export function middleware(req) {
  const url = req.nextUrl.pathname;
  const session = req.cookies.get("session_user_local");

  let user = null;

  // Ambil session dari localStorage yang disalin ke cookies
  try {
    if (session) {
      user = JSON.parse(session.value);
    }
  } catch (e) {}

  // Jika tidak ada session → lempar ke login
  if (!user) {
    if (url.startsWith("/admin") || url.startsWith("/homepage")) {
      return NextResponse.redirect(new URL("/masuk", req.url));
    }
    return NextResponse.next();
  }

  // =======================================================
  // A. USER BIASA MENC0BA MASUK /admin/**
  // =======================================================
  if (user.role === "peminjam" && url.startsWith("/admin")) {
    return NextResponse.redirect(new URL("/homepage", req.url));
  }

  // =======================================================
  // B. ADMIN MASUK KE HALAMAN USER (opsional)
  // =======================================================
  // Kalau mau admin bebas akses user, hapus blok ini.
  if (user.role === "admin" && url === "/homepage") {
    return NextResponse.redirect(new URL("/admin/dashboard", req.url));
  }

  return NextResponse.next();
}

// Terapkan middleware untuk semua route
export const config = {
  matcher: ["/admin/:path*", "/homepage"],
};

// import { updateSession } from "@/utils/supabase/middleware";

// export async function middleware(request) {
//   // update user's auth session
//   return await updateSession(request);
// }

// export const config = {
//   matcher: [
//     "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
//   ],
// };
