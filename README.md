## Outbounder AI — Fullstack SaaS Implementation Guide

This guide provides step-by-step instructions to build the multi-tenant SaaS web application "Outbounder AI" using Vue 3, PrimeVue (Diamond UI style), Supabase, and Railway for deployment.

- **Frontend**: Vue 3, Vite, TypeScript, Vue Router, Pinia, PrimeVue, PrimeFlex, PrimeIcons
- **Backend**: Supabase (Auth, Postgres, Storage, RLS)
- **AI**: Perplexity Sonar API (optional via Edge Function for key safety)
- **CI/CD & Hosting**: Railway (Docker, Caddy)

### Architecture Overview

Multi-tenant SaaS with workspace-based isolation. Each workspace represents a company account with multiple users. Data isolation is enforced via PostgreSQL Row Level Security (RLS) in Supabase.

---

## Part 1: Initial Project Setup and Structure

### Step 1: Create Vue 3 project with Vite

```bash
npm create vue@latest outbounder-ai
# Select the following options:
# ✓ TypeScript
# ✓ Vue Router
# ✓ Pinia
# ✓ ESLint
# ✓ Prettier

cd outbounder-ai
npm install
```

Optional (install Railway CLI):

```bash
npm i -g @railway/cli
railway login
```

### Step 2: Install PrimeVue Diamond dependencies

```bash
# Core PrimeVue packages
npm install primevue@latest primeicons primeflex

# Additional dependencies for Diamond template and app
npm install axios vue-papa-parse @supabase/supabase-js
npm install --save-dev @types/node sass
```

### Step 3: Project folder structure

```
outbounder-ai/
├── src/
│   ├── assets/
│   │   ├── styles/
│   │   │   ├── layout/
│   │   │   └── theme.scss
│   ├── components/
│   │   ├── companies/
│   │   ├── people/
│   │   ├── knowledge/
│   │   ├── settings/
│   │   └── shared/
│   ├── composables/
│   │   ├── useSupabase.ts
│   │   ├── useWorkspace.ts
│   │   └── useCSVParser.ts
│   ├── layouts/
│   │   ├── AppLayout.vue
│   │   └── AuthLayout.vue
│   ├── lib/
│   │   ├── supabase.ts
│   │   ├── perplexity.ts
│   │   └── domain-utils.ts
│   ├── router/
│   │   └── index.ts
│   ├── stores/
│   │   ├── auth.ts
│   │   ├── workspace.ts
│   │   └── companies.ts
│   ├── types/
│   │   └── index.ts
│   ├── views/
│   │   ├── auth/
│   │   ├── companies/
│   │   ├── people/
│   │   ├── knowledge/
│   │   ├── settings/
│   │   └── onboarding/
│   ├── App.vue
│   └── main.ts
├── .env
├── .env.example
└── vite.config.ts
```

### Step 4: Configure PrimeVue in `src/main.ts`

```ts
// src/main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'
import DialogService from 'primevue/dialogservice'

// PrimeVue theme and styles
import 'primevue/resources/themes/lara-light-indigo/theme.css'
import 'primevue/resources/primevue.min.css'
import 'primeicons/primeicons.css'
import 'primeflex/primeflex.css'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(PrimeVue, { ripple: true })
app.use(ConfirmationService)
app.use(ToastService)
app.use(DialogService)

app.mount('#app')
```

---

## Part 2: Supabase Configuration and Database Schema

### Step 5: Create Supabase project and configure environment

Create a new project at `https://database.new` and add credentials to `.env`:

```bash
# .env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_PERPLEXITY_API_KEY=your_perplexity_api_key
```

### Step 6: Database schema with multi-tenancy

Execute in Supabase SQL Editor:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Workspaces table (tenant isolation)
CREATE TABLE workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    subscription_tier VARCHAR(50) DEFAULT 'free',
    settings JSONB DEFAULT '{}'::jsonb
);

-- Users profiles extension
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    avatar_url TEXT,
    is_super_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workspace members (many-to-many relationship)
CREATE TABLE workspace_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'member', -- 'owner', 'admin', 'member'
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(workspace_id, user_id)
);

-- Companies table
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) NOT NULL,
    website VARCHAR(255),
    status VARCHAR(50) DEFAULT 'active',
    research_status VARCHAR(50) DEFAULT 'pending',
    tags TEXT[],
    ai_research JSONB DEFAULT '{}'::jsonb,
    people_count INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    UNIQUE(workspace_id, domain)
);

