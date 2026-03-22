"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Bookmark } from "lucide-react";

const tabs = [
  { href: "/", label: "문제풀이", icon: BookOpen },
  { href: "/bookmarks", label: "북마크", icon: Bookmark },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 flex">
      {tabs.map(({ href, label, icon: Icon }) => {
        const isActive =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-xs font-medium transition-colors ${
              isActive ? "text-slate-800" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Icon className={`w-5 h-5 ${isActive ? "stroke-slate-800" : ""}`} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
