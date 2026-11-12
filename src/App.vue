<template>
  <div class="min-h-screen">
    <nav v-if="!isWorkspace" class="bg-gradient-to-r from-gray-900 to-blue-900 text-white p-4 shadow-lg sticky top-0 z-50">
      <div class="container mx-auto flex flex-col gap-3 sm:flex-row sm:justify-between items-center">
        <router-link to="/" class="text-xl font-bold flex shrink-0 items-center gap-3 whitespace-nowrap" aria-label="拖屏工坊首页">
          <img src="/brand/icon-192.png" alt="" width="36" height="36" class="rounded-lg" />
          <span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-cyan-300 text-2xl font-extrabold">拖屏工坊</span>
        </router-link>
        <div class="flex flex-wrap justify-center gap-1 sm:gap-6 items-center whitespace-nowrap">
          <router-link 
            to="/" 
            class="nav-link relative px-3 py-2 font-medium" 
            active-class="text-blue-400"
          >
            首页
          </router-link>
          <router-link 
            to="/editor" 
            class="nav-link relative px-3 py-2 font-medium" 
            active-class="text-blue-400"
          >
            编辑器
          </router-link>
          <router-link 
            to="/cases" 
            class="nav-link relative px-3 py-2 font-medium" 
            active-class="text-blue-400"
          >
            案例
          </router-link>


          <div class="flex items-center space-x-3 pl-4 border-l border-blue-700">
            <router-link v-if="isAuthed" to="/settings" class="text-sm text-blue-200 hover:text-blue-300 flex items-center gap-2">
            <svg class="w-5 h-5 rounded-full bg-blue-500 p-0.5" viewBox="0 0 24 24" fill="white">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
            {{ nickname }}
          </router-link>
            <router-link v-if="!isAuthed" to="/login" class="nav-link px-3 py-2 font-medium">登录</router-link>
            <button v-if="isAuthed" @click="onLogout" class="px-3 py-1 bg-blue-700 hover:bg-blue-600 text-white rounded text-sm">退出</button>
          </div>
        </div>
      </div>
    </nav>
    
    <main>
      <router-view />
    </main>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

onMounted(() => {
  auth.initialize()
})

const isAuthed = computed(() => auth.isAuthenticated)
const nickname = computed(() => auth.user?.nickname || '未登录')
const isWorkspace = computed(() => ['editor', '3d-screen', '2d-screen', 'case-detail', 'template-preview'].includes(String(route.name)))

function onLogout() {
  auth.logout()
  router.push('/login')
}
</script>

<style scoped>
.nav-link {
  transition: all 0.3s ease;
  position: relative;
}

.nav-link:hover {
  color: rgba(147, 197, 253, 1); /* blue-300 */
}

.nav-link::after {
  content: '';
  position: absolute;
  width: 0;
  height: 2px;
  bottom: -2px;
  left: 0;
  background: linear-gradient(to right, rgba(96, 165, 250, 1), rgba(167, 139, 250, 1));
  transition: width 0.3s ease;
}

.nav-link:hover::after,
.router-link-active::after {
  width: 100%;
}
</style>