-- People table
CREATE TABLE people (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    email VARCHAR(255),
    title VARCHAR(255),
    department VARCHAR(255),
    phone VARCHAR(50),
    linkedin_url TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    UNIQUE(workspace_id, email)
);

-- Knowledge base table
CREATE TABLE knowledge (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    type VARCHAR(50), -- 'document', 'text', 'onboarding'
    file_url TEXT,
    file_name VARCHAR(255),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Invitations table
CREATE TABLE invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'member',
    token UUID DEFAULT uuid_generate_v4(),
    invited_by UUID REFERENCES auth.users(id),
    accepted BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_companies_workspace ON companies(workspace_id);
CREATE INDEX idx_companies_domain ON companies(domain);
CREATE INDEX idx_people_workspace ON people(workspace_id);
CREATE INDEX idx_people_company ON people(company_id);
CREATE INDEX idx_people_email ON people(email);
CREATE INDEX idx_knowledge_workspace ON knowledge(workspace_id);
CREATE INDEX idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX idx_workspace_members_workspace ON workspace_members(workspace_id);
```

### Step 7: Row Level Security (RLS) policies

```sql
-- Enable RLS on all tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY; 

-- Helper function to check if user is super admin
CREATE OR REPLACE FUNCTION is_super_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = user_id 
        AND is_super_admin = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to get user's workspace IDs
CREATE OR REPLACE FUNCTION get_user_workspace_ids(user_id UUID)
RETURNS SETOF UUID AS $$
BEGIN
    RETURN QUERY
    SELECT workspace_id 
    FROM workspace_members 
    WHERE workspace_members.user_id = $1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Workspaces policies
CREATE POLICY "Users can view their workspaces" ON workspaces
    FOR SELECT USING (
        id IN (SELECT get_user_workspace_ids(auth.uid()))
        OR is_super_admin(auth.uid())
    ); 

CREATE POLICY "Users can create workspaces" ON workspaces
    FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Workspace admins can update" ON workspaces
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM workspace_members
            WHERE workspace_id = id
            AND user_id = auth.uid()
            AND role IN ('owner', 'admin')
        )
        OR is_super_admin(auth.uid())
    );

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (id = auth.uid() OR is_super_admin(auth.uid())); 

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (id = auth.uid());

-- Workspace members policies
CREATE POLICY "Members can view workspace members" ON workspace_members
    FOR SELECT USING (
        workspace_id IN (SELECT get_user_workspace_ids(auth.uid()))
        OR is_super_admin(auth.uid())
    );

CREATE POLICY "Admins can manage members" ON workspace_members
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM workspace_members wm
            WHERE wm.workspace_id = workspace_members.workspace_id
            AND wm.user_id = auth.uid()
            AND wm.role IN ('owner', 'admin')
        )
        OR is_super_admin(auth.uid())
    );

-- Companies policies
CREATE POLICY "Users can view companies in their workspace" ON companies
    FOR SELECT USING (
        workspace_id IN (SELECT get_user_workspace_ids(auth.uid()))
        OR is_super_admin(auth.uid())
    );

CREATE POLICY "Users can create companies in their workspace" ON companies
    FOR INSERT WITH CHECK (
        workspace_id IN (SELECT get_user_workspace_ids(auth.uid()))
    );

CREATE POLICY "Users can update companies in their workspace" ON companies
    FOR UPDATE USING (
        workspace_id IN (SELECT get_user_workspace_ids(auth.uid()))
        OR is_super_admin(auth.uid())
    );

CREATE POLICY "Users can delete companies in their workspace" ON companies
    FOR DELETE USING (
        workspace_id IN (SELECT get_user_workspace_ids(auth.uid()))
        OR is_super_admin(auth.uid())
    );

-- Similar policies for people and knowledge tables
CREATE POLICY "Users can manage people in their workspace" ON people
    FOR ALL USING (
        workspace_id IN (SELECT get_user_workspace_ids(auth.uid()))
        OR is_super_admin(auth.uid())
    );

CREATE POLICY "Users can manage knowledge in their workspace" ON knowledge
    FOR ALL USING (
        workspace_id IN (SELECT get_user_workspace_ids(auth.uid()))
        OR is_super_admin(auth.uid())
    );
```

### Step 8: Database triggers and functions

```sql
-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables
CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_people_updated_at BEFORE UPDATE ON people
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_knowledge_updated_at BEFORE UPDATE ON knowledge
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Function to update company people count
CREATE OR REPLACE FUNCTION update_company_people_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE companies 
        SET people_count = people_count + 1 
        WHERE id = NEW.company_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE companies 
        SET people_count = people_count - 1 
        WHERE id = OLD.company_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_people_count
