import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

const isPlaceholder =
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes("YOUR_PROJECT") ||
  supabaseAnonKey === "your-anon-key";

if (isPlaceholder) {
  console.warn(
    "[supabaseClient] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not configured. " +
      "Edit client/.env with your real Supabase credentials from https://supabase.com. " +
      "Auth will not work until these are set."
  );
}

// Create the client regardless — pages use the backend API for auth, not this client directly.
// The client is exported for any direct Supabase calls added in later phases.
export const supabase = createClient(
  isPlaceholder ? "https://placeholder.supabase.co" : supabaseUrl,
  isPlaceholder ? "placeholder-anon-key" : supabaseAnonKey
);
