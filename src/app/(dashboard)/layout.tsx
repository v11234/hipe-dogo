import Link from "next/link";
import Image from "next/image";
import Menu from "@/components/Menu";
import Navbar from "@/components/Navbar";
import { getCurrentUserContext } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    redirect("/");
  }

  const roleHome = `/${ctx.role.toLowerCase()}`;

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      {/* Desktop Sidebar (fixed height, independent scroll) */}
      <aside className="hidden h-full w-64 shrink-0 border-r bg-card lg:flex lg:flex-col">
        <div className="flex h-16 shrink-0 items-center border-b px-4">
          <Link href={roleHome} className="flex items-center gap-2.5">
            <div className="overflow-hidden rounded-md bg-white px-1.5 py-1 shadow-sm ring-1 ring-border">
              <Image
                src="/hipe-logo.jpg"
                alt="HIPE — The Career Builder"
                width={132}
                height={38}
                className="h-9 w-auto object-contain"
                priority
              />
            </div>
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <Menu role={ctx.role} />
        </div>
      </aside>

      {/* Main Content Area (Navbar pinned at top, only main scrolls) */}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar ctx={ctx} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 md:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
