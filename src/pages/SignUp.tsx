import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { signUpSchema, SignUpFormValues } from "../lib/validation";
import { authApi, ApiError } from "../lib/api";
import { PasswordStrength } from "../components/PasswordStrength";

export default function SignUp() {
  const {
    register,
    handleSubmit,
    watch,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onChange",
  });

  const email = watch("email");
  const password = watch("password") ?? "";
  const [emailStatus, setEmailStatus] = useState<"idle" | "checking" | "taken" | "available">(
    "idle"
  );
  const [pendingVerification, setPendingVerification] = useState<string | null>(null);

  // Debounced "already registered" check against Supabase (via the backend).
  useEffect(() => {
    if (!email || errors.email) {
      setEmailStatus("idle");
      return;
    }
    setEmailStatus("checking");
    const handle = setTimeout(async () => {
      try {
        const { available } = await authApi.checkEmail(email);
        setEmailStatus(available ? "available" : "taken");
        if (!available) {
          setError("email", { message: "This email is already registered" });
        } else {
          clearErrors("email");
        }
      } catch {
        setEmailStatus("idle");
      }
    }, 500);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email]);

  async function onSubmit(values: SignUpFormValues) {
    try {
      const result = await authApi.signUp(values);
      setPendingVerification(result.email);
    } catch (e) {
      const err = e as ApiError;
      toast.error(err.message);
    }
  }

  if (pendingVerification) {
    return (
      <AuthShell title="Check your inbox">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          We sent a verification link to <strong>{pendingVerification}</strong>. Click it to
          activate your account, then come back and sign in.
        </p>
        <button
          className="mt-6 w-full rounded-lg border border-slate-300 dark:border-slate-700 py-2.5 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          onClick={async () => {
            try {
              await authApi.resendVerification(pendingVerification);
              toast.success("Verification email resent");
            } catch (e) {
              toast.error((e as ApiError).message);
            }
          }}
        >
          Resend verification email
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" subtitle="Start planning campaigns in minutes">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.fullName?.message}>
          <input
            {...register("fullName")}
            className={inputClass(!!errors.fullName)}
            placeholder="Ada Lovelace"
            autoComplete="name"
          />
        </Field>

        <Field
          label="Email"
          error={errors.email?.message}
          hint={
            emailStatus === "checking"
              ? "Checking availability…"
              : emailStatus === "available"
              ? "Email available"
              : undefined
          }
          hintTone={emailStatus === "available" ? "success" : "neutral"}
        >
          <input
            {...register("email")}
            type="email"
            className={inputClass(!!errors.email)}
            placeholder="you@company.com"
            autoComplete="email"
          />
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <input
            {...register("password")}
            type="password"
            className={inputClass(!!errors.password)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
          <PasswordStrength password={password} />
        </Field>

        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          <input
            {...register("confirmPassword")}
            type="password"
            className={inputClass(!!errors.confirmPassword)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
        </Field>

        <button
          type="submit"
          disabled={isSubmitting || emailStatus === "taken"}
          className="w-full rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}

// --- Shared small pieces kept local to this file's sibling auth pages ---

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  error,
  hint,
  hintTone = "neutral",
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  hintTone?: "neutral" | "success";
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <div className="mt-1">{children}</div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {!error && hint && (
        <p
          className={`mt-1 text-xs ${
            hintTone === "success" ? "text-green-600" : "text-slate-500"
          }`}
        >
          {hint}
        </p>
      )}
    </label>
  );
}

export function inputClass(hasError: boolean) {
  return `w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-950 outline-none transition focus:ring-2 ${
    hasError
      ? "border-red-400 focus:ring-red-200"
      : "border-slate-300 dark:border-slate-700 focus:ring-brand-200"
  }`;
}

export function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}
