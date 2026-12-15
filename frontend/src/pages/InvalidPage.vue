<template>
  <div
    class="grid h-full place-items-center px-4 py-20 text-center text-lg text-ink-gray-6"
  >
    <div class="space-y-3">
      <div>{{ __('Page not found') }}</div>
      <Button
        :route="{ name: 'Home' }"
        :label="__('Back to Home')"
        iconLeft="lucide-home"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Button } from 'frappe-ui'
</script>