AFTER INSERT OR DELETE ON people
FOR EACH ROW EXECUTE FUNCTION update_company_people_count();

-- Function to check super admin status on profile creation
CREATE OR REPLACE FUNCTION check_super_admin()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.email LIKE '%@getoutbounder.com' THEN
        NEW.is_super_admin := TRUE;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_super_admin
BEFORE INSERT ON profiles
FOR EACH ROW EXECUTE FUNCTION check_super_admin();
```

---

## Part 3: Core Implementation Files

### Step 9: Supabase client configuration

```ts
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})
```

### Step 10: Authentication store with Pinia

```ts
// src/stores/auth.ts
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

    // Create profile
    if (data.user) {
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          email: data.user.email,
          full_name: fullName,
        })

      if (profileError) throw profileError
    }

    return data
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    
    user.value = null
    session.value = null
    profile.value = null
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
  }
})
```

### Step 11: Workspace management store

```ts
// src/stores/workspace.ts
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
```

### Step 12: Domain utilities for extraction and matching

```ts
// src/lib/domain-utils.ts

/**
 * Extract domain from email address
 */
export function extractDomainFromEmail(email: string): string | null {
  const match = email.match(/@([^.]+\.[^.]+(?:\.[^.]+)*)$/)
  return match ? match[1].toLowerCase() : null 
}

/**
 * Extract domain from URL
 */
export function extractDomainFromUrl(url: string): string | null {
  try {
    // Add protocol if missing
    let processedUrl = url
    if (!url.match(/^https?:\/\//)) {
      processedUrl = `https://${url}`
    }
    
    const urlObj = new URL(processedUrl)
    return urlObj.hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    // Fallback regex for malformed URLs
    const match = url.match(/(?:https?:\/\/)?(?:www\.)?([^\/\s]+)/i)
    return match ? match[1].toLowerCase() : null 
  }
}

/**
 * Normalize domain for comparison
 */
export function normalizeDomain(domain: string): string {
  return domain
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')
}

/**
 * Check if two domains match
 */
export function domainsMatch(domain1: string, domain2: string): boolean {
  return normalizeDomain(domain1) === normalizeDomain(domain2)
}

/**
 * Get favicon URL for domain
 */
export function getFaviconUrl(domain: string, size: number = 32): string {
  const cleanDomain = normalizeDomain(domain)
  return `https://www.google.com/s2/favicons?domain=${cleanDomain}&sz=${size}` 
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  return regex.test(email) 
}

/**
 * Validate domain format
 */
export function isValidDomain(domain: string): boolean {
  const regex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i
  return regex.test(normalizeDomain(domain))
}
```

### Step 13: CSV parsing composable with Papa Parse

```ts
// src/composables/useCSVParser.ts
import { ref } from 'vue'
import Papa from 'papaparse'

export interface CSVParseResult {
  data: any[]
  errors: any[]
  meta: any
}

export function useCSVParser() {
  const parsing = ref(false)
  const progress = ref(0)

  /**
   * Parse CSV file
   */
  async function parseCSVFile(file: File): Promise<CSVParseResult> {
    return new Promise((resolve, reject) => {
      parsing.value = true
      progress.value = 0

      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          parsing.value = false
          progress.value = 100
          resolve({
            data: results.data,
            errors: results.errors,
            meta: results.meta
          })
        },
        error: (error) => {
          parsing.value = false
          reject(error)
        },
        step: (row, parser) => {
          // Update progress
          if (file.size > 0) {
            // @ts-expect-error internal streamer field for progress heuristic
            progress.value = Math.round((parser.streamer._input.length / file.size) * 100)
          }
        }
      }) 
    })
  } 

  /**
   * Validate company CSV data
   */
  function validateCompanyData(data: any[]): { valid: any[], invalid: any[] } {
    const valid: any[] = []
    const invalid: any[] = []

    data.forEach((row, index) => {
      const errors: string[] = []

      // Check required fields
      if (!row.domain && !row.website) {
        errors.push('Domain or website is required')
      }

      if (!row.name && !row.company_name) {
        errors.push('Company name is required')
      }

      if (errors.length > 0) {
        invalid.push({ ...row, _errors: errors, _row: index + 2 })
      } else {
        // Normalize data
        valid.push({
          name: row.name || row.company_name,
          domain: extractDomainFromUrl(row.domain || row.website),
          website: row.website || row.domain,
          tags: row.tags ? row.tags.split(',').map((t: string) => t.trim()) : [],
          status: row.status || 'active',
          ...row
        })
      }
    })

    return { valid, invalid }
  }

  /**
   * Validate people CSV data
   */
  function validatePeopleData(data: any[]): { valid: any[], invalid: any[] } {
    const valid: any[] = []
    const invalid: any[] = []

    data.forEach((row, index) => {
      const errors: string[] = []

      // Check required fields
      if (!row.email) {
        errors.push('Email is required')
      } else if (!isValidEmail(row.email)) {
        errors.push('Invalid email format')
      }

      if (!row.first_name && !row.last_name) {
        errors.push('Name is required')
      }

      if (errors.length > 0) {
        invalid.push({ ...row, _errors: errors, _row: index + 2 })
      } else {
        valid.push({
          first_name: row.first_name,
          last_name: row.last_name,
          email: row.email.toLowerCase(),
          title: row.title || row.job_title,
          department: row.department,
          phone: row.phone,
          linkedin_url: row.linkedin_url || row.linkedin,
          company_domain: extractDomainFromEmail(row.email),
          ...row
        })
      }
    })

    return { valid, invalid }
  }

  return {
    parsing,
    progress,
    parseCSVFile,
    validateCompanyData,
    validatePeopleData
  }
}

