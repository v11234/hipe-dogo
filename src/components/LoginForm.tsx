"use client";

import * as React from "react";
import Image from "next/image";
import { useSignIn, useUser } from "@clerk/nextjs";
import { Loader2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { normalizeRole } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginForm() {
  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();

  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [code, setCode] = React.useState("");
  const [step, setStep] = React.useState<"credentials" | "verify_code">("credentials");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const role = normalizeRole(user?.publicMetadata?.role);

  React.useEffect(() => {
    if (!userLoaded || !isSignedIn) return;
    if (role) {
      router.replace(`/${role}`);
    }
  }, [userLoaded, isSignedIn, role, router]);

  const finishSignIn = async () => {
    if (!signIn) return;
    const { error: finalizeError } = await signIn.finalize();
    if (finalizeError) {
      setError(
        finalizeError.longMessage ||
          finalizeError.message ||
          "Could not complete sign-in session."
      );
      return;
    }
    window.location.href = "/";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) {
      setError("Authentication client is still loading. Please try again.");
      return;
    }

    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const { error: signInError } = await signIn.password({
        identifier: identifier.trim(),
        password,
      });

      if (signInError) {
        setError(
          signInError.longMessage ||
            signInError.message ||
            "Invalid username/email or password."
        );
        return;
      }

      if (signIn.status === "complete") {
        await finishSignIn();
        return;
      }

      if (
        signIn.status === "needs_client_trust" ||
        signIn.status === "needs_second_factor"
      ) {
        const { error: sendErr } = await signIn.mfa.sendEmailCode();
        if (sendErr) {
          setError(
            sendErr.longMessage ||
              sendErr.message ||
              "Could not send verification code to your email."
          );
          return;
        }
        setStep("verify_code");
        setInfo("We sent a 6-digit verification code to your email address.");
        return;
      }

      setError(
        `Sign-in requires additional verification (${signIn.status}). Please contact the Administrator.`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid username/email or password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) return;
    setError(null);
    setSubmitting(true);
    try {
      const { error: verifyErr } = await signIn.mfa.verifyEmailCode({
        code: code.trim(),
      });
      if (verifyErr) {
        setError(
          verifyErr.longMessage ||
            verifyErr.message ||
            "Invalid or expired verification code."
        );
        return;
      }
      if (signIn.status === "complete") {
        await finishSignIn();
      } else {
        setError(`Verification incomplete (${signIn.status}). Please try again.`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!signIn) return;
    setError(null);
    setInfo(null);
    const { error: sendErr } = await signIn.mfa.sendEmailCode();
    if (sendErr) {
      setError(sendErr.longMessage || sendErr.message || "Failed to resend code.");
    } else {
      setInfo("A new verification code has been sent to your email.");
    }
  };

  const isBusy = submitting || fetchStatus === "fetching";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-50/70 via-background to-amber-50/50 p-4 dark:from-emerald-950/40 dark:via-background dark:to-amber-950/20">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 overflow-hidden rounded-xl bg-white px-4 py-2.5 shadow-sm ring-1 ring-border">
            <Image
              src="/hipe-logo.jpg"
              alt="HIPE — The Career Builder"
              width={210}
              height={64}
              className="h-14 w-auto object-contain"
              priority
            />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            HIPE University Portal
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            The Career Builder &middot; Le Bâtisseur des Carrières
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        {info && (
          <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            {info}
          </div>
        )}

        {userLoaded && isSignedIn && !role && (
          <div className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            Signed in, but no university role is assigned to your account in Clerk{" "}
            <code>publicMetadata</code>. Contact an Administrator.
          </div>
        )}

        {step === "credentials" ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="identifier">Email or Username</Label>
              <Input
                id="identifier"
                type="text"
                autoComplete="username"
                required
                placeholder="e.g. vanettijunior@gmail.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isBusy}>
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Verify New Device
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="code">6-Digit Email Verification Code</Label>
              <Input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                placeholder="Enter 6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" disabled={isBusy}>
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify & Continue"
              )}
            </Button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleResend}
                className="text-primary hover:underline"
              >
                Resend code
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("credentials");
                  setCode("");
                  setError(null);
                  setInfo(null);
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        HIPE University Management System &middot; Authorized Personnel &amp; Students Only
      </p>
    </div>
  );
}
