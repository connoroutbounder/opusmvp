<!-- src/views/companies/CompaniesTable.vue -->
<template>
  <div class="companies-container">
    <!-- Header with actions -->
    <div class="flex justify-content-between align-items-center mb-4">
      <h2 >Companies</h2>
      <div class="flex gap-2">
        <Button
          label="Add Company"
          icon="pi pi-plus"
          @click="showAddDialog = true"
        />
        <FileUpload
          mode="basic"
          accept=".csv"
          :maxFileSize="10000000"
          @select="handleCSVUpload"
          :auto="false"
          chooseLabel="Import CSV"
        />
      </div>
    </div>

    <!-- Companies DataTable -->
    <DataTable
      :value="companies"
      :paginator="true"
      :rows="10"
      :loading="loading"
      filterDisplay="row"
      :globalFilterFields="['name', 'domain', 'tags']"
      responsiveLayout="scroll"
    >
      <template #header>
        <div class="flex justify-content-between">
          <span class="p-input-icon-left">
            <i class="pi pi-search" />
            <InputText
              v-model="filters.global.value"
              placeholder="Search companies..."
            />
          </span>
        </div>
      </template>

      <Column field="name" header="Company Name" sortable>
        <template #body="{ data }">
          <div class="flex align-items-center gap-2">
            <img
              :src="getFaviconUrl(data.domain)"
              :alt="data.name"
              class="favicon"
              @error="handleFaviconError"
            />
            <span>{{ data.name }}</span>
          </div>
        </template>
      </Column>

      <Column field="website" header="Website" sortable>
        <template #body="{ data }">
          <a :href="data.website" target="_blank" class="text-primary">
            {{ data.website }}
          </a>
        </template>
      </Column>

      <Column field="people_count" header="People" sortable>
        <template #body="{ data }">
          <Badge :value="data.people_count" />
        </template>
      </Column>

      <Column field="status" header="Status" sortable>
        <template #body="{ data }">
          <Tag
            :value="data.status"
            :severity="getStatusSeverity(data.status)"
          />
        </template>
      </Column>

      <Column field="research_status" header="Research Status" sortable>
        <template #body="{ data }">
          <Tag
            :value="data.research_status"
            :severity="getResearchSeverity(data.research_status)"
          />
        </template>
      </Column>

      <Column field="tags" header="Tags">
        <template #body="{ data }">
          <div class="flex gap-1">
            <Tag
              v-for="tag in data.tags"
              :key="tag"
              :value="tag"
              severity="secondary"
            />
          </div>
        </template>
      </Column>

      <Column header="AI Research">
        <template #body="{ data }">
          <Button
            icon="pi pi-search"
            class="p-button-text"
            @click="openAIResearch(data)"
            v-tooltip="'AI Research'"
          />
        </template>
      </Column>

      <Column header="Actions">
        <template #body="{ data }">
          <div class="flex gap-1">
            <Button
              icon="pi pi-pencil"
              class="p-button-text p-button-sm"
              @click="editCompany(data)"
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

    <!-- Add Company Dialog -->
    <Dialog
      v-model:visible="showAddDialog"
      header="Add Company"
      :style="{ width: '450px' }"
    >
      <div class="field">
        <label for="domain">Domain</label>
        <InputText
          id="domain"
          v-model="newCompany.domain"
          placeholder="example.com"
          class="w-full"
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
          label="Add"
          icon="pi pi-check"
          @click="addCompany"
          :loading="saving"
        />
      </template>
    </Dialog>

    <!-- CSV Import Preview Dialog -->
    <Dialog
      v-model:visible="showCSVPreview"
      header="CSV Import Preview"
      :style="{ width: '90vw' }"
    >
      <div v-if="csvData.valid.length > 0">
        <h4>Valid Records ({{ csvData.valid.length }})</h4>
        <DataTable
          :value="csvData.valid.slice(0, 10)"
          :scrollable="true"
          scrollHeight="300px"
        >
          <Column
            v-for="col in csvColumns"
            :key="col"
            :field="col"
            :header="col"
          />
        </DataTable>
      </div>

      <div v-if="csvData.invalid.length > 0" class="mt-4">
        <h4 class="text-red-500">Invalid Records ({{ csvData.invalid.length }})</h4>
        <DataTable
          :value="csvData.invalid"
          :scrollable="true"
          scrollHeight="200px"
        >
          <Column field="_row" header="Row" />
          <Column field="_errors" header="Errors">
            <template #body="{ data }">
              <ul class="m-0 pl-3">
                <li v-for="error in data._errors" :key="error">
                  {{ error }}
                </li>
              </ul>
            </template>
          </Column>
        </DataTable>
      </div>

      <template #footer>
        <Button
          label="Cancel"
          icon="pi pi-times"
          class="p-button-text"
          @click="showCSVPreview = false"
        />
        <Button
          label="Import Valid Records"
          icon="pi pi-check"
          @click="importCSVData"
          :loading="importing"
          :disabled="csvData.valid.length === 0"
        />
      </template>
    </Dialog>

    <!-- AI Research Dialog -->
    <Dialog
      v-model:visible="showAIDialog"
      :header="`AI Research: ${selectedCompany?.name}`"
      :style="{ width: '70vw' }"
    >
      <div class="field">
        <label for="query">Research Query</label>
        <InputText
          id="query"
          v-model="aiQuery"
          placeholder="What would you like to know about this company?"
          class="w-full"
        />
      </div>

      <Button
        label="Run Research"
        icon="pi pi-search"
        @click="runAIResearch"
        :loading="researching"
        class="mb-3"
      />

      <div v-if="aiResults" class="ai-results">
        <Card>
          <template #content>
            <div v-html="aiResults.content"></div>
            <div v-if="aiResults.sources" class="mt-3">
              <h5>Sources:</h5>
              <ul>
                <li v-for="source in aiResults.sources" :key="source.url">
                  <a :href="source.url" target="_blank">{{ source.title }}</a>
                </li>
              </ul>
            </div>
          </template>
        </Card>
      </div>
    </Dialog>
  </div>

