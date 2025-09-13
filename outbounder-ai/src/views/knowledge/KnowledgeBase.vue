<template>
  <div class="knowledge-container">
    <div class="flex justify-content-between align-items-center mb-4">
      <h2>📚 Knowledge Base</h2>
      <div class="flex gap-2">
        <Button 
          label="Add Knowledge" 
          icon="pi pi-plus" 
          @click="showAddDialog = true"
        />
        <FileUpload
          mode="basic"
          accept=".pdf,.doc,.docx,.txt,.md"
          :maxFileSize="50000000"
          @select="handleFileUpload"
          :auto="false"
          chooseLabel="Upload File"
        />
      </div>
    </div>

    <div class="grid">
      <!-- Knowledge Items -->
      <div class="col-12 lg:col-8">
        <DataTable 
          :value="filteredKnowledge" 
          :paginator="true" 
          :rows="10"
          :loading="loading"
          filterDisplay="row"
          :globalFilterFields="['title', 'type', 'content']"
          responsiveLayout="scroll"
        >
          <template #header>
            <div class="flex justify-content-between">
              <span class="p-input-icon-left">
                <i class="pi pi-search" />
                <InputText 
                  v-model="search"
                  placeholder="Search knowledge..." 
                />
              </span>
            </div>
          </template>

          <Column field="title" header="Title" sortable>
            <template #body="{ data }">
              <div class="flex align-items-center gap-2">
                <i :class="getTypeIcon(data.type)" class="text-primary"></i>
                <div>
                  <div class="font-medium">{{ data.title }}</div>
                  <small class="text-surface-500">{{ data.type }}</small>
                </div>
              </div>
            </template>
          </Column>

          <Column field="content" header="Content">
            <template #body="{ data }">
              <div class="max-w-20rem">
                {{ truncateText(data.content, 100) }}
              </div>
            </template>
          </Column>

          <Column field="created_at" header="Created" sortable>
            <template #body="{ data }">
              {{ formatDate(data.created_at) }}
            </template>
          </Column>

          <Column header="Actions">
            <template #body="{ data }">
              <div class="flex gap-1">
                <Button 
                  icon="pi pi-eye" 
                  class="p-button-text p-button-sm"
                  @click="viewKnowledge(data)"
                />
                <Button 
                  icon="pi pi-pencil" 
                  class="p-button-text p-button-sm"
                  @click="editKnowledge(data)"
                />
                <Button 
                  icon="pi pi-trash" 
                  class="p-button-text p-button-danger p-button-sm"
                  @click="confirmDelete(data)"
                />
              </div>
            </template>
          </Column>
        </DataTable>
      </div>

      <!-- Quick Stats -->
      <div class="col-12 lg:col-4">
        <Card class="mb-3">
          <template #title>Knowledge Stats</template>
          <template #content>
            <div class="flex flex-column gap-3">
              <div class="flex justify-content-between">
                <span>Total Items</span>
                <Badge :value="stats.total" severity="info" />
              </div>
              <div class="flex justify-content-between">
                <span>Documents</span>
                <Badge :value="stats.documents" />
              </div>
              <div class="flex justify-content-between">
                <span>Text Notes</span>
                <Badge :value="stats.text" severity="success" />
              </div>
              <div class="flex justify-content-between">
                <span>Onboarding</span>
                <Badge :value="stats.onboarding" severity="warning" />
              </div>
            </div>
          </template>
        </Card>

        <Card>
          <template #title>Quick Actions</template>
          <template #content>
            <div class="flex flex-column gap-2">
              <Button 
                label="Create Text Note" 
                icon="pi pi-file-edit"
                class="w-full"
                @click="createTextNote"
              />
              <Button 
                label="Upload Document" 
                icon="pi pi-upload"
                severity="secondary"
                class="w-full"
                @click="triggerFileUpload"
              />
              <Button 
                label="Add Onboarding" 
                icon="pi pi-graduation-cap"
                severity="success"
                class="w-full"
                @click="createOnboarding"
              />
            </div>
          </template>
        </Card>
      </div>
    </div>

    <!-- Add Knowledge Dialog -->
    <Dialog 
      v-model:visible="showAddDialog" 
      header="Add Knowledge" 
      :style="{ width: '600px' }"
    >
      <div class="field">
        <label for="title">Title</label>
        <InputText 
          id="title"
          v-model="newKnowledge.title"
          class="w-full"
          placeholder="Enter knowledge title"
        />
      </div>

      <div class="field">
        <label for="type">Type</label>
        <Dropdown 
          id="type"
          v-model="newKnowledge.type"
          :options="knowledgeTypes"
          optionLabel="label"
          optionValue="value"
          placeholder="Select type"
          class="w-full"
        />
      </div>

      <div class="field">
        <label for="content">Content</label>
        <Textarea 
          id="content"
          v-model="newKnowledge.content"
          rows="10"
          class="w-full"
          placeholder="Enter knowledge content..."
        />
      </div>

      <template #footer>
        <Button 
          label="Cancel" 
          icon="pi pi-times" 
          class="p-button-text"
          @click="showAddDialog = false"
        />
        <Button 
          label="Save" 
          icon="pi pi-check"
          @click="addKnowledge"
          :loading="saving"
        />
      </template>
    </Dialog>

    <!-- View Knowledge Dialog -->
    <Dialog 
      v-model:visible="showViewDialog" 
      :header="selectedKnowledge?.title"
      :style="{ width: '80vw' }"
    >
      <div v-if="selectedKnowledge" class="knowledge-content">
        <div class="flex align-items-center gap-2 mb-3">
          <i :class="getTypeIcon(selectedKnowledge.type)" class="text-primary"></i>
          <Tag :value="selectedKnowledge.type" />
          <small class="text-surface-500 ml-auto">
            Created {{ formatDate(selectedKnowledge.created_at) }}
          </small>
        </div>
        
        <div class="knowledge-text" v-html="formatContent(selectedKnowledge.content)"></div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
