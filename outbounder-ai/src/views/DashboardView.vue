<template>
  <div class="dashboard">
    <!-- Welcome Section -->
    <div class="welcome-section mb-6">
      <h1 class="text-3xl font-bold mb-2">
        Welcome back, {{ authStore.profile?.full_name || 'User' }}! 👋
      </h1>
      <p class="text-surface-600">
        Here's what's happening in {{ workspaceStore.currentWorkspace?.name || 'your workspace' }}
      </p>
    </div>

    <!-- Stats Cards -->
    <div class="grid">
      <div class="col-12 md:col-6 lg:col-3">
        <Card class="stat-card">
          <template #content>
            <div class="flex justify-content-between align-items-center">
              <div>
                <div class="text-2xl font-bold text-primary">{{ stats.companies }}</div>
                <div class="text-surface-600">Companies</div>
              </div>
              <i class="pi pi-building text-3xl text-primary"></i>
            </div>
          </template>
        </Card>
      </div>

      <div class="col-12 md:col-6 lg:col-3">
        <Card class="stat-card">
          <template #content>
            <div class="flex justify-content-between align-items-center">
              <div>
                <div class="text-2xl font-bold text-green-500">{{ stats.people }}</div>
                <div class="text-surface-600">People</div>
              </div>
              <i class="pi pi-users text-3xl text-green-500"></i>
            </div>
          </template>
        </Card>
      </div>

      <div class="col-12 md:col-6 lg:col-3">
        <Card class="stat-card">
          <template #content>
            <div class="flex justify-content-between align-items-center">
              <div>
                <div class="text-2xl font-bold text-orange-500">{{ stats.knowledge }}</div>
                <div class="text-surface-600">Knowledge Items</div>
              </div>
              <i class="pi pi-book text-3xl text-orange-500"></i>
            </div>
          </template>
        </Card>
      </div>

      <div class="col-12 md:col-6 lg:col-3">
        <Card class="stat-card">
          <template #content>
            <div class="flex justify-content-between align-items-center">
              <div>
                <div class="text-2xl font-bold text-purple-500">{{ stats.research }}</div>
                <div class="text-surface-600">AI Research</div>
              </div>
              <i class="pi pi-search text-3xl text-purple-500"></i>
            </div>
          </template>
        </Card>
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="grid mt-6">
      <div class="col-12 lg:col-8">
        <Card>
          <template #title>Quick Actions</template>
          <template #content>
            <div class="flex flex-wrap gap-3">
              <Button 
                label="Add Company" 
                icon="pi pi-plus"
                @click="$router.push('/companies')"
              />
              <Button 
                label="Import CSV" 
                icon="pi pi-upload"
                severity="secondary"
                @click="$router.push('/companies')"
              />
              <Button 
                label="Add Knowledge" 
                icon="pi pi-book"
                severity="success"
                @click="$router.push('/knowledge')"
              />
              <Button 
                label="Invite Team Member" 
                icon="pi pi-user-plus"
                severity="info"
                @click="$router.push('/team')"
              />
            </div>
          </template>
        </Card>
      </div>

      <div class="col-12 lg:col-4">
        <Card>
          <template #title>Recent Activity</template>
          <template #content>
            <div class="flex flex-column gap-3">
              <div v-for="activity in recentActivity" :key="activity.id" class="flex align-items-center gap-3">
                <i :class="activity.icon" class="text-primary"></i>
                <div class="flex-1">
                  <div class="font-medium">{{ activity.title }}</div>
                  <small class="text-surface-500">{{ activity.time }}</small>
                </div>
              </div>
            </div>
          </template>
        </Card>
      </div>
    </div>

    <!-- Getting Started -->
    <Card v-if="isNewUser" class="mt-6">
      <template #title>🚀 Getting Started</template>
      <template #content>
        <div class="grid">
          <div class="col-12 md:col-4">
            <div class="text-center p-4">
              <i class="pi pi-building text-4xl text-primary mb-3"></i>
              <h4>Add Companies</h4>
              <p class="text-surface-600 mb-3">Start by adding companies you want to research</p>
              <Button label="Add Company" @click="$router.push('/companies')" />
            </div>
          </div>
          
          <div class="col-12 md:col-4">
            <div class="text-center p-4">
              <i class="pi pi-users text-4xl text-green-500 mb-3"></i>
              <h4>Import Contacts</h4>
              <p class="text-surface-600 mb-3">Upload CSV files with your contact data</p>
              <Button label="Import People" severity="success" @click="$router.push('/people')" />
            </div>
          </div>
          
          <div class="col-12 md:col-4">
            <div class="text-center p-4">
              <i class="pi pi-user-plus text-4xl text-orange-500 mb-3"></i>
              <h4>Invite Team</h4>
              <p class="text-surface-600 mb-3">Collaborate with your team members</p>
              <Button label="Invite Team" severity="warning" @click="$router.push('/team')" />
            </div>
          </div>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useWorkspaceStore } from '@/stores/workspace'
import { supabase } from '@/lib/supabase'

import Card from 'primevue/card'
import Button from 'primevue/button'

const authStore = useAuthStore()
const workspaceStore = useWorkspaceStore()

// Dashboard state
const stats = ref({
  companies: 0,
  people: 0,
  knowledge: 0,
  research: 0
})

const recentActivity = ref([
  {
    id: 1,
    title: 'Welcome to Outbounder AI!',
    time: 'Just now',
    icon: 'pi pi-star'
  },
  {
    id: 2,
    title: 'Workspace created',
    time: '2 minutes ago',
    icon: 'pi pi-check-circle'
  }
])

const isNewUser = computed(() => {
  return stats.value.companies === 0 && stats.value.people === 0
})

onMounted(async () => {
  await loadStats()
})

async function loadStats() {
  if (!workspaceStore.currentWorkspace) return

  try {
    // Load companies count
    const { count: companiesCount } = await supabase
      .from('companies')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceStore.currentWorkspace.id)

    // Load people count
    const { count: peopleCount } = await supabase
      .from('people')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceStore.currentWorkspace.id)

    // Load knowledge count
    const { count: knowledgeCount } = await supabase
      .from('knowledge')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceStore.currentWorkspace.id)

    // Count companies with AI research
    const { count: researchCount } = await supabase
      .from('companies')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceStore.currentWorkspace.id)
      .eq('research_status', 'completed')

    stats.value = {
      companies: companiesCount || 0,
      people: peopleCount || 0,
      knowledge: knowledgeCount || 0,
      research: researchCount || 0
    }
  } catch (error) {
    console.log('Error loading stats:', error)
    // Use demo data if database query fails
    stats.value = {
      companies: 5,
      people: 23,
      knowledge: 8,
      research: 3
    }
  }
}
</script>

<style scoped>
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
}

.stat-card {
  height: 100%;
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.welcome-section {
  text-align: center;
  padding: 2rem 0;
}

@media (max-width: 768px) {
  .welcome-section {
    padding: 1rem 0;
  }
  
  .welcome-section h1 {
    font-size: 1.5rem;
  }
}
</style>
