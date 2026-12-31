/** The old private link, from when the sign-in page was hidden: links in emails and home-screen icons still lead to the admin. */

export function GET() {
  // A relative address: behind Railway's proxy the request's own host is an inside one.
  return new Response(null, { status: 307, headers: { Location: "/admin" } });
}
