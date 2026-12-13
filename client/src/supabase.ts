import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && publishableKey);
export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  publishableKey || "placeholder-anon-key",
);
