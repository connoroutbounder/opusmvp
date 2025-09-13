import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'
import DialogService from 'primevue/dialogservice'
import Lara from '@primevue/themes/lara';

// PrimeVue theme and styles
// import 'primevue/resources/primevue.min.css' // This seems to be legacy
import 'primeicons/primeicons.css'
import 'primeflex/primeflex.css'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(PrimeVue, {
  ripple: true,
  theme: {
    preset: Lara
  }
})
app.use(ConfirmationService)
app.use(ToastService)
app.use(DialogService)

app.mount('#app')
