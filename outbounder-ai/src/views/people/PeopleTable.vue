<template>
  <div class="people-container">
    <div class="flex justify-content-between align-items-center mb-4">
      <h2>👥 People Management</h2>
      <div class="flex gap-2">
        <Button 
          label="Add Person" 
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

    <DataTable 
      :value="filteredPeople" 
      :paginator="true" 
      :rows="10"
      :loading="loading"
      filterDisplay="row"
      :globalFilterFields="['first_name', 'last_name', 'email', 'title', 'company_name']"
      responsiveLayout="scroll"
    >
      <template #header>
        <div class="flex justify-content-between">
          <span class="p-input-icon-left">
            <i class="pi pi-search" />
            <InputText 
              v-model="search"
              placeholder="Search people..." 
            />
          </span>
        </div>
      </template>

      <Column field="name" header="Name" sortable>
        <template #body="{ data }">
          <div class="flex align-items-center gap-2">
            <Avatar 
              :label="getInitials(data.first_name, data.last_name)"
              size="normal"
              shape="circle"
            />
            <div>
              <div class="font-medium">{{ data.first_name }} {{ data.last_name }}</div>
              <small class="text-surface-500">{{ data.email }}</small>
            </div>
          </div>
        </template>
      </Column>

      <Column field="title" header="Title" sortable>
        <template #body="{ data }">
          <div>
            <div class="font-medium">{{ data.title || 'N/A' }}</div>
            <small class="text-surface-500">{{ data.department || '' }}</small>
          </div>
        </template>
      </Column>

      <Column field="company_name" header="Company" sortable>
        <template #body="{ data }">
          <div class="flex align-items-center gap-2" v-if="data.company">
            <img 
              :src="getFaviconUrl(data.company.domain)" 
              :alt="data.company.name"
              style="width:20px;height:20px;object-fit:contain"
              @error="handleFaviconError"
            />
            <span>{{ data.company.name }}</span>
          </div>
          <span v-else class="text-surface-500">No company</span>
        </template>
      </Column>

      <Column field="phone" header="Contact">
        <template #body="{ data }">
          <div class="flex flex-column gap-1">
            <span v-if="data.phone" class="text-sm">
              <i class="pi pi-phone text-xs mr-1"></i>{{ data.phone }}
            </span>
            <a 
              v-if="data.linkedin_url" 
              :href="data.linkedin_url" 
              target="_blank" 
              class="text-primary text-sm"
            >
              <i class="pi pi-linkedin text-xs mr-1"></i>LinkedIn
            </a>
          </div>
        </template>
      </Column>

      <Column header="Actions">
        <template #body="{ data }">
          <div class="flex gap-1">
            <Button 
              icon="pi pi-pencil" 
              class="p-button-text p-button-sm"
              @click="editPerson(data)"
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

    <!-- Add Person Dialog -->
    <Dialog 
      v-model:visible="showAddDialog" 
      header="Add Person" 
      :style="{ width: '600px' }"
    >
      <div class="grid">
        <div class="col-6">
          <div class="field">
            <label for="firstName">First Name</label>
            <InputText 
              id="firstName"
              v-model="newPerson.first_name"
              class="w-full"
            />
          </div>
        </div>
        <div class="col-6">
          <div class="field">
            <label for="lastName">Last Name</label>
            <InputText 
              id="lastName"
              v-model="newPerson.last_name"
              class="w-full"
            />
          </div>
        </div>
        <div class="col-12">
          <div class="field">
            <label for="email">Email</label>
            <InputText 
              id="email"
              v-model="newPerson.email"
              type="email"
              class="w-full"
            />
          </div>
        </div>
        <div class="col-6">
          <div class="field">
            <label for="title">Title</label>
            <InputText 
              id="title"
              v-model="newPerson.title"
              class="w-full"
            />
          </div>
        </div>
        <div class="col-6">
          <div class="field">
            <label for="department">Department</label>
            <InputText 
              id="department"
              v-model="newPerson.department"
              class="w-full"
            />
          </div>
        </div>
        <div class="col-6">
          <div class="field">
            <label for="phone">Phone</label>
            <InputText 
              id="phone"
              v-model="newPerson.phone"
              class="w-full"
            />
          </div>
        </div>
        <div class="col-6">
          <div class="field">
            <label for="linkedin">LinkedIn URL</label>
            <InputText 
              id="linkedin"
              v-model="newPerson.linkedin_url"
              class="w-full"
            />
          </div>
        </div>
        <div class="col-12">
          <div class="field">
            <label for="company">Company</label>
            <Dropdown 
              id="company"
              v-model="newPerson.company_id"
              :options="companies"
              optionLabel="name"
              optionValue="id"
              placeholder="Select a company"
              class="w-full"
            />
          </div>
        </div>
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
          @click="addPerson"
          :loading="saving"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
// FilterMatchMode is not needed in PrimeVue v4 for simple global search

import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import FileUpload from 'primevue/fileupload'
import Avatar from 'primevue/avatar'
import Dropdown from 'primevue/dropdown'

import { supabase } from '@/lib/supabase'
import { useWorkspaceStore } from '@/stores/workspace'
import { useCSVParser } from '@/composables/useCSVParser'
import { getFaviconUrl } from '@/lib/domain-utils'

