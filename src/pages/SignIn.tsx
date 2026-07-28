import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { signInSchema, SignInFormValues } from "../lib/validation";
import { authApi, ApiError } from "../lib/api";
import { AuthShell, Field, inputClass, Spinner } from "./SignUp";

export default function SignIn() {
  const navigate = useNavigate();
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    mode: "onChange",
    defaultValues: { rememberMe: true },
  });

  async function onSubmit(values: SignInFormValues) {
    setUnverifiedEmail(null);
    try {
      const result = await authApi.signIn(values);

      // remember_me decides sessionStorage (tab-only) vs localStorage (persistent).
      const storage = values.rememberMe ? localStorage : sessionStorage;
      storage.setItem("access_token", result.access_token);
      storage.setItem("refresh_token", result.refresh_token);
      storage.setItem("user", JSON.stringify(result.user));

      toast.success(`Welcome back, ${result.user.full_name ?? result.user.email}`);
      // Role-based routing happens after we fetch workspace membership —
      // wired up in the onboarding/routing phase, not phase 1-2.
      navigate("/dashboard");
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 403) {
        setUnverifiedEmail(values.email);
      }
      toast.error(err.message);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your workspace">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Email" error={errors.email?.message}>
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
            autoComplete="current-password"
          />
        </Field>

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <input type="checkbox" {...register("rememberMe")} className="rounded" />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-brand-600 hover:underline">
            Forgot password?
          </Link>
        </div>

        {unverifiedEmail && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
            Your email isn't verified yet.{" "}
            <button
              type="button"
              className="font-medium underline"
              onClick={async () => {
                await authApi.resendVerification(unverifiedEmail);
                toast.success("Verification email resent");
              }}
            >
              Resend verification email
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>

        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          Don't have an account?{" "}
          <Link to="/signup" className="text-brand-600 hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
