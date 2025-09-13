<template>
  <div class="team-container">
    <div class="flex justify-content-between align-items-center mb-4">
      <h2>👥 Team Management</h2>
      <div class="flex gap-2">
        <Button 
          label="Invite Member" 
          icon="pi pi-user-plus" 
          @click="showInviteDialog = true"
        />
      </div>
    </div>

    <div class="grid">
      <!-- Team Members -->
      <div class="col-12 lg:col-8">
        <Card>
          <template #title>Team Members</template>
          <template #content>
            <DataTable 
              :value="members" 
              :loading="loading"
              responsiveLayout="scroll"
            >
              <Column field="profile" header="Member">
                <template #body="{ data }">
                  <div class="flex align-items-center gap-3">
                    <Avatar 
                      :label="getInitials(data.profiles?.full_name)"
                      size="normal"
                      shape="circle"
                    />
                    <div>
                      <div class="font-medium">{{ data.profiles?.full_name || 'Unknown' }}</div>
                      <small class="text-surface-500">{{ data.profiles?.email }}</small>
                    </div>
                  </div>
                </template>
              </Column>

              <Column field="role" header="Role" sortable>
                <template #body="{ data }">
                  <Tag 
                    :value="data.role" 
                    :severity="getRoleSeverity(data.role)"
                  />
                </template>
              </Column>

              <Column field="joined_at" header="Joined" sortable>
                <template #body="{ data }">
                  {{ formatDate(data.joined_at) }}
                </template>
              </Column>

              <Column header="Actions" v-if="workspaceStore.isWorkspaceAdmin">
                <template #body="{ data }">
                  <div class="flex gap-1">
                    <Button 
                      icon="pi pi-pencil" 
                      class="p-button-text p-button-sm"
                      @click="editMember(data)"
                      v-tooltip="'Edit Role'"
                    />
                    <Button 
                      icon="pi pi-trash" 
                      class="p-button-text p-button-danger p-button-sm"
                      @click="confirmRemove(data)"
                      v-tooltip="'Remove Member'"
                      :disabled="data.role === 'owner'"
                    />
                  </div>
                </template>
              </Column>
            </DataTable>
          </template>
        </Card>
      </div>

      <!-- Pending Invitations & Stats -->
      <div class="col-12 lg:col-4">
        <Card class="mb-3">
          <template #title>Team Stats</template>
          <template #content>
            <div class="flex flex-column gap-3">
              <div class="flex justify-content-between">
                <span>Total Members</span>
                <Badge :value="stats.total" severity="info" />
              </div>
              <div class="flex justify-content-between">
                <span>Owners</span>
                <Badge :value="stats.owners" severity="success" />
              </div>
              <div class="flex justify-content-between">
                <span>Admins</span>
                <Badge :value="stats.admins" severity="warning" />
              </div>
              <div class="flex justify-content-between">
                <span>Members</span>
                <Badge :value="stats.members" />
              </div>
            </div>
          </template>
        </Card>

        <Card>
          <template #title>Pending Invitations</template>
          <template #content>
            <div v-if="invitations.length === 0" class="text-center p-3">
              <i class="pi pi-inbox text-4xl text-surface-300 mb-3"></i>
              <p class="text-surface-500">No pending invitations</p>
            </div>
            
            <div v-else class="flex flex-column gap-3">
              <div 
                v-for="invitation in invitations" 
                :key="invitation.id"
                class="flex justify-content-between align-items-center p-2 border-round surface-border border-1"
              >
                <div>
                  <div class="font-medium">{{ invitation.email }}</div>
                  <small class="text-surface-500">{{ invitation.role }}</small>
                </div>
                <Button 
                  icon="pi pi-times" 
                  class="p-button-text p-button-danger p-button-sm"
                  @click="cancelInvitation(invitation)"
                  v-tooltip="'Cancel Invitation'"
                />
              </div>
            </div>
          </template>
        </Card>
      </div>
    </div>

    <!-- Invite Member Dialog -->
    <Dialog 
      v-model:visible="showInviteDialog" 
      header="Invite Team Member" 
      :style="{ width: '450px' }"
    >
      <div class="field">
        <label for="email">Email Address</label>
        <InputText 
          id="email"
          v-model="newInvitation.email"
          type="email"
          placeholder="Enter email address"
          class="w-full"
        />
      </div>

      <div class="field">
        <label for="role">Role</label>
        <Dropdown 
          id="role"
          v-model="newInvitation.role"
          :options="roleOptions"
          optionLabel="label"
          optionValue="value"
          placeholder="Select role"
          class="w-full"
        />
        <small class="text-surface-600">
          {{ getRoleDescription(newInvitation.role) }}
        </small>
      </div>

      <template #footer>
        <Button 
          label="Cancel" 
          icon="pi pi-times" 
          class="p-button-text"
          @click="showInviteDialog = false"
        />
        <Button 
          label="Send Invitation" 
          icon="pi pi-send"
          @click="sendInvitation"
          :loading="inviting"
        />
      </template>
    </Dialog>

    <!-- Edit Member Dialog -->
    <Dialog 
      v-model:visible="showEditDialog" 
      header="Edit Member Role" 
      :style="{ width: '400px' }"
    >
      <div class="field">
        <label>Member</label>
        <div class="flex align-items-center gap-2 p-2 surface-100 border-round">
          <Avatar 
            :label="getInitials(selectedMember?.profiles?.full_name)"
            size="normal"
            shape="circle"
          />
          <div>
            <div class="font-medium">{{ selectedMember?.profiles?.full_name }}</div>
            <small class="text-surface-500">{{ selectedMember?.profiles?.email }}</small>
          </div>
        </div>
      </div>

      <div class="field">
        <label for="editRole">New Role</label>
        <Dropdown 
          id="editRole"
          v-model="editMemberRole"
          :options="roleOptions"
          optionLabel="label"
          optionValue="value"
          class="w-full"
        />
      </div>

      <template #footer>
        <Button 
          label="Cancel" 
          icon="pi pi-times" 
          class="p-button-text"
          @click="showEditDialog = false"
        />
        <Button 
          label="Update Role" 
          icon="pi pi-check"
          @click="updateMemberRole"
          :loading="updating"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'

