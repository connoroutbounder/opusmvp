<template>
  <div class="auth-container">
    <Card class="auth-card">
      <template #header>
        <div class="text-center p-4">
          <h1 class="text-3xl font-bold text-primary">🏢 Outbounder AI</h1>
          <p class="text-surface-500">Create your account</p>
        </div>
      </template>
      
      <template #content>
        <form @submit.prevent="handleSignUp" class="flex flex-column gap-4">
          <div class="field">
            <label for="fullName">Full Name</label>
            <InputText 
              id="fullName"
              v-model="fullName"
              placeholder="Enter your full name"
              class="w-full"
              :class="{ 'p-invalid': fullNameError }"
              required
            />
            <small v-if="fullNameError" class="p-error">{{ fullNameError }}</small>
          </div>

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
              toggleMask
              required
            />
            <small v-if="passwordError" class="p-error">{{ passwordError }}</small>
          </div>

          <div class="field">
            <label for="confirmPassword">Confirm Password</label>
            <Password 
              id="confirmPassword"
              v-model="confirmPassword"
              placeholder="Confirm your password"
              class="w-full"
              :class="{ 'p-invalid': confirmPasswordError }"
              :feedback="false"
              toggleMask
              required
            />
            <small v-if="confirmPasswordError" class="p-error">{{ confirmPasswordError }}</small>
          </div>

          <div class="field-checkbox">
            <Checkbox 
              id="terms" 
              v-model="acceptTerms" 
              :binary="true"
              :class="{ 'p-invalid': termsError }"
            />
            <label for="terms" class="ml-2">
              I agree to the <a href="#" class="text-primary">Terms of Service</a> and 
              <a href="#" class="text-primary">Privacy Policy</a>
            </label>
            <small v-if="termsError" class="p-error block">{{ termsError }}</small>
          </div>

          <Button 
            type="submit"
            label="Create Account"
            class="w-full"
            :loading="loading"
          />
        </form>

        <Divider />

        <div class="text-center">
          <p>Already have an account?</p>
          <Button 
            label="Sign In"
            link
            @click="$router.push('/auth/login')"
          />
        </div>
      </template>
    </Card>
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
import Checkbox from 'primevue/checkbox'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

// Form state
const fullName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const acceptTerms = ref(false)
const loading = ref(false)

// Error state
const fullNameError = ref('')
const emailError = ref('')
const passwordError = ref('')
const confirmPasswordError = ref('')
const termsError = ref('')

function validateForm() {
  // Clear previous errors
  fullNameError.value = ''
  emailError.value = ''
  passwordError.value = ''
  confirmPasswordError.value = ''
  termsError.value = ''

  let isValid = true

  // Full name validation
  if (!fullName.value.trim()) {
    fullNameError.value = 'Full name is required'
    isValid = false
  }

  // Email validation
  if (!email.value) {
    emailError.value = 'Email is required'
    isValid = false
  } else if (!/\S+@\S+\.\S+/.test(email.value)) {
    emailError.value = 'Please enter a valid email'
    isValid = false
  }

  // Password validation
  if (!password.value) {
    passwordError.value = 'Password is required'
    isValid = false
  } else if (password.value.length < 6) {
    passwordError.value = 'Password must be at least 6 characters'
    isValid = false
  }

  // Confirm password validation
  if (!confirmPassword.value) {
    confirmPasswordError.value = 'Please confirm your password'
    isValid = false
  } else if (password.value !== confirmPassword.value) {
    confirmPasswordError.value = 'Passwords do not match'
    isValid = false
  }

  // Terms validation
  if (!acceptTerms.value) {
    termsError.value = 'You must accept the terms of service'
    isValid = false
  }

  return isValid
}

async function handleSignUp() {
  if (!validateForm()) return

  loading.value = true

  try {
    await authStore.signUp(email.value, password.value, fullName.value)
    
    toast.add({
      severity: 'success',
      summary: 'Account Created!',
      detail: 'Please check your email to verify your account',
      life: 5000
    })

    // Redirect to login
    router.push('/auth/login')
  } catch (error: any) {
    toast.add({
      severity: 'error',
      summary: 'Sign Up Failed',
      detail: error.message,
      life: 5000
    })
  } finally {
    loading.value = false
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
  max-width: 450px;
}

.field {
  margin-bottom: 1rem;
}

.field label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

.field-checkbox {
  margin-bottom: 1rem;
}
</style>
