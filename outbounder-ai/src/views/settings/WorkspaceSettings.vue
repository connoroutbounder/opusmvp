<template>
  <div class="settings-container">
    <h2>⚙️ Workspace Settings</h2>

    <div class="grid">
      <!-- General Settings -->
      <div class="col-12 lg:col-8">
        <Card class="mb-4">
          <template #title>General Settings</template>
          <template #content>
            <form @submit.prevent="saveGeneralSettings">
              <div class="grid">
                <div class="col-12 md:col-6">
                  <div class="field">
                    <label for="workspaceName">Workspace Name</label>
                    <InputText 
                      id="workspaceName"
                      v-model="settings.name"
                      class="w-full"
                    />
                  </div>
                </div>
                
                <div class="col-12 md:col-6">
                  <div class="field">
                    <label for="workspaceDomain">Company Domain</label>
                    <InputText 
                      id="workspaceDomain"
                      v-model="settings.domain"
                      class="w-full"
                      placeholder="company.com"
                    />
                  </div>
                </div>

                <div class="col-12">
                  <div class="field">
                    <label for="description">Description</label>
                    <Textarea 
                      id="description"
                      v-model="settings.description"
                      rows="3"
                      class="w-full"
                      placeholder="Describe your workspace..."
                    />
                  </div>
                </div>

                <div class="col-12">
                  <Button 
                    type="submit"
                    label="Save Changes" 
                    icon="pi pi-save"
                    :loading="saving"
                  />
                </div>
              </div>
            </form>
          </template>
        </Card>

        <!-- Subscription -->
        <Card class="mb-4">
          <template #title>Subscription</template>
          <template #content>
            <div class="flex justify-content-between align-items-center">
              <div>
                <h4 class="m-0">{{ subscription.tier.toUpperCase() }} Plan</h4>
                <p class="text-surface-600 mt-1 mb-0">
                  {{ getSubscriptionDescription(subscription.tier) }}
                </p>
              </div>
              <div class="flex align-items-center gap-2">
                <Tag 
                  :value="subscription.tier" 
                  :severity="getSubscriptionSeverity(subscription.tier)"
                />
                <Button 
                  label="Upgrade" 
                  icon="pi pi-arrow-up"
                  severity="success"
                  @click="showUpgradeDialog = true"
                  v-if="subscription.tier !== 'enterprise'"
                />
              </div>
            </div>

            <Divider />

            <div class="grid">
              <div class="col-6 md:col-3">
                <div class="text-center">
                  <div class="text-2xl font-bold text-primary">{{ usage.companies }}</div>
                  <div class="text-surface-600">Companies</div>
                </div>
              </div>
              <div class="col-6 md:col-3">
                <div class="text-center">
                  <div class="text-2xl font-bold text-green-500">{{ usage.people }}</div>
                  <div class="text-surface-600">People</div>
                </div>
              </div>
              <div class="col-6 md:col-3">
                <div class="text-center">
                  <div class="text-2xl font-bold text-orange-500">{{ usage.aiQueries }}</div>
                  <div class="text-surface-600">AI Queries</div>
                </div>
              </div>
              <div class="col-6 md:col-3">
                <div class="text-center">
                  <div class="text-2xl font-bold text-purple-500">{{ usage.storage }}</div>
                  <div class="text-surface-600">Storage (MB)</div>
                </div>
              </div>
            </div>
          </template>
        </Card>

        <!-- Danger Zone -->
        <Card v-if="workspaceStore.isWorkspaceAdmin">
          <template #title>
            <span class="text-red-500">⚠️ Danger Zone</span>
          </template>
          <template #content>
            <div class="flex justify-content-between align-items-center">
              <div>
                <h4 class="m-0 text-red-500">Delete Workspace</h4>
                <p class="text-surface-600 mt-1 mb-0">
                  Permanently delete this workspace and all its data. This action cannot be undone.
                </p>
              </div>
              <Button 
                label="Delete Workspace" 
                icon="pi pi-trash"
                severity="danger"
                @click="confirmDeleteWorkspace"
              />
            </div>
          </template>
        </Card>
      </div>

      <!-- Quick Info -->
      <div class="col-12 lg:col-4">
        <Card class="mb-4">
          <template #title>Workspace Info</template>
          <template #content>
            <div class="flex flex-column gap-3">
              <div class="flex justify-content-between">
                <span class="font-medium">Created</span>
                <span>{{ formatDate(workspaceStore.currentWorkspace?.created_at) }}</span>
              </div>
              <div class="flex justify-content-between">
                <span class="font-medium">Members</span>
                <Badge :value="workspaceStore.members.length" />
              </div>
              <div class="flex justify-content-between">
                <span class="font-medium">Your Role</span>
                <Tag 
                  :value="userRole" 
                  :severity="getRoleSeverity(userRole)"
                />
              </div>
            </div>
          </template>
        </Card>

        <Card>
          <template #title>API Access</template>
          <template #content>
            <div class="field">
              <label>API Key</label>
              <div class="p-inputgroup">
                <InputText 
                  :value="showApiKey ? apiKey : '••••••••••••••••'"
                  readonly
                />
                <Button 
                  :icon="showApiKey ? 'pi pi-eye-slash' : 'pi pi-eye'"
                  @click="showApiKey = !showApiKey"
                />
                <Button 
                  icon="pi pi-copy"
                  @click="copyApiKey"
                  v-tooltip="'Copy API Key'"
                />
              </div>
              <small class="text-surface-600">
                Use this key to access the Outbounder AI API
              </small>
            </div>

            <Button 
              label="Regenerate Key" 
              icon="pi pi-refresh"
              class="p-button-text"
              @click="regenerateApiKey"
            />
          </template>
        </Card>
      </div>
    </div>

    <!-- Upgrade Dialog -->
    <Dialog 
      v-model:visible="showUpgradeDialog" 
      header="Upgrade Subscription" 
      :style="{ width: '600px' }"
    >
      <div class="grid">
        <div class="col-12 md:col-4" v-for="plan in subscriptionPlans" :key="plan.tier">
          <Card 
            class="text-center h-full cursor-pointer"
            :class="{ 'border-primary': plan.tier === subscription.tier }"
            @click="selectPlan(plan)"
          >
            <template #content>
              <h3>{{ plan.name }}</h3>
              <div class="text-3xl font-bold text-primary mb-2">${{ plan.price }}</div>
              <div class="text-surface-600 mb-3">per month</div>
              <ul class="list-none p-0 text-left">
                <li v-for="feature in plan.features" :key="feature" class="mb-2">
                  <i class="pi pi-check text-green-500 mr-2"></i>
                  {{ feature }}
                </li>
              </ul>
            </template>
          </Card>
        </div>
      </div>

      <template #footer>
        <Button 
          label="Cancel" 
          icon="pi pi-times" 
          class="p-button-text"
          @click="showUpgradeDialog = false"
        />
        <Button 
          label="Upgrade Now" 
          icon="pi pi-credit-card"
          @click="upgradeSubscription"
          :disabled="!selectedPlan"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
