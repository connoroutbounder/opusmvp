<template>
  <div class="auth-container">
    <Card class="auth-card">
      <template #header>
        <div class="text-center p-4">
          <h1 class="text-3xl font-bold text-primary">🏢 Outbounder AI</h1>
          <p class="text-surface-500">Sign in to your account</p>
        </div>
      </template>
      
      <template #content>
        <form @submit.prevent="handleSignIn" class="flex flex-column gap-4">
          <div class="field">
            <label for="email">Email</label>
            <InputText 
              id="email"
              v-model="email"
              type="email"
              placeholder="Enter your email"
              class="w-full"
              :class="{ 'p-invalid': emailError }"
              required
            />
            <small v-if="emailError" class="p-error">{{ emailError }}</small>
          </div>

          <div class="field">
            <label for="password">Password</label>
            <Password 
              id="password"
              v-model="password"
              placeholder="Enter your password"
              class="w-full"
              :class="{ 'p-invalid': passwordError }"
              :feedback="false"
              toggleMask
              required
            />
            <small v-if="passwordError" class="p-error">{{ passwordError }}</small>
          </div>

          <Button 
            type="submit"
            label="Sign In"
            class="w-full"
            :loading="loading"
          />
        </form>

        <div class="text-center mt-4">
          <Button 
            label="Forgot Password?"
            link
            @click="showForgotPassword = true"
          />
        </div>

        <Divider />

        <div class="text-center">
          <p>Don't have an account?</p>
          <Button 
            label="Create Account"
            link
            @click="$router.push('/auth/signup')"
          />
        </div>
      </template>
    </Card>

    <!-- Forgot Password Dialog -->
    <Dialog 
      v-model:visible="showForgotPassword" 
      header="Reset Password" 
      :style="{ width: '450px' }"
    >
      <div class="field">
        <label for="resetEmail">Email Address</label>
        <InputText 
          id="resetEmail"
          v-model="resetEmail"
          type="email"
          placeholder="Enter your email"
          class="w-full"
        />
      </div>

      <template #footer>
        <Button 
          label="Cancel" 
          icon="pi pi-times" 
          class="p-button-text"
          @click="showForgotPassword = false"
        />
        <Button 
          label="Send Reset Email" 
          icon="pi pi-check"
          @click="handleResetPassword"
          :loading="resetLoading"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '@/stores/auth'

import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import Dialog from 'primevue/dialog'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

// Form state
const email = ref('')
const password = ref('')
const loading = ref(false)
const emailError = ref('')
const passwordError = ref('')

// Reset password state
const showForgotPassword = ref(false)
const resetEmail = ref('')
const resetLoading = ref(false)

async function handleSignIn() {
  // Clear previous errors
  emailError.value = ''
  passwordError.value = ''

  // Basic validation
  if (!email.value) {
    emailError.value = 'Email is required'
    return
  }
  if (!password.value) {
    passwordError.value = 'Password is required'
    return
  }

  loading.value = true

  try {
    await authStore.signIn(email.value, password.value)
    
    toast.add({
      severity: 'success',
      summary: 'Welcome back!',
      detail: 'Successfully signed in',
      life: 3000
    })

    // Redirect to dashboard
    router.push('/dashboard')
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Sign In Failed',
      detail: error.message,
      life: 5000
    })
  } finally {
    loading.value = false
  }
}

async function handleResetPassword() {
  if (!resetEmail.value) {
    toast.add({
      severity: 'warn',
      summary: 'Email Required',
      detail: 'Please enter your email address',
      life: 3000
    })
    return
  }

  resetLoading.value = true

  try {
    await authStore.resetPassword(resetEmail.value)
    
    toast.add({
      severity: 'success',
      summary: 'Reset Email Sent',
      detail: 'Check your email for password reset instructions',
      life: 5000
    })

    showForgotPassword.value = false
    resetEmail.value = ''
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Reset Failed',
      detail: error.message,
      life: 5000
    })
  } finally {
    resetLoading.value = false
  }
}
</script>

<style scoped>
.auth-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 1rem;
}

.auth-card {
  width: 100%;
  max-width: 400px;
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
