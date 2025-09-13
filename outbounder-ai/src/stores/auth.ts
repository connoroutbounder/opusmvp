import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { ref, computed } from 'vue'
import type { User, Session } from '@supabase/supabase-js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const session = ref<Session | null>(null)
  const profile = ref<any>(null)
  const loading = ref(true)

  const isAuthenticated = computed(() => !!user.value)
  const isSuperAdmin = computed(() => profile.value?.is_super_admin || false)

  async function initialize() {
    loading.value = true
    
    // Get initial session
    const { data: { session: currentSession } } = await supabase.auth.getSession()
    
    if (currentSession) {
      session.value = currentSession
      user.value = currentSession.user
      await fetchProfile()
    }

    // Listen for auth changes
    supabase.auth.onAuthStateChange(async (event, newSession) => {
      session.value = newSession
      user.value = newSession?.user || null
      
      if (newSession?.user) {
        await fetchProfile()
      } else {
        profile.value = null
      }
    })

    loading.value = false
  }

  async function fetchProfile() {
    if (!user.value) return

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.value.id)
      .single()

    if (!error && data) {
      profile.value = data
    } else if (error && error.code === 'PGRST116') {
      // Profile doesn't exist, create it
      await createProfile()
    }
  }

  async function createProfile() {
    if (!user.value) return

    const { error } = await supabase
      .from('profiles')
      .insert({
        id: user.value.id,
        email: user.value.email!,
        full_name: user.value.user_metadata?.full_name || user.value.email!.split('@')[0],
      })

    if (!error) {
      await fetchProfile()
    }
  }

  async function signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) throw error
    return data
  }

  async function signUp(email: string, password: string, fullName: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName }
      }
    })

    if (error) throw error
    return data
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    
    user.value = null
    session.value = null
    profile.value = null
  }

  async function resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    if (error) throw error
  }

  return {
    user,
    session,
    profile,
    loading,
    isAuthenticated,
    isSuperAdmin,
    initialize,
    signIn,
    signUp,
    signOut,
    resetPassword,
  }
})
