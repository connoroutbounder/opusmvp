<template>
  <div class="layout-wrapper">
    <!-- Sidebar -->
    <div class="layout-sidebar">
      <div class="sidebar-header">
        <h2 class="text-xl font-bold text-primary">🏢 Outbounder AI</h2>
        
        <!-- Workspace Selector -->
        <Dropdown 
          v-if="workspaceStore.workspaces.length > 0"
          v-model="workspaceStore.currentWorkspace" 
          :options="workspaceStore.workspaces" 
          optionLabel="name"
          placeholder="Select Workspace"
          class="w-full mt-3"
          @change="onWorkspaceChange"
        />
      </div>

      <!-- Navigation Menu -->
      <Menu :model="menuItems" class="sidebar-menu" />
    </div>

    <!-- Main Content -->
    <div class="layout-main">
      <!-- Top Bar -->
      <div class="layout-topbar">
        <div class="topbar-left">
          <Button 
            icon="pi pi-bars" 
            class="p-button-text"
            @click="sidebarVisible = !sidebarVisible"
          />
          <h3 v-if="workspaceStore.currentWorkspace" class="ml-3 my-0">
            {{ workspaceStore.currentWorkspace.name }}
          </h3>
        </div>

        <div class="topbar-right">
          <!-- User Menu -->
          <Button 
            :label="authStore.profile?.full_name || 'User'"
            icon="pi pi-user"
            class="p-button-text"
            @click="toggleUserMenu"
            aria-haspopup="true"
            aria-controls="user-menu"
          />
          
          <Menu 
            ref="userMenu"
            id="user-menu"
            :model="userMenuItems"
            :popup="true"
          />
        </div>
      </div>

      <!-- Page Content -->
      <div class="layout-content">
        <router-view />
      </div>
    </div>

    <!-- Mobile Sidebar Overlay -->
    <Sidebar 
      v-model:visible="sidebarVisible" 
      class="layout-sidebar-mobile"
    >
      <div class="sidebar-header">
        <h2 class="text-xl font-bold text-primary">🏢 Outbounder AI</h2>
      </div>
      <Menu :model="menuItems" class="sidebar-menu" />
    </Sidebar>

    <!-- Create Workspace Dialog -->
    <Dialog 
      v-model:visible="showCreateWorkspace" 
      header="Create New Workspace" 
      :style="{ width: '450px' }"
    >
      <div class="field">
        <label for="workspaceName">Workspace Name</label>
        <InputText 
          id="workspaceName"
          v-model="newWorkspaceName"
          placeholder="Enter workspace name"
          class="w-full"
        />
      </div>

      <div class="field">
        <label for="workspaceDomain">Company Domain (Optional)</label>
        <InputText 
          id="workspaceDomain"
          v-model="newWorkspaceDomain"
          placeholder="company.com"
          class="w-full"
        />
      </div>

      <template #footer>
        <Button 
          label="Cancel" 
          icon="pi pi-times" 
          class="p-button-text"
          @click="showCreateWorkspace = false"
        />
        <Button 
          label="Create" 
          icon="pi pi-check"
          @click="createWorkspace"
          :loading="creatingWorkspace"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '@/stores/auth'
import { useWorkspaceStore } from '@/stores/workspace'

import Menu from 'primevue/menu'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'
import Sidebar from 'primevue/sidebar'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const workspaceStore = useWorkspaceStore()

// UI State
const sidebarVisible = ref(false)
const userMenu = ref()
const showCreateWorkspace = ref(false)
const newWorkspaceName = ref('')
const newWorkspaceDomain = ref('')
const creatingWorkspace = ref(false)

// Menu Items
const menuItems = computed(() => [
  {
    label: 'Dashboard',
    icon: 'pi pi-home',
    command: () => router.push('/dashboard')
  },
  {
    label: 'Companies',
    icon: 'pi pi-building',
    command: () => router.push('/companies')
  },
  {
    label: 'People',
    icon: 'pi pi-users',
    command: () => router.push('/people')
  },
  {
    label: 'Knowledge Base',
    icon: 'pi pi-book',
    command: () => router.push('/knowledge')
  },
  { separator: true },
  {
    label: 'Team',
    icon: 'pi pi-user-plus',
    command: () => router.push('/team')
  },
  {
    label: 'Settings',
    icon: 'pi pi-cog',
    command: () => router.push('/settings')
  },
  { separator: true },
  {
    label: 'Create Workspace',
    icon: 'pi pi-plus',
    command: () => showCreateWorkspace.value = true
  }
])

const userMenuItems = ref([
  {
    label: 'Profile',
    icon: 'pi pi-user',
    command: () => router.push('/profile')
  },
  {
    label: 'Account Settings',
    icon: 'pi pi-cog',
    command: () => router.push('/settings/account')
  },
  { separator: true },
  {
    label: 'Sign Out',
    icon: 'pi pi-sign-out',
    command: () => handleSignOut()
  }
])

onMounted(async () => {
  if (authStore.isAuthenticated) {
    await workspaceStore.fetchWorkspaces()
  }
})

function toggleUserMenu(event: Event) {
  userMenu.value.toggle(event)
}

function onWorkspaceChange() {
  if (workspaceStore.currentWorkspace) {
    workspaceStore.selectWorkspace(workspaceStore.currentWorkspace.id)
  }
}

async function createWorkspace() {
  if (!newWorkspaceName.value.trim()) {
    toast.add({
      severity: 'warn',
      summary: 'Validation Error',
      detail: 'Workspace name is required',
      life: 3000
    })
    return
  }

  creatingWorkspace.value = true

  try {
    await workspaceStore.createWorkspace(
      newWorkspaceName.value.trim(),
      newWorkspaceDomain.value.trim() || undefined
    )

    toast.add({
      severity: 'success',
      summary: 'Workspace Created',
      detail: `${newWorkspaceName.value} workspace created successfully`,
      life: 3000
    })

    showCreateWorkspace.value = false
    newWorkspaceName.value = ''
    newWorkspaceDomain.value = ''
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Creation Failed',
      detail: error.message,
      life: 5000
    })
  } finally {
    creatingWorkspace.value = false
  }
}

async function handleSignOut() {
  try {
    await authStore.signOut()
    router.push('/auth/login')
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Sign Out Failed',
      detail: error.message,
      life: 3000
    })
  }
}
</script>

<style scoped>
.layout-wrapper {
  display: flex;
  height: 100vh;
}

.layout-sidebar {
  width: 280px;
  background: var(--surface-section);
  border-right: 1px solid var(--surface-border);
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 1.5rem;
  border-bottom: 1px solid var(--surface-border);
}

.sidebar-menu {
  flex: 1;
  border: none;
  width: 100%;
}

.layout-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.layout-topbar {
  height: 60px;
  background: var(--surface-card);
  border-bottom: 1px solid var(--surface-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
}

.topbar-left {
  display: flex;
  align-items: center;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.layout-content {
  flex: 1;
  overflow: auto;
  padding: 1.5rem;
}

.layout-sidebar-mobile {
  width: 280px;
}

.field {
  margin-bottom: 1rem;
}

.field label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

@media (max-width: 768px) {
  .layout-sidebar {
    display: none;
  }
}
</style>
