<template>
  <div class="flex h-full flex-col overflow-hidden">
    <PageHeader>
      <div class="flex items-center gap-2">
        <span class="text-lg font-semibold text-ink-gray-9">
          {{ __('Scribble') }}
        </span>
        <Badge :label="__('Ready')" theme="green" variant="subtle" />
      </div>
      <div class="flex items-center gap-2">
        <Button
          :label="__('Test Toast')"
          iconLeft="lucide-bell"
          @click="showSampleToast"
        />
        <Button
          variant="solid"
          :label="__('New Canvas')"
          iconLeft="lucide-plus"
          @click="showNewDialog = true"
        />
      </div>
    </PageHeader>

    <div class="flex-1 overflow-y-auto p-6">
      <div class="mx-auto max-w-4xl space-y-6">
        <div
          class="rounded-8 border border-outline-gray-1 bg-surface-white p-6 shadow-sm"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <h1 class="text-xl font-semibold text-ink-gray-9">
                {{ __('Welcome to Scribble, {0}', [currentUser.full_name]) }}
              </h1>
              <p class="mt-1 text-base text-ink-gray-6">
                {{
                  __(
                    'Your Vue 3 + TypeScript + Tailwind CSS + frappe-ui workspace is configured and connected to Frappe.',
                  )
                }}
              </p>
            </div>
            <Badge
              :label="frappeVersion"
              theme="blue"
              variant="outline"
            />
          </div>

          <div class="mt-6 grid gap-4 sm:grid-cols-3">
            <div
              class="rounded-6 border border-outline-gray-1 bg-surface-gray-1 p-4"
            >
              <div class="text-xs font-medium text-ink-gray-5">
                {{ __('Signed in as') }}
              </div>
              <div class="mt-1 truncate text-sm font-medium text-ink-gray-9">
                {{ currentUser.email }}
              </div>
            </div>
            <div
              class="rounded-6 border border-outline-gray-1 bg-surface-gray-1 p-4"
            >
              <div class="text-xs font-medium text-ink-gray-5">
                {{ __('Site') }}
              </div>
              <div class="mt-1 truncate text-sm font-medium text-ink-gray-9">
                {{ siteName }}
              </div>
            </div>
            <div
              class="rounded-6 border border-outline-gray-1 bg-surface-gray-1 p-4"
            >
              <div class="text-xs font-medium text-ink-gray-5">
                {{ __('Users loaded') }}
              </div>
              <div class="mt-1 text-sm font-medium text-ink-gray-9">
                {{ users.allUsers.length }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <Dialog
      v-model:open="showNewDialog"
      :title="__('Create Workspace')"
      :actions="[
        {
          label: __('Create'),
          variant: 'solid',
          onClick: ({ close }) => {
            createCanvas(close)
          },
        },
      ]"
    >
      <div class="space-y-3">
        <FormControl
          v-model="canvasTitle"
          type="text"
          :label="__('Title')"
          :placeholder="__('Untitled diagram')"
        />
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Badge,
  Button,
  Dialog,
  FormControl,
  PageHeader,
  toast,
} from 'frappe-ui'
import { sessionStore } from '@/stores/session'
import { usersStore } from '@/stores/users'
import { translate } from '@/translation'

const session = sessionStore()
const users = usersStore()

const showNewDialog = ref(false)
const canvasTitle = ref('')

const currentUser = computed(() => users.getUser(session.user))
const siteName = computed(() => window.site_name || 'localhost')
const frappeVersion = computed(
  () => `Frappe ${window.frappe_version || 'v16'}`,
)

function showSampleToast() {
  toast.success(translate('frappe-ui is wired and ready!'))
}

function createCanvas(close: () => void) {
  const title = canvasTitle.value.trim() || translate('Untitled diagram')
  toast.info(translate('Ready to wire "{0}" to your DocType', [title]))
  canvasTitle.value = ''
  close()
}
</script>
