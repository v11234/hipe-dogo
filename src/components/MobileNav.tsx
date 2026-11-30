"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Menu as MenuIcon, X } from "lucide-react";
import { Role } from "@prisma/client";
import { Button } from "@/components/ui/button";
import Menu from "@/components/Menu";

export function MobileNav({ role }: { role: Role }) {
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const drawer =
    open && mounted
      ? createPortal(
          <div className="fixed inset-0 z-[100] flex h-[100dvh] w-screen lg:hidden">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r bg-card shadow-2xl">
              <div className="flex h-16 shrink-0 items-center justify-between border-b px-4">
                <div className="overflow-hidden rounded-md bg-white px-1.5 py-1 shadow-sm ring-1 ring-border">
                  <Image
                    src="/hipe-logo.jpg"
                    alt="HIPE — The Career Builder"
                    width={120}
                    height={34}
                    className="h-8 w-auto object-contain"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setOpen(false)}
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-4">
                <Menu role={role} onNavigate={() => setOpen(false)} />
              </div>
            </aside>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
      >
        <MenuIcon className="h-5 w-5" />
      </Button>
      {drawer}
    </>
  );
}
