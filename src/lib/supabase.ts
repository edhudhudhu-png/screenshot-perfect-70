import { createClient } from '@supabase/supabase-js';

// Publishable keys are designed for browser use; authorization is enforced by database RLS.
// Environment variables may override these defaults for preview or alternate environments.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://dwtndzxbfjtrfwfgwmyy.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  || import.meta.env.VITE_SUPABASE_ANON_KEY
  || 'sb_publishable_iLJdEM5ET9EqZBoU7_5uFA_Cb60NGLX';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