</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
import { FilterMatchMode } from 'primevue/api'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import FileUpload from 'primevue/fileupload'
import Tag from 'primevue/tag'
import Badge from 'primevue/badge'
import Card from 'primevue/card'

import { supabase } from '@/lib/supabase'
import { useWorkspaceStore } from '@/stores/workspace'
import { useCSVParser } from '@/composables/useCSVParser'
import { getFaviconUrl, extractDomainFromUrl, normalizeDomain } from '@/lib/domain-utils'
import { queryPerplexity } from '@/lib/perplexity'

const toast = useToast()
const confirm = useConfirm()
const workspaceStore = useWorkspaceStore()
const csvParser = useCSVParser()

// State
const companies = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const importing = ref(false)
const researching = ref(false)
const showAddDialog = ref(false)
const showCSVPreview = ref(false)
const showAIDialog = ref(false)
const selectedCompany = ref<any>(null)
const aiQuery = ref('')
const aiResults = ref<any>(null)
const newCompany = ref({ domain: '' })
const csvData = ref({ valid: [], invalid: [] })
const csvColumns = computed(() => {
  if (csvData.value.valid.length > 0) {
    return Object.keys(csvData.value.valid[0]).filter(k => !k.startsWith('_'))
  }
  return []
})

const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS }
})

// Load companies on mount
onMounted(() => {
  loadCompanies()
})

