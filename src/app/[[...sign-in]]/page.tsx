import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getCurrentUserContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const ctx = await getCurrentUserContext();
  if (ctx) {
    redirect(`/${ctx.role.toLowerCase()}`);
  }
  return <LoginForm />;
}
