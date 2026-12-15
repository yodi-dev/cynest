import { createApp } from 'vue'
import { createHead } from '@unhead/vue/client'
import '@fontsource/bricolage-grotesque/600.css'
import '@fontsource/bricolage-grotesque/700.css'
import '@fontsource/bricolage-grotesque/800.css'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/500.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import './styles/main.css'
import App from './App.vue'
import { router } from './router'
import { installValidationMessages } from './lib/validationMessages'

installValidationMessages()

createApp(App).use(createHead()).use(router).mount('#app')
