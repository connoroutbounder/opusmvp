<template>
  <div class="p-4">
    <div class="flex justify-content-between align-items-center mb-4">
      <h2>🏢 Companies Dashboard</h2>
      <div class="flex gap-2">
        <Button label="Add Company" icon="pi pi-plus" @click="showAddDialog = true" />
        <FileUpload mode="basic" accept=".csv" :maxFileSize="10000000" @select="handleCSVUpload" :auto="false" chooseLabel="Import CSV" />
      </div>
    </div>

    <div v-if="loading" class="text-center p-4">
      <i class="pi pi-spin pi-spinner" style="font-size: 2rem"></i>
      <p>Loading companies...</p>
    </div>

    <DataTable v-else :value="companies" :paginator="true" :rows="10" :loading="loading" responsiveLayout="scroll">
      <Column field="name" header="Company Name">
        <template #body="{ data }">
          <div class="flex align-items-center gap-2">
            <img :src="getFaviconUrl(data.domain)" :alt="data.name" style="width:24px;height:24px;object-fit:contain" @error="handleFaviconError" />
            <span>{{ data.name }}</span>
          </div>
        </template>
      </Column>
      <Column field="website" header="Website">
        <template #body="{ data }">
          <a :href="data.website" target="_blank" class="text-primary">{{ data.website }}</a>
        </template>
      </Column>
      <Column field="people_count" header="People">
        <template #body="{ data }">
          <Badge :value="data.people_count || 0" />
        </template>
      </Column>
    </DataTable>

    <Dialog v-model:visible="showAddDialog" header="Add Company" :style="{ width: '450px' }">
      <div class="field">
        <label for="domain">Domain</label>
        <InputText id="domain" v-model="newCompany.domain" placeholder="example.com" class="w-full" />
      </div>
      <template #footer>
        <Button label="Cancel" icon="pi pi-times" class="p-button-text" @click="showAddDialog = false" />
        <Button label="Add" icon="pi pi-check" @click="addCompany" :loading="saving" />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import FileUpload from 'primevue/fileupload'
import Badge from 'primevue/badge'

import { supabase } from '@/lib/supabase'
import { useCSVParser } from '@/composables/useCSVParser'
import { getFaviconUrl, normalizeDomain } from '@/lib/domain-utils'

const toast = useToast()
const csvParser = useCSVParser()

const companies = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const showAddDialog = ref(false)
const newCompany = ref({ domain: '' })

onMounted(() => {
  loadCompanies()
})

async function loadCompanies() {
  loading.value = true
  try {
    // For now, we'll create some sample data since RLS policies require authentication
    // In production, this would query the database after user login
    console.log('Loading companies from database...')
    const { data, error } = await supabase.from('companies').select('*').order('created_at', { ascending: false })
    
    if (error) {
      console.log('Database query failed (expected without auth):', error.message)
      // Show sample data for demo purposes
      companies.value = [
        {
          id: '1',
          name: 'Sample Company',
          domain: 'example.com',
          website: 'https://example.com',
          people_count: 5,
          status: 'active',
          research_status: 'pending'
        }
      ]
    } else {
      companies.value = data || []
    }
  } catch (error: any) {
    console.log('Connection error:', error.message)
    toast.add({ severity: 'info', summary: 'Demo Mode', detail: 'Showing sample data - connect Supabase for live data', life: 5000 })
    // Fallback sample data
    companies.value = [
      {
        id: '1',
        name: 'Sample Company',
        domain: 'example.com',
        website: 'https://example.com',
        people_count: 5,
        status: 'active',
        research_status: 'pending'
      }
    ]
  } finally {
    loading.value = false
  }
}

async function addCompany() {
  if (!newCompany.value.domain) {
    toast.add({ severity: 'warn', summary: 'Validation Error', detail: 'Please enter a domain', life: 3000 })
    return
  }
  saving.value = true
  try {
    const domain = normalizeDomain(newCompany.value.domain)
    
    // For demo purposes, add to local array since we don't have auth/workspace yet
    const newCompanyData = {
      id: Date.now().toString(),
      domain,
      website: `https://${domain}`,
      name: domain.charAt(0).toUpperCase() + domain.slice(1),
      people_count: 0,
      status: 'active',
      research_status: 'pending'
    }
    
    companies.value.unshift(newCompanyData)
    
    toast.add({ severity: 'success', summary: 'Demo Mode', detail: `Added ${domain} to demo list`, life: 3000 })
    showAddDialog.value = false
    newCompany.value = { domain: '' }
    
    // Try to save to database (will fail without auth, but that's OK for demo)
    try {
      const { error } = await supabase.from('companies').insert({
        domain,
        website: `https://${domain}`,
        name: newCompanyData.name,
        workspace_id: '00000000-0000-0000-0000-000000000000' // dummy workspace for demo
      })
      if (!error) {
        toast.add({ severity: 'success', summary: 'Database', detail: 'Also saved to Supabase!', life: 3000 })
      }
    } catch (dbError) {
      console.log('Database insert failed (expected without auth):', dbError)
    }
    
  } catch (error: any) {
    toast.add({ severity: 'error', summary: 'Error', detail: error.message, life: 3000 })
  } finally {
    saving.value = false
  }
}

async function handleCSVUpload(event: any) {
  const file = event.files?.[0]
  if (!file) return
  try {
    const result = await csvParser.parseCSVFile(file)
    toast.add({ severity: 'success', summary: 'CSV Parsed', detail: `Rows: ${result.data.length}` })
  } catch (error: any) {
    toast.add({ severity: 'error', summary: 'CSV Parse Error', detail: error.message, life: 3000 })
  }
}

function handleFaviconError(event: any) {
  event.target.src = '/favicon.ico'
}
</script>

<style scoped>
</style>


