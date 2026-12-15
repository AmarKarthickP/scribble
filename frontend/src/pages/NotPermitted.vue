<template>
  <div
    class="flex min-h-screen flex-col items-center justify-center bg-surface-gray-1 px-4"
  >
    <div class="w-full max-w-md text-center">
      <h1 class="text-2xl font-semibold text-ink-gray-9">
        {{ __('Access Denied') }}
      </h1>
      <div class="my-4 border-t border-outline-gray-2" />
      <p class="text-base text-ink-gray-6">
        {{
          __(
            'You do not have permission to access Scribble. Please contact your administrator if you believe this is an error.',
          )
        }}
      </p>

      <Button
        class="mt-5 w-full"
        variant="solid"
        :label="__('Login with Different Account')"
        @click="session.logout.submit({})"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Button } from 'frappe-ui'
import { sessionStore } from '@/stores/session'

const session = sessionStore()
</script>
