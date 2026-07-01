import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('your-project-id')) {
  console.warn(
    'Supabase URL atau Anon Key belum dikonfigurasi dengan benar di .env.local.\n' +
    'Silakan buat file .env.local dengan kunci aktual dari proyek Supabase Anda.'
  )
}

// Inisialisasi client Supabase tunggal (singleton)
export const supabase = createClient(
  supabaseUrl || 'https://placeholder-project.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
)