async function loadCompanies() {
  if (!workspaceStore.currentWorkspace) return

  loading.value = true
  try {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('workspace_id', workspaceStore.currentWorkspace.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    companies.value = data || []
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

async function addCompany() {
  if (!newCompany.value.domain) {
    toast.add({
      severity: 'warn',
      summary: 'Validation Error',
      detail: 'Please enter a domain',
      life: 3000
    })
    return
  }

  saving.value = true
  try {
    const domain = normalizeDomain(newCompany.value.domain)
    
    // Fetch company info from domain
    const companyInfo = await fetchCompanyInfo(domain)
    
    const { error } = await supabase
      .from('companies')
      .insert({
        workspace_id: workspaceStore.currentWorkspace.id,
        domain,
        website: `https://${domain}`,
        name: companyInfo.name || domain,
        ...companyInfo
      })

    if (error) throw error

    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Company added successfully',
      life: 3000
    })

    showAddDialog.value = false
    newCompany.value = { domain: '' }
    loadCompanies()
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

async function handleCSVUpload(event: any) {
  const file = event.files[0]

  try {
    const result = await csvParser.parseCSVFile(file)
    const validated = csvParser.validateCompanyData(result.data)

    csvData.value = validated
    showCSVPreview.value = true
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'CSV Parse Error',
      detail: error.message,
      life: 3000
    })
  }
}

async function importCSVData() {
  importing.value = true

  try {
    const companiesToInsert = csvData.value.valid.map(company => ({
      workspace_id: workspaceStore.currentWorkspace.id,
      name: company.name,
      domain: company.domain,
      website: company.website || `https://${company.domain}`,
      tags: company.tags || [],
      status: company.status || 'active',
      metadata: company
    }))

    const { error } = await supabase
      .from('companies')
      .upsert(companiesToInsert, {
        onConflict: 'workspace_id,domain',
        ignoreDuplicates: false
      })

    if (error) throw error

    toast.add({
      severity: 'success',
      summary: 'Import Successful',
      detail: `Imported ${companiesToInsert.length} companies`,
      life: 3000
    })

    showCSVPreview.value = false
    loadCompanies()
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Import Error',
      detail: error.message,
      life: 3000
    })
  } finally {
    importing.value = false
  }
}

async function openAIResearch(company: any) {
  selectedCompany.value = company
  aiResults.value = company.ai_research?.latest || null
  showAIDialog.value = true
}

async function runAIResearch() {
  if (!aiQuery.value.trim()) return

  researching.value = true
  try {
    const results = await queryPerplexity(
      `${aiQuery.value} for ${selectedCompany.value.name} (${selectedCompany.value.domain})`
    )

    aiResults.value = results

    // Save research results
    const aiResearch = {
      ...(selectedCompany.value.ai_research || {}),
      latest: results,
      history: [
        ...(selectedCompany.value.ai_research?.history || []),
        { query: aiQuery.value, results, timestamp: new Date().toISOString() }
      ]
    }

    await supabase
      .from('companies')
      .update({
        ai_research: aiResearch,
        research_status: 'completed'
      })
      .eq('id', selectedCompany.value.id)

    toast.add({
      severity: 'success',
      summary: 'Research Complete',
      detail: 'AI research has been saved',
      life: 3000
    })

    // Update local data
    const index = companies.value.findIndex(c => c.id === selectedCompany.value.id)
    if (index !== -1) {
      companies.value[index].ai_research = aiResearch
      companies.value[index].research_status = 'completed'
    }
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Research Error',
      detail: error.message,
      life: 3000
    })
  } finally {
    researching.value = false
  }
}

// Helper functions
function getStatusSeverity(status: string) {
  switch(status) {
    case 'active': return 'success'
    case 'inactive': return 'warning'
    case 'prospect': return 'info'
    default: return 'secondary'
  }
}

function getResearchSeverity(status: string) {
  switch(status) {
    case 'completed': return 'success'
    case 'in_progress': return 'warning'
    case 'pending': return 'secondary'
    default: 'danger'
  }
}

function handleFaviconError(event: any) {
  event.target.src = '/default-favicon.png'
}

async function fetchCompanyInfo(domain: string) {
  // This could be enhanced with additional data enrichment APIs
  return {
    name: domain.split('.')[0].charAt(0).toUpperCase() + domain.split('.')[0].slice(1)
  }
}

function editCompany(company: any) {
  // Implement edit functionality
}

function confirmDelete(company: any) {
  confirm.require({
    message: `Are you sure you want to delete ${company.name}?`,
    header: 'Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => deleteCompany(company)
  })
}

async function deleteCompany(company: any) {
  try {
    const { error } = await supabase
      .from('companies')
      .delete()
      .eq('id', company.id)

    if (error) throw error

    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Company deleted successfully',
      life: 3000
    })

    loadCompanies()
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.message,
      life: 3000
    })
  }
}
</script>

<style scoped>
.favicon {
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.ai-results {
  max-height: 60vh;
  overflow-y: auto;
}
</style>
