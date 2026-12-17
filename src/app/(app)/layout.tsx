"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import Spinner from "@/components/ui/Spinner";
import BuyRow from "@/components/BuyRow";
import TabBar from "@/components/TabBar";
import { useAppData } from "@/lib/data/store";
import { SignedOutError } from "@/lib/data/types";

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  // Shared cache — the screens below use the same copy, so this costs no request.
  const { profile, error } = useAppData();

  useEffect(() => {
    if (profile && !profile.onboarding_completed) router.replace("/onboarding");
  }, [profile, router]);

  useEffect(() => {
    // Only a lost sign-in goes to /welcome. Any other load error (offline,
    // a timeout) leaves him where he is; screens offer a retry.
    if (error instanceof SignedOutError) router.replace("/welcome");
  }, [error, router]);

  if (!error && !profile?.onboarding_completed) {
    return <main className="grid flex-1 place-items-center"><Spinner /></main>;
  }

  return (
    <>
      <div className="flex flex-1 flex-col pb-[calc(env(safe-area-inset-bottom)+92px)]">
        {children}
        {/* One place, every screen — it pins to the bottom when there is room. */}
        <BuyRow />
      </div>
      <TabBar />
    </>
  );
}
