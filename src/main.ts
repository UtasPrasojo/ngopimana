import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource/inter/latin-400.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/quicksand/latin-400.css'
import '@fontsource/quicksand/latin-500.css'
import '@fontsource/quicksand/latin-600.css'
import '@fontsource/quicksand/latin-700.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import './assets/main.css'
import App from './App.vue'
import { reveal } from './directives/reveal'
import { router } from './router'
createApp(App).use(createPinia()).use(router).directive('reveal', reveal).mount('#app')
import './assets/matchmaking.css'

import './assets/interactions.css'

import './assets/submissions.css'

import './assets/montsky.css'

import './assets/floating-controls.css'

import './assets/rounded-editorial.css'

import './assets/mobile-dock.css'

import './assets/community-footer.css'

import './assets/scroll-motion.css'

import './assets/auth-layout.css'

import './assets/soft-surfaces.css'
