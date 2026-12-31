import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { whoIsIt } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const who = await whoIsIt();
  if (who === "unknown_device") notFound();
  const { next } = await searchParams;
  // Only ever back into the admin, never to an address someone put in a link.
  const to = typeof next === "string" && /^\/admin(\/[\w./?=&%-]*)?$/.test(next) && !next.startsWith("/admin/login") ? next : "/admin";
  if (who) redirect(to);
  return <LoginForm to={to} />;
}
