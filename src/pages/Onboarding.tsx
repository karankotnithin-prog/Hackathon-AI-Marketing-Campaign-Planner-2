import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { workspaceSchema, WorkspaceFormValues } from "../lib/validation";
import { workspacesApi, ApiError } from "../lib/api";
import { AuthShell, Field, inputClass, Spinner } from "./SignUp";

export default function Onboarding() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WorkspaceFormValues>({
    resolver: zodResolver(workspaceSchema),
    mode: "onChange",
  });

  async function onSubmit(values: WorkspaceFormValues) {
    try {
      const workspace = await workspacesApi.create(values);
      toast.success(`Workspace "${workspace.name}" created successfully!`);
      navigate("/dashboard");
    } catch (e) {
      const err = e as ApiError;
      toast.error(err.message || "Failed to create workspace. Please try again.");
    }
  }

  return (
    <AuthShell
      title="Set up your workspace"
      subtitle="Create your workspace to start planning campaigns with AI"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Field label="Workspace Name" error={errors.name?.message}>
          <input
            {...register("name")}
            className={inputClass(!!errors.name)}
            placeholder="e.g. Acme Marketing, Personal Space"
            autoComplete="off"
          />
        </Field>

        <Field label="Industry / Niche" error={errors.industry?.message}>
          <input
            {...register("industry")}
            className={inputClass(!!errors.industry)}
            placeholder="e.g. SaaS, E-commerce, Retail, Tech"
            autoComplete="off"
          />
        </Field>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Creating workspace…" : "Get Started"}
        </button>
      </form>
    </AuthShell>
  );
}
