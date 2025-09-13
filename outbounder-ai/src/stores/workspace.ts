import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { ref, computed } from 'vue'
import { useAuthStore } from './auth'

export const useWorkspaceStore = defineStore('workspace', () => {
  const authStore = useAuthStore()
  const workspaces = ref<any[]>([])
  const currentWorkspace = ref<any>(null)
  const members = ref<any[]>([])
  const loading = ref(false)

  const isWorkspaceAdmin = computed(() => {
    if (!currentWorkspace.value || !authStore.user) return false
    
    const member = members.value.find(
      m => m.user_id === authStore.user?.id
    )
    
    return member?.role === 'owner' || member?.role === 'admin'
  })

  async function fetchWorkspaces() {
    loading.value = true

    try {
      let query = supabase
        .from('workspaces')
        .select(`
          *,
          workspace_members!inner(*)
        `)

      // Super admins can see all workspaces
      if (!authStore.isSuperAdmin) {
        query = query.eq('workspace_members.user_id', authStore.user?.id)
      }

      const { data, error } = await query

      if (error) throw error
      
      workspaces.value = data || []
      
      // Set first workspace as current if none selected
      if (workspaces.value.length > 0 && !currentWorkspace.value) {
        await selectWorkspace(workspaces.value[0].id)
      }
    } finally {
      loading.value = false
    }
  }

  async function selectWorkspace(workspaceId: string) {
    const workspace = workspaces.value.find(w => w.id === workspaceId)
    if (workspace) {
      currentWorkspace.value = workspace
      await fetchMembers()
      
      // Store in localStorage for persistence
      localStorage.setItem('currentWorkspaceId', workspaceId)
    }
  }

  async function createWorkspace(name: string, domain?: string) {
    const { data: workspace, error: workspaceError } = await supabase
      .from('workspaces')
      .insert({ name, domain })
      .select()
      .single()

    if (workspaceError) throw workspaceError

    // Add creator as owner
    const { error: memberError } = await supabase
      .from('workspace_members')
      .insert({
        workspace_id: workspace.id,
        user_id: authStore.user?.id,
        role: 'owner'
      })

    if (memberError) throw memberError

    await fetchWorkspaces()
    return workspace
  }

  async function fetchMembers() {
    if (!currentWorkspace.value) return

    const { data, error } = await supabase
      .from('workspace_members')
      .select(`
        *,
        profiles:user_id(*)
      `)
      .eq('workspace_id', currentWorkspace.value.id)

    if (!error && data) {
      members.value = data
    }
  }

  async function inviteMember(email: string, role: string = 'member') {
    if (!currentWorkspace.value) return

    const { data, error } = await supabase
      .from('invitations')
      .insert({
        workspace_id: currentWorkspace.value.id,
        email,
        role,
        invited_by: authStore.user?.id
      })
      .select()
      .single()

    if (error) throw error

    // Send invitation email (implement with Supabase Edge Functions or external service)
    // await sendInvitationEmail(data)

    return data
  }

  return {
    workspaces,
    currentWorkspace,
    members,
    loading,
    isWorkspaceAdmin,
    fetchWorkspaces,
    selectWorkspace,
    createWorkspace,
    fetchMembers,
    inviteMember,
  }
})
