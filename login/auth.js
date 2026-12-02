// Shared Supabase client for the hub. The publishable key is safe to ship in the browser;
// access is enforced by row-level security and the sign-up allowlist in the database.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://dzkfhithvdfgkoxqeaap.supabase.co";
export const SUPABASE_KEY = "sb_publishable_17MlRUC3qUpjC2uw_RJVtA_V55niUEq";
export const REDIRECT = "https://jorj2026.github.io/start/login/";

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export const getUser = async () => (await sb.auth.getUser()).data.user;
