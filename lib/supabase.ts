import { createClient } from '@supabase/supabase-js';

// Browser-side Supabase client. Keep sessions in persistent browser storage
// so customers remain signed in across page reloads and browser restarts.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'irchad-egg-shop-auth-v1',
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
});
