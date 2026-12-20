"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLogout } from "@/components/dashboard/logout-provider";

export function ProfileMenu() {
  const { requestLogout } = useLogout();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function logout() {
    setOpen(false);
    requestLogout();
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-xl border border-border bg-white py-1.5 pr-3 pl-1.5 transition hover:bg-surface"
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-white">
          SA
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-xs font-semibold text-navy">Super Admin</span>
          <span className="block text-[11px] text-muted">admin@workvale.local</span>
        </span>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute top-[calc(100%+8px)] right-0 z-50 w-48 overflow-hidden rounded-xl border border-border bg-white py-1.5 shadow-[0_16px_40px_rgba(5,28,61,0.14)]"
        >
          <div className="border-b border-border px-3 py-2 sm:hidden">
            <p className="text-xs font-semibold text-navy">Super Admin</p>
            <p className="text-[11px] text-muted">admin@workvale.local</p>
          </div>
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-3 py-2.5 text-sm font-medium text-navy transition hover:bg-surface"
          >
            Profile
          </Link>
          <Link
            href="/help"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-3 py-2.5 text-sm font-medium text-navy transition hover:bg-surface"
          >
            Help Center
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            className="block w-full px-3 py-2.5 text-left text-sm font-medium text-danger transition hover:bg-[#fdecee]"
          >
            Log out
          </button>
        </div>
      ) : null}
    </div>
  );
}