// FilterMatchMode is not required for simple global search in PrimeVue v4

import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import FileUpload from 'primevue/fileupload'
import Card from 'primevue/card'
import Badge from 'primevue/badge'
import Dropdown from 'primevue/dropdown'
import Textarea from 'primevue/textarea'
import Tag from 'primevue/tag'

import { supabase } from '@/lib/supabase'
import { useWorkspaceStore } from '@/stores/workspace'

const toast = useToast()
const confirm = useConfirm()
const workspaceStore = useWorkspaceStore()

const knowledgeItems = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const showAddDialog = ref(false)
const showViewDialog = ref(false)
const selectedKnowledge = ref<any>(null)

const newKnowledge = ref({
  title: '',
  type: 'text',
  content: ''
})

const knowledgeTypes = [
  { label: 'Text Note', value: 'text' },
  { label: 'Document', value: 'document' },
  { label: 'Onboarding', value: 'onboarding' },
  { label: 'FAQ', value: 'faq' },
  { label: 'Process', value: 'process' }
]

const search = ref('')

const filteredKnowledge = computed(() => {
  if (!search.value.trim()) return knowledgeItems.value
  const term = search.value.toLowerCase()
  return knowledgeItems.value.filter(k => {
    return (
      (k.title || '').toLowerCase().includes(term) ||
      (k.type || '').toLowerCase().includes(term) ||
      (k.content || '').toLowerCase().includes(term)
    )
  })
})

const stats = computed(() => {
  const total = knowledgeItems.value.length
  const documents = knowledgeItems.value.filter(k => k.type === 'document').length
  const text = knowledgeItems.value.filter(k => k.type === 'text').length
  const onboarding = knowledgeItems.value.filter(k => k.type === 'onboarding').length

  return { total, documents, text, onboarding }
})

onMounted(() => {
  loadKnowledge()
})