// Import helper functions
import { 
  extractDomainFromUrl, 
  extractDomainFromEmail, 
  isValidEmail 
} from '@/lib/domain-utils'
```

### Step 14: Companies table component with CSV import

```vue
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
    default: return 'danger'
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
```

### Step 15: Perplexity Sonar API integration

```ts
// src/lib/perplexity.ts
import { supabase } from '@/lib/supabase' // required for queryPerplexitySecure

interface PerplexityResponse {
  content: string
  sources?: Array<{
    title: string
    url: string
  }>
}

const PERPLEXITY_API_KEY = import.meta.env.VITE_PERPLEXITY_API_KEY
const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions'

export async function queryPerplexity(query: string): Promise<PerplexityResponse> {
  try {
    const response = await fetch(PERPLEXITY_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that provides accurate business research. Always cite your sources.'
          },
          {
            role: 'user',
            content: query
          }
        ],
        temperature: 0.2,
        top_p: 0.9,
        max_tokens: 1000,
        stream: false,
        return_citations: true,
        search_domain_filter: [],
        search_recency_filter: 'month'
      })
    })

    if (!response.ok) {
      throw new Error(`Perplexity API error: ${response.statusText}`)
    }

    const data = await response.json()
    
    return {
      content: data.choices[0].message.content,
      sources: data.citations || []
    }
  } catch (error) {
    console.error('Perplexity API error:', error)
    throw error
  }
}

// Alternative: Use Supabase Edge Function for security
export async function queryPerplexitySecure(query: string): Promise<PerplexityResponse> {
  const { data, error } = await supabase.functions.invoke('perplexity-search', {
    body: { query }
  })
  
  if (error) throw error
  return data
}
```

---

## Part 4: Railway Deployment Configuration

### Step 16: Prepare for production build

```js
// vite.config.ts
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'primevue': ['primevue'],
          'supabase': ['@supabase/supabase-js'],
          'vendor': ['vue', 'vue-router', 'pinia']
        }
      }
    }
  },
  server: {
    port: 3000,
    host: true
  }
})
```

### Step 17: Create Dockerfile for Railway

```dockerfile
# Dockerfile
FROM node:18-alpine AS build

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM caddy:2-alpine

WORKDIR /app

# Copy Caddyfile
COPY Caddyfile ./

# Copy built files from build stage
COPY --from=build /app/dist ./dist

# Format Caddyfile
RUN caddy fmt Caddyfile --overwrite

# Expose port
EXPOSE 3000

# Start Caddy
CMD ["caddy", "run", "--config", "Caddyfile", "--adapter", "caddyfile"]
```

### Step 18: Create Caddyfile for serving the app

```caddyfile
# Caddyfile
{
    admin off
    persist_config off
    auto_https off
    
    log {
        format json
    }
    
    servers {
        trusted_proxies static private_ranges 100.0.0.0/8
    }
}