import { useAuthStore } from '@/stores/auth'
import { useWorkspaceStore } from '@/stores/workspace'

import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Badge from 'primevue/badge'
import Tag from 'primevue/tag'
import Divider from 'primevue/divider'

const toast = useToast()
const confirm = useConfirm()
const authStore = useAuthStore()
const workspaceStore = useWorkspaceStore()

const saving = ref(false)
const showUpgradeDialog = ref(false)
const showApiKey = ref(false)
const selectedPlan = ref<any>(null)

const settings = ref({
  name: '',
  domain: '',
  description: ''
})

const subscription = ref({
  tier: 'free',
  expires_at: null
})

const usage = ref({
  companies: 5,
  people: 23,
  aiQueries: 47,
  storage: 125
})

const apiKey = ref('sk_test_1234567890abcdef1234567890abcdef')

const subscriptionPlans = [
  {
    tier: 'free',
    name: 'Free',
    price: 0,
    features: [
      '10 Companies',
      '100 People',
      '50 AI Queries/month',
      '1GB Storage'
    ]
  },
  {
    tier: 'pro',
    name: 'Pro',
    price: 29,
    features: [
      '100 Companies',
      '1,000 People',
      '500 AI Queries/month',
      '10GB Storage',
      'CSV Import',
      'API Access'
    ]
  },
  {
    tier: 'enterprise',
    name: 'Enterprise',
    price: 99,
    features: [
      'Unlimited Companies',
      'Unlimited People',
      'Unlimited AI Queries',
      '100GB Storage',
      'Priority Support',
      'Custom Integrations'
    ]
  }
]

