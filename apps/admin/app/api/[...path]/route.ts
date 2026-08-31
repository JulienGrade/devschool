import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
const cookieName = () => process.env.SESSION_COOKIE || "devschool_storefront";
async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (
    path.some((p) => !/^[a-zA-Z0-9_-]+$/.test(p)) ||
    !["auth", "courses", "orders", "learning", "admin"].includes(path[0])
  )
    return NextResponse.json({ error: "Route inconnue." }, { status: 404 });
  const method = request.method;
  if (!["GET", "HEAD"].includes(method)) {
    const origin = process.env.APP_ORIGIN || request.nextUrl.origin;
    if (request.headers.get("origin") !== origin)
      return NextResponse.json({ error: "Origine refusée." }, { status: 403 });
  }
  if (path.join("/") === "auth/logout") {
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(cookieName());
    return response;
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = request.cookies.get(cookieName())?.value;
  if (token) headers.Authorization = `Bearer ${token}`;
  const key = request.headers.get("idempotency-key");
  if (key) headers["Idempotency-Key"] = key;
  try {
    const body = ["GET", "HEAD"].includes(method) ? undefined : await request.text();
    if (body && body.length > 1024 * 1024)
      return NextResponse.json({ error: "Requête trop volumineuse." }, { status: 413 });
    const upstream = await fetch(
      `${process.env.GATEWAY_URL || "http://localhost:8080"}/api/${path.join("/")}${request.nextUrl.search}`,
      { method, headers, body, cache: "no-store", signal: AbortSignal.timeout(15000) },
    );
    const data = await upstream
      .json()
      .catch(() => ({ error: "La passerelle est temporairement indisponible." }));
    const sessionToken = data.token;
    delete data.token;
    const response = NextResponse.json(data, { status: upstream.status });
    if (sessionToken && upstream.ok && ["auth/login", "auth/register"].includes(path.join("/"))) {
      response.cookies.set(cookieName(), sessionToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.COOKIE_SECURE === "true",
        path: "/",
        maxAge: 3600,
      });
    }
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Impossible de joindre les services. Réessayez." },
      { status: 502 },
    );
  }
}
export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
