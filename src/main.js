import { createApp } from 'vue'
import App from './App.vue'
import 'lenis/dist/lenis.css'
import './style.css'
import { reveal, parallax } from './directives/motion'

createApp(App).directive('reveal', reveal).directive('parallax', parallax).mount('#app')
