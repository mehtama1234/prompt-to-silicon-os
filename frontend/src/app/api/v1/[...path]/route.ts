import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const FORWARD_REQ_HEADERS = [
  "content-type",
  "accept",
  "authorization",
  "x-pts-api-key",
  "x-request-id",
];

const FORWARD_RES_HEADERS = [
  "content-type",
  "content-disposition",
  "x-request-id",
  "x-content-type-options",
  "x-frame-options",
  "referrer-policy",
];

async function proxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const backendBase = (process.env.PTS_BACKEND_URL || "http://127.0.0.1:8100").replace(/\/$/, "");
  const query = req.nextUrl.search || "";
  const targetUrl = `${backendBase}/api/v1/${path.join("/")}${query}`;

  const headers = new Headers();
  for (const name of FORWARD_REQ_HEADERS) {
    const val = req.headers.get(name);
    if (val) headers.set(name, val);
  }

  const init: RequestInit = {
    method: req.method,
    headers,
    cache: "no-store",
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  try {
    const upstream = await fetch(targetUrl, init);
    const body = await upstream.arrayBuffer();
    const resHeaders = new Headers();
    for (const name of FORWARD_RES_HEADERS) {
      const val = upstream.headers.get(name);
      if (val) resHeaders.set(name, val);
    }
    return new NextResponse(body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "upstream_backend_unreachable",
        detail: err instanceof Error ? err.message : "unknown error",
      },
      { status: 502 }
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
