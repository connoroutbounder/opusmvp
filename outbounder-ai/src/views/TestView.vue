<template>
  <div style="padding: 20px; font-family: Arial, sans-serif;">
    <h1>🎉 Vue App is Working!</h1>
    <p>If you can see this, Vue 3 is properly loaded.</p>
    <p>Current time: {{ currentTime }}</p>
    
    <div style="margin: 20px 0;">
      <button @click="updateTime" style="padding: 10px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 10px;">
        Update Time
      </button>
      <button @click="goToLogin" style="padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 10px;">
        🔐 Sign In
      </button>
      <button @click="goToSignup" style="padding: 10px; background: #17a2b8; color: white; border: none; border-radius: 4px; cursor: pointer;">
        📝 Sign Up
      </button>
    </div>
    
    <div style="background: #f8f9fa; padding: 15px; border-radius: 4px; margin-top: 20px;">
      <h3>✅ What's Working:</h3>
      <ul>
        <li>Vue 3 + TypeScript</li>
        <li>Vue Router</li>
        <li>PrimeVue Components</li>
        <li>Supabase Connection</li>
        <li>Database Schema</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const currentTime = ref(new Date().toLocaleTimeString())

function updateTime() {
  currentTime.value = new Date().toLocaleTimeString()
}

function goToLogin() {
  router.push('/auth/login')
}

function goToSignup() {
  router.push('/auth/signup')
}

onMounted(() => {
  console.log('TestView mounted successfully!')
})
</script>
