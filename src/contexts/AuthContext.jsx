import React, { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext({
  user: null,
  profile: null,
  loading: true,
  signUp: async () => {},
  signIn: async () => {},
  signOut: async () => {},
  refreshProfile: async () => {},
})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // PGRST116 adalah error "no rows returned", yang bisa terjadi saat database trigger
          // sedang berjalan / delay sesaat setelah pendaftaran pengguna baru.
          console.log('Profil belum terbuat di database, mencoba kembali...')
          return null
        }
        throw error
      }
      return data
    } catch (error) {
      console.error('Error fetching profile:', error.message)
      return null
    }
  }

  useEffect(() => {
    let isMounted = true

    // Cek sesi aktif saat pertama kali load
    const checkInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!isMounted) return

        const currentUser = session?.user ?? null
        setUser(currentUser)

        if (currentUser) {
          const userProfile = await fetchProfile(currentUser.id)
          if (isMounted) setProfile(userProfile)
        }
      } catch (error) {
        console.error('Initial session check error:', error)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    checkInitialSession()

    // Dengarkan perubahan status otentikasi (login, logout, sign up, token refresh, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return
        
        const currentUser = session?.user ?? null
        setUser(currentUser)

        if (currentUser) {
          setLoading(true)
          // Beri waktu jeda sedikit atau coba ambil profil
          let userProfile = await fetchProfile(currentUser.id)
          
          // Retry logic jika profil belum terbuat oleh database trigger
          if (!userProfile) {
            await new Promise(resolve => setTimeout(resolve, 1500))
            userProfile = await fetchProfile(currentUser.id)
          }

          if (isMounted) {
            setProfile(userProfile)
            setLoading(false)
          }
        } else {
          if (isMounted) {
            setProfile(null)
            setLoading(false)
          }
        }
      }
    )

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Fungsi untuk registrasi tenant baru
  const signUp = async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // user_metadata akan digunakan oleh database trigger untuk mengisi profiles.full_name
        data: {
          full_name: fullName,
        },
      },
    })
    if (error) throw error
    return data
  }

  // Fungsi untuk masuk (sign in)
  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
    return data
  }

  // Fungsi untuk keluar (sign out)
  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  const handleRefreshProfile = async () => {
    if (!user) return
    const userProfile = await fetchProfile(user.id)
    setProfile(userProfile)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        refreshProfile: handleRefreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