const userRole = computed(() => {
  if (!authStore.user || !workspaceStore.members.length) return 'member'
  
  const member = workspaceStore.members.find(
    m => m.user_id === authStore.user?.id
  )
  
  return member?.role || 'member'
})

onMounted(() => {
  loadSettings()
})

function loadSettings() {
  if (workspaceStore.currentWorkspace) {
    settings.value = {
      name: workspaceStore.currentWorkspace.name || '',
      domain: workspaceStore.currentWorkspace.domain || '',
      description: workspaceStore.currentWorkspace.settings?.description || ''
    }
    
    subscription.value.tier = workspaceStore.currentWorkspace.subscription_tier || 'free'
  }
}

async function saveGeneralSettings() {
  if (!settings.value.name.trim()) {
    toast.add({
      severity: 'warn',
      summary: 'Validation Error',
      detail: 'Workspace name is required',
      life: 3000
    })
    return
  }

  saving.value = true
  try {
    // In a real app, this would update the workspace in Supabase
    toast.add({
      severity: 'success',
      summary: 'Settings Saved',
      detail: 'Workspace settings updated successfully',
      life: 3000
    })
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message,
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

function selectPlan(plan: any) {
  selectedPlan.value = plan
}

function upgradeSubscription() {
  toast.add({
    severity: 'info',
    summary: 'Upgrade Coming Soon',
    detail: 'Subscription upgrade functionality will be available soon',
    life: 3000
  })
  showUpgradeDialog.value = false
}

function copyApiKey() {
  navigator.clipboard.writeText(apiKey.value)
  toast.add({
    severity: 'success',
    summary: 'Copied',
    detail: 'API key copied to clipboard',
    life: 3000
  })
}

function regenerateApiKey() {
  confirm.require({
    message: 'Are you sure you want to regenerate the API key? This will invalidate the current key.',
    header: 'Regenerate API Key',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      apiKey.value = 'sk_test_' + Math.random().toString(36).substring(2, 34)
      toast.add({
        severity: 'success',
        summary: 'API Key Regenerated',
        detail: 'New API key generated successfully',
        life: 3000
      })
    }
  })
}

function confirmDeleteWorkspace() {
  confirm.require({
    message: `Are you sure you want to delete "${settings.value.name}"? This action cannot be undone and will permanently delete all workspace data.`,
    header: 'Delete Workspace',
    icon: 'pi pi-exclamation-triangle',
    acceptClass: 'p-button-danger',
    accept: () => deleteWorkspace()
  })
}

function deleteWorkspace() {
  toast.add({
    severity: 'info',
    summary: 'Delete Workspace',
    detail: 'Workspace deletion functionality will be available soon',
    life: 3000
  })
}

function getSubscriptionDescription(tier: string) {
  const descriptions = {
    free: 'Perfect for getting started with basic features',
    pro: 'Ideal for growing teams with advanced features',
    enterprise: 'Full-featured plan for large organizations'
  }
  return descriptions[tier as keyof typeof descriptions] || ''
}

function getSubscriptionSeverity(tier: string) {
  const severities = {
    free: 'secondary',
    pro: 'info',
    enterprise: 'success'
  }
  return severities[tier as keyof typeof severities] || 'secondary'
}

function getRoleSeverity(role: string) {
  switch(role) {
    case 'owner': return 'success'
    case 'admin': return 'warning'
    case 'member': return 'info'
    default: return 'secondary'
  }
}

function formatDate(dateString?: string) {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString()
}
</script>

<style scoped>
.settings-container {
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

.cursor-pointer {
  cursor: pointer;
}

.border-primary {
  border: 2px solid var(--primary-color) !important;
}
</style>
