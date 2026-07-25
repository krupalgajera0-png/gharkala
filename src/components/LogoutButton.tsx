"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await createClient().auth.signOut();
        router.push("/");
        router.refresh();
      }}
      aria-label="Logout"
      className="p-2 text-ink-faint transition-colors hover:text-brand-500"
      title="Logout"
    >
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" strokeLinecap="round" />
        <path d="M11 8l-4 4 4 4M7 12h10" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
