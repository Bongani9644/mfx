// Public Supabase connection details. The publishable key is designed to be exposed
// in the browser; all data is protected by row level security in the database.
// Environment variables override these (e.g. for a staging project).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://wigtptdocanlgkjwuyhx.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_hqKvvvDXs9mvApeMhDuBPQ_PCGZVerr";
