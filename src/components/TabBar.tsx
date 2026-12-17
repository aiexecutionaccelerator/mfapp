"use client";

import { Layers, Library, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/missions", label: "Play", Icon: Layers },
  { href: "/collection", label: "Collection", Icon: Library },
  { href: "/progress", label: "Profile", Icon: UserRound },
];

export default function TabBar() {
  const path = usePathname();
  const current = path.startsWith("/log") || path === "/collection" ? "/collection"
    : path.startsWith("/missions") || path === "/activate" ? "/missions" : "/progress";
  return (
    <nav className="print-hide fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[430px] border-t border-white/10 bg-[#090b10]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl" aria-label="Main">
      {TABS.map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={current === href ? "page" : undefined}
          className={"relative flex min-h-[68px] flex-1 flex-col items-center justify-center gap-1 text-[12px] font-medium " +
            (current === href ? "text-gold-300" : "text-ink-1")}>
          {current === href && <span className="tab-active-bar absolute top-0 h-0.5 w-10 bg-gold-gradient" />}
          <Icon size={21} aria-hidden strokeWidth={1.65} />{label}
        </Link>
      ))}
    </nav>
  );
}