import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Card from 'primevue/card'
import Badge from 'primevue/badge'
import Avatar from 'primevue/avatar'
import Tag from 'primevue/tag'
import Dropdown from 'primevue/dropdown'

import { supabase } from '@/lib/supabase'
import { useWorkspaceStore } from '@/stores/workspace'

const toast = useToast()
const confirm = useConfirm()
const workspaceStore = useWorkspaceStore()

const members = ref<any[]>([])
const invitations = ref<any[]>([])
const loading = ref(false)
const inviting = ref(false)
const updating = ref(false)
const showInviteDialog = ref(false)
const showEditDialog = ref(false)
const selectedMember = ref<any>(null)
const editMemberRole = ref('')

const newInvitation = ref({
  email: '',
  role: 'member'
})

const roleOptions = [
  { label: 'Member', value: 'member' },
  { label: 'Admin', value: 'admin' },
  { label: 'Owner', value: 'owner' }
]

const stats = computed(() => {
  const total = members.value.length
  const owners = members.value.filter(m => m.role === 'owner').length
  const admins = members.value.filter(m => m.role === 'admin').length
  const membersCount = members.value.filter(m => m.role === 'member').length

  return { total, owners, admins, members: membersCount }
})

onMounted(() => {
  loadMembers()
  loadInvitations()
})

