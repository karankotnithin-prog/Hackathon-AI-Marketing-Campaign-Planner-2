const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

export class ApiError extends Error {
  status: number;
  errors?: string[];
  constructor(message: string, status: number, errors?: string[]) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(path: string, body?: unknown, method: "GET" | "POST" | "PUT" = "POST"): Promise<T> {
  const token = localStorage.getItem("access_token") ?? sessionStorage.getItem("access_token");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const options: RequestInit = {
    method,
    headers,
  };
  if (body !== undefined && (method === "POST" || method === "PUT")) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, options);
  const json = await res.json();
  if (!res.ok || json.ok === false) {
    throw new ApiError(json.error ?? "Something went wrong", res.status, json.errors);
  }
  return json.data as T;
}


export interface Workspace {
  id: string;
  name: string;
  industry: string;
  role: "owner" | "editor" | "viewer";
  owner_id: string;
  brand_info_json?: any;
  benchmark_data_json?: any;
}

export const workspacesApi = {
  list: () => request<Workspace[]>("/workspaces", undefined, "GET"),
  create: (payload: { name: string; industry: string }) =>
    request<Workspace>("/workspaces", payload, "POST"),
};


export const authApi = {
  checkEmail: (email: string) =>
    request<{ available: boolean }>("/auth/check-email", { email }),

  signUp: (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) =>
    request<{ user_id: string; email: string; email_confirmed: boolean }>("/auth/signup", {
      full_name: payload.fullName,
      email: payload.email,
      password: payload.password,
      confirm_password: payload.confirmPassword,
    }),

  resendVerification: (email: string) =>
    request<null>("/auth/resend-verification", { email }),

  signIn: (payload: { email: string; password: string; rememberMe: boolean }) =>
    request<{
      access_token: string;
      refresh_token: string;
      remember_me: boolean;
      user: { id: string; email: string; full_name: string | null };
    }>("/auth/signin", {
      email: payload.email,
      password: payload.password,
      remember_me: payload.rememberMe,
    }),

  forgotPassword: (email: string) => request<null>("/auth/forgot-password", { email }),

  resetPassword: (payload: {
    accessToken: string;
    newPassword: string;
    confirmNewPassword: string;
  }) =>
    request<null>("/auth/reset-password", {
      access_token: payload.accessToken,
      new_password: payload.newPassword,
      confirm_new_password: payload.confirmNewPassword,
    }),
};

export interface Campaign {
  id: string;
  workspace_id: string;
  product_description: string;
  goal: string;
  budget_total: number;
  start_date: string;
  end_date: string;
  platforms_json: string[];
  status: string;
  created_by: string;
  created_at: string;
}

export const campaignsApi = {
  list: (workspaceId: string) =>
    request<Campaign[]>(`/campaigns?workspace_id=${workspaceId}`, undefined, "GET"),
  create: (payload: {
    workspace_id: string;
    product_description: string;
    goal: string;
    budget_total: number;
    start_date: string;
    end_date: string;
    platforms_json: string[];
    status: string;
  }) => request<Campaign>("/campaigns", payload, "POST"),
  updateBrand: (
    workspaceId: string,
    payload: {
      industry?: string;
      brand_info_json?: any;
      benchmark_data_json?: any;
    }
  ) => request<Workspace>(`/workspaces/${workspaceId}/brand`, payload, "PUT"),
};