async function loadKnowledge() {
  if (!workspaceStore.currentWorkspace) {
    // Demo data
    knowledgeItems.value = [
      {
        id: '1',
        title: 'Company Onboarding Process',
        type: 'onboarding',
        content: 'Welcome to our company! Here\'s everything you need to know to get started...',
        created_at: new Date().toISOString()
      },
      {
        id: '2',
        title: 'Sales Process Documentation',
        type: 'process',
        content: 'Our sales process consists of 5 key stages: Lead Generation, Qualification, Proposal, Negotiation, and Closing...',
        created_at: new Date().toISOString()
      },
      {
        id: '3',
        title: 'FAQ - Common Customer Questions',
        type: 'faq',
        content: 'Q: How does pricing work? A: Our pricing is based on usage and features...',
        created_at: new Date().toISOString()
      }
    ]
    return
  }

  loading.value = true
  try {
    const { data, error } = await supabase
      .from('knowledge')
      .select('*')
      .eq('workspace_id', workspaceStore.currentWorkspace.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    knowledgeItems.value = data || []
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

async function addKnowledge() {
  if (!newKnowledge.value.title || !newKnowledge.value.content) {
    toast.add({
      severity: 'warn',
      summary: 'Validation Error',
      detail: 'Title and content are required',
      life: 3000
    })
    return
  }

  saving.value = true
  try {
    if (workspaceStore.currentWorkspace) {
      const { error } = await supabase
        .from('knowledge')
        .insert({
          ...newKnowledge.value,
          workspace_id: workspaceStore.currentWorkspace.id
        })

      if (error) throw error
    } else {
      // Demo mode
      const newItem = {
        id: Date.now().toString(),
        ...newKnowledge.value,
        created_at: new Date().toISOString()
      }
      knowledgeItems.value.unshift(newItem)
    }

    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Knowledge added successfully',
      life: 3000
    })

    showAddDialog.value = false
    resetForm()
    if (workspaceStore.currentWorkspace) {
      loadKnowledge()
    }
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

function resetForm() {
  newKnowledge.value = {
    title: '',
    type: 'text',
    content: ''
  }
}

function getTypeIcon(type: string) {
  const icons = {
    text: 'pi pi-file-edit',
    document: 'pi pi-file',
    onboarding: 'pi pi-graduation-cap',
    faq: 'pi pi-question-circle',
    process: 'pi pi-cog'
  }
  return icons[type as keyof typeof icons] || 'pi pi-file'
}

function truncateText(text: string, length: number) {
  if (text.length <= length) return text
  return text.substring(0, length) + '...'
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString()
}

function formatContent(content: string) {
  return content.replace(/\n/g, '<br>')
}

function viewKnowledge(knowledge: any) {
  selectedKnowledge.value = knowledge
  showViewDialog.value = true
}

function editKnowledge(knowledge: any) {
  toast.add({
    severity: 'info',
    summary: 'Edit Knowledge',
    detail: 'Edit functionality coming soon',
    life: 3000
  })
}

function confirmDelete(knowledge: any) {
  confirm.require({
    message: `Are you sure you want to delete "${knowledge.title}"?`,
    header: 'Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => deleteKnowledge(knowledge)
  })
}

async function deleteKnowledge(knowledge: any) {
  try {
    if (workspaceStore.currentWorkspace) {
      const { error } = await supabase
        .from('knowledge')
        .delete()
        .eq('id', knowledge.id)

      if (error) throw error
    } else {
      knowledgeItems.value = knowledgeItems.value.filter(k => k.id !== knowledge.id)
    }

    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Knowledge deleted successfully',
      life: 3000
    })

    if (workspaceStore.currentWorkspace) {
      loadKnowledge()
    }
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message,
      life: 3000
    })
  }
}

function createTextNote() {
  newKnowledge.value.type = 'text'
  showAddDialog.value = true
}

function createOnboarding() {
  newKnowledge.value.type = 'onboarding'
  showAddDialog.value = true
}

function triggerFileUpload() {
  toast.add({
    severity: 'info',
    summary: 'File Upload',
    detail: 'Click the Upload File button to add documents',
    life: 3000
  })
}

function handleFileUpload(event: any) {
  const file = event.files?.[0]
  if (!file) return
  
  toast.add({
    severity: 'success',
    summary: 'File Selected',
    detail: `${file.name} ready for upload`,
    life: 3000
  })
}
</script>

<style scoped>
.knowledge-container {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 1.5rem;
}

.field {
  margin-bottom: 1rem;
}

.field label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

.knowledge-content {
  line-height: 1.6;
}

.knowledge-text {
  background: var(--surface-50);
  padding: 1rem;
  border-radius: 6px;
  border-left: 4px solid var(--primary-color);
}
</style>
