"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useNeedsTutorial } from "@/components/onboarding/cardTutorial";
import Spinner from "@/components/ui/Spinner";
import BuyRow from "@/components/BuyRow";
import TabBar from "@/components/TabBar";
import { useAppData } from "@/lib/data/store";
import { SignedOutError } from "@/lib/data/types";

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  // Shared cache — the screens below use the same copy, so this costs no request.
  const { profile, error } = useAppData();

  const pathname = usePathname();
  const needsTutorial = useNeedsTutorial(pathname === "/missions" ? profile?.id : undefined);
  const onboarding = profile && (!profile.onboarding_completed || needsTutorial);
  useEffect(() => {
    if (onboarding) router.replace("/onboarding");
  }, [onboarding, router]);

  useEffect(() => {
    // Only a lost sign-in goes to /welcome. Any other load error (offline,
    // a timeout) leaves him where he is; screens offer a retry.
    if (error instanceof SignedOutError) router.replace("/welcome");
  }, [error, router]);

  if (onboarding || (!error && !profile)) {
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
