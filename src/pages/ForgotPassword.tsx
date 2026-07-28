import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { forgotPasswordSchema, ForgotPasswordFormValues } from "../lib/validation";
import { authApi, ApiError } from "../lib/api";
import { AuthShell, Field, inputClass, Spinner } from "./SignUp";

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: ForgotPasswordFormValues) {
    try {
      await authApi.forgotPassword(values.email);
      setSent(true);
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  }

  if (sent) {
    return (
      <AuthShell title="Check your inbox">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          If that email is registered, a password reset link is on its way.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password" subtitle="We'll email you a reset link">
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
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {isSubmitting && <Spinner />}
          Send reset link
        </button>
      </form>
    </AuthShell>
  );
}
