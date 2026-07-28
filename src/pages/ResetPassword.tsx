import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { resetPasswordSchema, ResetPasswordFormValues } from "../lib/validation";
import { authApi, ApiError } from "../lib/api";
import { AuthShell, Field, inputClass, Spinner } from "./SignUp";
import { PasswordStrength } from "../components/PasswordStrength";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    // Supabase's reset-password email links to /reset-password#access_token=...&type=recovery
    const params = new URLSearchParams(window.location.hash.replace("#", "?"));
    setAccessToken(params.get("access_token"));
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({ resolver: zodResolver(resetPasswordSchema) });

  const newPassword = watch("newPassword") ?? "";

  async function onSubmit(values: ResetPasswordFormValues) {
    if (!accessToken) {
      toast.error("This reset link is invalid or has expired.");
      return;
    }
    try {
      await authApi.resetPassword({
        accessToken,
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmNewPassword,
      });
      toast.success("Password updated. Please sign in.");
      navigate("/signin");
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  }

  if (!accessToken) {
    return (
      <AuthShell title="Invalid link">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This password reset link is invalid or has expired. Request a new one from the sign-in
          page.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="New password" error={errors.newPassword?.message}>
          <input
            {...register("newPassword")}
            type="password"
            className={inputClass(!!errors.newPassword)}
            autoComplete="new-password"
          />
          <PasswordStrength password={newPassword} />
        </Field>
        <Field label="Confirm new password" error={errors.confirmNewPassword?.message}>
          <input
            {...register("confirmNewPassword")}
            type="password"
            className={inputClass(!!errors.confirmNewPassword)}
            autoComplete="new-password"
          />
        </Field>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {isSubmitting && <Spinner />}
          Update password
        </button>
      </form>
    </AuthShell>
  );
}
