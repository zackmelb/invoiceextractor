"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function LoginPage() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/dashboard");
    }
  }, [status, router]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-8 py-16 text-center">
      <h1 className="text-3xl font-bold sm:text-4xl">Welcome to Bill &amp; Invoice Tracker</h1>
      <p className="text-lg leading-relaxed app-card-secondary sm:text-xl">
        This app finds your bills and invoices — from your email, or from photos you take
        yourself — and puts them all in one simple, easy-to-read place. You&apos;ll always know
        what&apos;s due, how much, and when.
      </p>

      <button
        onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
        className="big-tap-target rounded-xl bg-brand-600 px-8 py-4 text-xl font-bold text-white shadow-md hover:bg-brand-700"
      >
        Sign in with Google
      </button>

      <p className="text-base app-card-secondary">
        Signing in lets the app look through your Gmail for bills. You can also skip this and just
        upload photos of your bills once you&apos;re signed in.
      </p>
    </div>
  );
}
