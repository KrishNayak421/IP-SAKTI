import { NextRequest } from "next/server";
import http from "node:http";
import https from "node:https";
import { Readable } from "node:stream";

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:8000";

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-encoding",
  "content-length",
  "host",
  "accept-encoding",
]);

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const incoming = new URL(request.url);
  const target = new URL(`${BACKEND_URL}/${path.join("/")}${incoming.search}`);
  const client = target.protocol === "https:" ? https : http;

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) {
      headers[key] = value;
    }
  });
  // Compressed SSE cannot flush token-by-token.
  headers["accept-encoding"] = "identity";

  let body: Buffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = Buffer.from(await request.arrayBuffer());
    headers["content-length"] = String(body.length);
  }

  return new Promise<Response>((resolve, reject) => {
    const upstream = client.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port || (target.protocol === "https:" ? 443 : 80),
        path: `${target.pathname}${target.search}`,
        method: request.method,
        headers,
      },
      (res) => {
        const responseHeaders = new Headers();
        for (const [key, value] of Object.entries(res.headers)) {
          if (!value || HOP_BY_HOP.has(key.toLowerCase())) continue;
          if (Array.isArray(value)) {
            for (const item of value) responseHeaders.append(key, item);
          } else {
            responseHeaders.set(key, value);
          }
        }
        responseHeaders.set("Cache-Control", "no-cache, no-transform");
        responseHeaders.set("X-Accel-Buffering", "no");
        responseHeaders.delete("content-length");

        const stream = Readable.toWeb(res) as ReadableStream<Uint8Array>;
        resolve(
          new Response(stream, {
            status: res.statusCode ?? 502,
            statusText: res.statusMessage,
            headers: responseHeaders,
          })
        );
      }
    );

    upstream.on("error", reject);
    if (body) upstream.write(body);
    upstream.end();
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
