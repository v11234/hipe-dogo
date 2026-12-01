"use client";

import * as React from "react";
import Image from "next/image";
import { useSignIn, useUser } from "@clerk/nextjs";
import { Loader2, Eye, EyeOff, ShieldCheck, KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { normalizeRole } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginStep =
  | "credentials"
  | "verify_code"
  | "forgot_email"
  | "forgot_verify"
  | "forgot_new_password";

export default function LoginForm() {
  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();

  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [code, setCode] = React.useState("");
  const [step, setStep] = React.useState<LoginStep>("credentials");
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

  const resetToLogin = () => {
    setStep("credentials");
    setCode("");
    setNewPassword("");
    setConfirmPassword("");
    setError(null);
    setInfo(null);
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

  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) return;
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const { error: createErr } = await signIn.create({
        identifier: identifier.trim(),
      });
      if (createErr) {
        setError(
          createErr.longMessage ||
            createErr.message ||
            "Account not found. Check your email or username."
        );
        return;
      }
      const { error: sendErr } = await signIn.resetPasswordEmailCode.sendCode();
      if (sendErr) {
        setError(
          sendErr.longMessage ||
            sendErr.message ||
            "Could not send password reset code."
        );
        return;
      }
      setCode("");
      setStep("forgot_verify");
      setInfo("We sent a 6-digit password reset code to your email.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to send password reset code."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) return;
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const { error: verifyErr } = await signIn.resetPasswordEmailCode.verifyCode({
        code: code.trim(),
      });
      if (verifyErr) {
        setError(
          verifyErr.longMessage ||
            verifyErr.message ||
            "Invalid or expired reset code."
        );
        return;
      }
      setStep("forgot_new_password");
      setInfo("Code verified. Choose your new password below.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Code verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) return;
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const { error: submitErr } =
        await signIn.resetPasswordEmailCode.submitPassword({
          password: newPassword,
        });
      if (submitErr) {
        setError(
          submitErr.longMessage ||
            submitErr.message ||
            "Could not update password. Try a stronger password."
        );
        return;
      }
      if (signIn.status === "complete") {
        await finishSignIn();
      } else {
        setInfo("Password updated! Please sign in with your new password.");
        resetToLogin();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!signIn) return;
    setError(null);
    setInfo(null);
    const { error: sendErr } =
      step === "forgot_verify"
        ? await signIn.resetPasswordEmailCode.sendCode()
        : await signIn.mfa.sendEmailCode();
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

        {step === "credentials" && (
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
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfo(null);
                    setStep("forgot_email");
                  }}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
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
        )}

        {step === "verify_code" && (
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
                onClick={resetToLogin}
                className="text-muted-foreground hover:text-foreground"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {step === "forgot_email" && (
          <form onSubmit={handleSendResetCode} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <KeyRound className="h-4 w-4 text-primary" />
              Reset Your Password
            </div>
            <p className="text-xs text-muted-foreground">
              Enter your university email or username and we&apos;ll send a 6-digit reset code.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="reset-identifier">Email or Username</Label>
              <Input
                id="reset-identifier"
                type="text"
                required
                placeholder="e.g. vanettijunior@gmail.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isBusy}>
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending code...
                </>
              ) : (
                "Send Reset Code"
              )}
            </Button>
            <div className="text-center">
              <button
                type="button"
                onClick={resetToLogin}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {step === "forgot_verify" && (
          <form onSubmit={handleVerifyResetCode} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <KeyRound className="h-4 w-4 text-primary" />
              Enter Reset Code
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reset-code">6-Digit Code</Label>
              <Input
                id="reset-code"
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
                "Verify Code"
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
                onClick={resetToLogin}
                className="text-muted-foreground hover:text-foreground"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {step === "forgot_new_password" && (
          <form onSubmit={handleSubmitNewPassword} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <KeyRound className="h-4 w-4 text-primary" />
              Set New Password
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show passwords
            </label>
            <Button type="submit" className="w-full" disabled={isBusy}>
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating password...
                </>
              ) : (
                "Reset Password & Sign In"
              )}
            </Button>
          </form>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        HIPE University Management System &middot; Authorized Personnel &amp; Students Only
      </p>
    </div>
  );
}
