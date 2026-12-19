import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import { findLevel } from './game/atlas'
import App from './App.vue'
import HomeView from './views/HomeView.vue'
import AtlasView from './views/AtlasView.vue'
import PlayView from './views/PlayView.vue'
import './base.css'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'title', component: HomeView },
    { path: '/atlas/:id?', name: 'atlas', component: AtlasView },
    { path: '/level/:id', name: 'play', component: PlayView },
    { path: '/:pathMatch(.*)*', redirect: { name: 'title' } },
  ],
})

router.beforeEach((to) => {
  if (to.params.id && !findLevel(to.params.id)) return { name: 'atlas', replace: true }
})
router.afterEach((to) => {
  const level = findLevel(to.params.id)
  const prefix = to.name === 'atlas' ? 'Level select' : to.name === 'play' && level ? level.name : ''
  document.title = prefix ? prefix + ' · The Quiet Atlas' : 'The Quiet Atlas'
})
if (location.protocol !== 'file:') createApp(App).use(router).mount('#app')