async function loadMembers() {
  if (!workspaceStore.currentWorkspace) {
    // Demo data
    members.value = [
      {
        id: '1',
        role: 'owner',
        joined_at: new Date().toISOString(),
        profiles: {
          full_name: 'John Doe',
          email: 'john@example.com'
        }
      },
      {
        id: '2',
        role: 'admin',
        joined_at: new Date().toISOString(),
        profiles: {
          full_name: 'Jane Smith',
          email: 'jane@example.com'
        }
      }
    ]
    return
  }

  loading.value = true
  try {
    await workspaceStore.fetchMembers()
    members.value = workspaceStore.members
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message,
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

async function loadInvitations() {
  if (!workspaceStore.currentWorkspace) {
    invitations.value = []
    return
  }

  try {
    const { data, error } = await supabase
      .from('invitations')
      .select('*')
      .eq('workspace_id', workspaceStore.currentWorkspace.id)
      .eq('accepted', false)
      .gt('expires_at', new Date().toISOString())

    if (error) throw error
    invitations.value = data || []
  } catch (error: any) {
    console.log('Error loading invitations:', error.message)
  }
}

async function sendInvitation() {
  if (!newInvitation.value.email) {
    toast.add({
      severity: 'warn',
      summary: 'Validation Error',
      detail: 'Email is required',
      life: 3000
    })
    return
  }

  inviting.value = true
  try {
    if (workspaceStore.currentWorkspace) {
      await workspaceStore.inviteMember(
        newInvitation.value.email,
        newInvitation.value.role
      )
    }

    toast.add({
      severity: 'success',
      summary: 'Invitation Sent',
      detail: `Invitation sent to ${newInvitation.value.email}`,
      life: 3000
    })

    showInviteDialog.value = false
    newInvitation.value = { email: '', role: 'member' }
    loadInvitations()
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message,
      life: 3000
    })
  } finally {
    inviting.value = false
  }
}

function editMember(member: any) {
  selectedMember.value = member
  editMemberRole.value = member.role
  showEditDialog.value = true
}

async function updateMemberRole() {
  if (!selectedMember.value || !workspaceStore.currentWorkspace) return

  updating.value = true
  try {
    const { error } = await supabase
      .from('workspace_members')
      .update({ role: editMemberRole.value })
      .eq('id', selectedMember.value.id)

    if (error) throw error

    toast.add({
      severity: 'success',
      summary: 'Role Updated',
      detail: 'Member role updated successfully',
      life: 3000
    })

    showEditDialog.value = false
    loadMembers()
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message,
      life: 3000
    })
  } finally {
    updating.value = false
  }
}

function confirmRemove(member: any) {
  confirm.require({
    message: `Are you sure you want to remove ${member.profiles?.full_name} from the team?`,
    header: 'Remove Team Member',
    icon: 'pi pi-exclamation-triangle',
    accept: () => removeMember(member)
  })
}

async function removeMember(member: any) {
  try {
    if (workspaceStore.currentWorkspace) {
      const { error } = await supabase
        .from('workspace_members')
        .delete()
        .eq('id', member.id)

      if (error) throw error
    }

    toast.add({
      severity: 'success',
      summary: 'Member Removed',
      detail: 'Team member removed successfully',
      life: 3000
    })

    loadMembers()
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message,
      life: 3000
    })
  }
}

async function cancelInvitation(invitation: any) {
  try {
    const { error } = await supabase
      .from('invitations')
      .delete()
      .eq('id', invitation.id)

    if (error) throw error

    toast.add({
      severity: 'success',
      summary: 'Invitation Cancelled',
      detail: 'Invitation cancelled successfully',
      life: 3000
    })

    loadInvitations()
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message,
      life: 3000
    })
  }
}

function getInitials(name: string) {
  if (!name) return '?'
  return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase()
}

function getRoleSeverity(role: string) {
  switch(role) {
    case 'owner': return 'success'
    case 'admin': return 'warning'
    case 'member': return 'info'
    default: return 'secondary'
  }
}

function getRoleDescription(role: string) {
  switch(role) {
    case 'owner': return 'Full access to all workspace features and settings'
    case 'admin': return 'Can manage team members and workspace settings'
    case 'member': return 'Can access and contribute to workspace content'
    default: return ''
  }
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString()
}
</script>

<style scoped>
.team-container {
  max-width: 1200px;
  margin: 0 auto;
}

.field {
  margin-bottom: 1rem;
}

.field label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
}
</style>
