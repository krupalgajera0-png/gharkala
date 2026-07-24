"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setVacationMode } from "@/app/seller/actions";

export default function VacationToggle({ on }: { on: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setVacationMode(!on);
          router.refresh();
        })
      }
      className={`rounded-xl px-4 py-2 text-sm font-medium ${
        on
          ? "bg-orange-100 text-orange-700"
          : "border border-stone-300 bg-white text-stone-600"
      }`}
    >
      {on ? "🏖 On break — tap to reopen shop" : "Take a break (hide shop)"}
    </button>
  );
}
