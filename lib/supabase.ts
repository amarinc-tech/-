import { createClient } from '@supabase/supabase-js';

// Browser-side Supabase client used by the shop, sign-in, and admin pages.
// Configure these values in Vercel Project Settings > Environment Variables.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Keep customer sessions on this device so returning customers do not need
    // to sign in again on every visit. Sign out explicitly to end the session.
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
