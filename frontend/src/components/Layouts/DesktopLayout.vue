<template>
  <div class="flex h-screen w-screen overflow-hidden">
    <AppSidebar />
    <main class="flex flex-1 flex-col h-full overflow-auto bg-surface-base">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import AppSidebar from '@/components/Layouts/AppSidebar.vue'
</script>
