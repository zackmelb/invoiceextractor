"use client";

import { signIn } from "next-auth/react";

export function ConnectGmailButton() {
  return (
    <button
      onClick={() => signIn("google", { callbackUrl: "/settings" })}
      className="big-tap-target rounded-lg bg-brand-600 px-5 py-3 text-lg font-semibold text-white hover:bg-brand-700"
    >
      Connect Gmail
    </button>
  );
}