:{$PORT:3000} {
    log {
        format json
    }
    
    # Health check endpoint
    handle /health {
        respond "OK" 200
    }
    
    # Serve static files from dist
    root * dist
    
    # Enable gzip compression
    encode gzip
    
    # SPA routing - serve index.html for all routes
    try_files {path} /index.html
    
    # File server
    file_server
    
    # Security headers
    header {
        X-Frame-Options "DENY"
        X-Content-Type-Options "nosniff"
        X-XSS-Protection "1; mode=block"
        Referrer-Policy "strict-origin-when-cross-origin"
    }
}
```

### Step 19: Railway configuration files

```json
// railway.json
{
  "build": {
    "builder": "DOCKERFILE",
    "dockerfilePath": "Dockerfile"
  },
  "deploy": {
    "numReplicas": 1,
    "healthcheckPath": "/health",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 3
  }
}
```

### Step 20: Environment variables for Railway

```bash
# .env.production
VITE_SUPABASE_URL=${SUPABASE_URL}
VITE_SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
VITE_PERPLEXITY_API_KEY=${PERPLEXITY_API_KEY}
VITE_APP_URL=${RAILWAY_STATIC_URL}
```

---

## Part 5: Deployment and Testing Procedures

### Deployment steps for Railway

Initialize Git repository:

```bash
git init
git add .
git commit -m "Initial commit"
```

Create GitHub repository and push code:

```bash
git branch -M main
git remote add origin https://github.com/yourusername/outbounder-ai.git
git push -u origin main
```

Deploy to Railway:

1. Go to `https://railway.app/new`
2. Select "Deploy from GitHub repo"
3. Choose your repository
4. Add environment variables in Railway dashboard:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `PERPLEXITY_API_KEY`
5. Click "Deploy"

Configure custom domain (optional):

1. Navigate to Settings → Networking
2. Add custom domain or use Railway-provided domain

### Testing recommendations

Unit tests for utilities:

```ts
// src/lib/__tests__/domain-utils.test.ts
import { describe, it, expect } from 'vitest'
import { 
  extractDomainFromEmail, 
  extractDomainFromUrl,
  normalizeDomain 
} from '../domain-utils'

describe('Domain Utilities', () => {
  it('extracts domain from email', () => {
    expect(extractDomainFromEmail('user@example.com')).toBe('example.com')
    expect(extractDomainFromEmail('user@sub.example.com')).toBe('sub.example.com')
  })

  it('extracts domain from URL', () => {
    expect(extractDomainFromUrl('https://www.example.com/page')).toBe('example.com')
    expect(extractDomainFromUrl('example.com')).toBe('example.com')
  })

  it('normalizes domains correctly', () => {
    expect(normalizeDomain('HTTPS://WWW.EXAMPLE.COM/')).toBe('example.com')
  })
})
```

Integration tests for Supabase:

```ts
// src/lib/__tests__/supabase.test.ts
import { describe, it, expect, beforeAll } from 'vitest'
import { supabase } from '../supabase'

describe('Supabase Integration', () => {
  beforeAll(async () => {
    // Setup test data
  })

  it('enforces RLS policies correctly', async () => {
    // Test workspace isolation
  })

  it('handles super admin access', async () => {
    // Test super admin permissions
  })
})
```

E2E tests with Playwright:

```ts
// e2e/companies.spec.ts
import { test, expect } from '@playwright/test'

test('can add and search companies', async ({ page }) => {
  await page.goto('/companies')
  
  // Add company
  await page.click('button:has-text("Add Company")')
  await page.fill('#domain', 'example.com')
  await page.click('button:has-text("Add")')
  
  // Verify company appears
  await expect(page.locator('text=example.com')).toBeVisible()
  
  // Search functionality
  await page.fill('input[placeholder="Search companies..."]', 'example')
  await expect(page.locator('table tbody tr')).toHaveCount(1)
})
```

---

## Best Practices and Security Considerations

- **API key management**:
  - Never expose API keys in client-side code
  - Use Supabase Edge Functions for sensitive operations
  - Implement rate limiting for API calls
- **Data validation**:
  - Validate inputs on client and server
  - Sanitize CSV data before import
  - Use prepared statements for database queries
- **RLS enforcement**:
  - Always enable RLS on all tables
  - Test policies thoroughly
  - Use database functions for complex authorization
- **Performance optimization**:
  - Implement pagination for large datasets
  - Use database indexes effectively
  - Cache frequently accessed data
  - Optimize bundle size with code splitting

### Monitoring and maintenance

- **Set up monitoring**:
  - Use Railway's built-in metrics
  - Implement error tracking (e.g., Sentry)
  - Monitor API usage and costs
- **Regular updates**:
  - Keep dependencies updated
  - Review and optimize database queries
  - Monitor and optimize RLS policies
- **Backup strategy**:
  - Enable Supabase point-in-time recovery
  - Regular database backups
  - Document recovery procedures

---

### Notes

- Adjust theme/style imports for PrimeVue if using a different theme.
- Consider moving Perplexity API calls to a Supabase Edge Function to protect keys.

Happy building!