const toast = useToast()
const confirm = useConfirm()
const workspaceStore = useWorkspaceStore()
const csvParser = useCSVParser()

const people = ref<any[]>([])
const companies = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const showAddDialog = ref(false)

const newPerson = ref({
  first_name: '',
  last_name: '',
  email: '',
  title: '',
  department: '',
  phone: '',
  linkedin_url: '',
  company_id: null
})

const search = ref('')

const filteredPeople = computed(() => {
  if (!search.value.trim()) return people.value
  const term = search.value.toLowerCase()
  return people.value.filter(p => {
    const companyName = (p.company?.name || '').toLowerCase()
    return (
      (p.first_name || '').toLowerCase().includes(term) ||
      (p.last_name || '').toLowerCase().includes(term) ||
      (p.email || '').toLowerCase().includes(term) ||
      (p.title || '').toLowerCase().includes(term) ||
      companyName.includes(term)
    )
  })
})

onMounted(() => {
  loadPeople()
  loadCompanies()
})

async function loadPeople() {
  if (!workspaceStore.currentWorkspace) {
    // Demo data for testing
    people.value = [
      {
        id: '1',
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@example.com',
        title: 'CEO',
        department: 'Executive',
        phone: '+1-555-0123',
        linkedin_url: 'https://linkedin.com/in/johndoe',
        company: {
          name: 'Example Corp',
          domain: 'example.com'
        }
      },
      {
        id: '2',
        first_name: 'Jane',
        last_name: 'Smith',
        email: 'jane@techcorp.com',
        title: 'CTO',
        department: 'Engineering',
        phone: '+1-555-0456',
        company: {
          name: 'Tech Corp',
          domain: 'techcorp.com'
        }
      }
    ]
    return
  }

  loading.value = true
  try {
    const { data, error } = await supabase
      .from('people')
      .select(`
        *,
        company:companies(name, domain)
      `)
      .eq('workspace_id', workspaceStore.currentWorkspace.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    people.value = data || []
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

async function loadCompanies() {
  if (!workspaceStore.currentWorkspace) {
    companies.value = [
      { id: '1', name: 'Example Corp', domain: 'example.com' },
      { id: '2', name: 'Tech Corp', domain: 'techcorp.com' }
    ]
    return
  }

  try {
    const { data, error } = await supabase
      .from('companies')
      .select('id, name, domain')
      .eq('workspace_id', workspaceStore.currentWorkspace.id)
      .order('name')

    if (error) throw error
    companies.value = data || []
  } catch (error: any) {
    console.log('Error loading companies:', error.message)
  }
}

async function addPerson() {
  if (!newPerson.value.first_name || !newPerson.value.email) {
    toast.add({
      severity: 'warn',
      summary: 'Validation Error',
      detail: 'First name and email are required',
      life: 3000
    })
    return
  }

  saving.value = true
  try {
    if (workspaceStore.currentWorkspace) {
      const { error } = await supabase
        .from('people')
        .insert({
          ...newPerson.value,
          workspace_id: workspaceStore.currentWorkspace.id
        })

      if (error) throw error
    } else {
      // Demo mode - add to local array
      const newPersonData = {
        id: Date.now().toString(),
        ...newPerson.value,
        company: companies.value.find(c => c.id === newPerson.value.company_id)
      }
      people.value.unshift(newPersonData)
    }

    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Person added successfully',
      life: 3000
    })

    showAddDialog.value = false
    resetForm()
    if (workspaceStore.currentWorkspace) {
      loadPeople()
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
  newPerson.value = {
    first_name: '',
    last_name: '',
    email: '',
    title: '',
    department: '',
    phone: '',
    linkedin_url: '',
    company_id: null
  }
}

function getInitials(firstName: string, lastName: string) {
  return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase()
}

function handleFaviconError(event: any) {
  event.target.src = '/favicon.ico'
}

async function handleCSVUpload(event: any) {
  const file = event.files?.[0]
  if (!file) return
  
  try {
    const result = await csvParser.parseCSVFile(file)
    const validated = csvParser.validatePeopleData(result.data)
    
    toast.add({
      severity: 'success',
      summary: 'CSV Parsed',
      detail: `Found ${validated.valid.length} valid records, ${validated.invalid.length} invalid`,
      life: 5000
    })
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'CSV Parse Error',
      detail: error.message,
      life: 3000
    })
  }
}

function editPerson(person: any) {
  // Implement edit functionality
  toast.add({
    severity: 'info',
    summary: 'Edit Person',
    detail: 'Edit functionality coming soon',
    life: 3000
  })
}

function confirmDelete(person: any) {
  confirm.require({
    message: `Are you sure you want to delete ${person.first_name} ${person.last_name}?`,
    header: 'Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => deletePerson(person)
  })
}

async function deletePerson(person: any) {
  try {
    if (workspaceStore.currentWorkspace) {
      const { error } = await supabase
        .from('people')
        .delete()
        .eq('id', person.id)

      if (error) throw error
    } else {
      // Demo mode - remove from local array
      people.value = people.value.filter(p => p.id !== person.id)
    }

    toast.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Person deleted successfully',
      life: 3000
    })

    if (workspaceStore.currentWorkspace) {
      loadPeople()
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
</script>

<style scoped>
.people-container {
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
</style>
