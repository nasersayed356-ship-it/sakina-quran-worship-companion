/**
 * Apply conservative response headers at the SSR response boundary.
 * CSP remains deferred until nonce/hash integration and runtime-origin inventory are verified.
 */
export function withSecurityHeaders(response: Response, requestUrl: string): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set(
    "Permissions-Policy",
    "camera=(), geolocation=(self), microphone=(self), accelerometer=(self), gyroscope=(self), magnetometer=(self), payment=(), usb=()",
  );
  if (new URL(requestUrl).protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
