<template>
  <div class="relative flex h-full bg-surface-gray-1">
    <Sidebar
      v-model:collapsed="isCollapsed"
      collapsible
      class="border-r border-outline-gray-1"
    >
      <div class="flex h-full flex-col p-2">
        <Dropdown :options="userMenuOptions" class="w-full">
          <template #default="{ open }">
            <button
              type="button"
              class="flex h-10 w-full items-center rounded-4 px-1.5 text-left transition hover:bg-surface-gray-2"
              :class="open ? 'bg-surface-gray-2' : ''"
            >
              <Avatar
                size="md"
                shape="square"
                :image="currentUser.user_image || undefined"
                :label="currentUser.full_name"
                class="shrink-0"
              />
              <div
                v-if="!isCollapsed"
                class="ml-2 flex min-w-0 flex-1 items-center justify-between"
              >
                <div class="min-w-0">
                  <div class="truncate text-sm font-semibold text-ink-gray-9">
                    {{ __('Scribble') }}
                  </div>
                  <div class="truncate text-xs text-ink-gray-5">
                    {{ currentUser.full_name }}
                  </div>
                </div>
                <LucideChevronsUpDown
                  class="ml-1 size-4 shrink-0 text-ink-gray-5"
                />
              </div>
            </button>
          </template>
        </Dropdown>

        <div class="mt-3 flex flex-1 flex-col gap-1 overflow-y-auto">
          <SidebarLabel v-if="!isCollapsed" class="mb-1">
            {{ __('Workspace') }}
          </SidebarLabel>
          <SidebarItem
            :label="__('Home')"
            :route="{ name: 'Home' }"
            :active="route.name === 'Home'"
            icon="lucide-home"
          />
        </div>

        <div class="mt-auto flex flex-col gap-1 pt-2">
          <SidebarItem
            :label="
              resolvedColorScheme === 'dark'
                ? __('Light mode')
                : __('Dark mode')
            "
            :icon="
              resolvedColorScheme === 'dark' ? 'lucide-sun' : 'lucide-moon'
            "
            @click="toggleColorScheme"
          />
          <SidebarCollapseToggle />
        </div>
      </div>
    </Sidebar>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  Avatar,
  Dropdown,
  Sidebar,
  SidebarCollapseToggle,
  SidebarItem,
  SidebarLabel,
  useColorScheme,
  type DropdownOptions,
} from 'frappe-ui'
import { sessionStore } from '@/stores/session'
import { usersStore } from '@/stores/users'
import { translate } from '@/translation'

const route = useRoute()
const session = sessionStore()
const users = usersStore()
const isCollapsed = ref<boolean | null>(false)

const { resolvedColorScheme, setColorScheme } = useColorScheme()

const currentUser = computed(() => users.getUser(session.user))

function toggleColorScheme() {
  setColorScheme(resolvedColorScheme.value === 'dark' ? 'light' : 'dark')
}

const userMenuOptions = computed<DropdownOptions>(() => [
  {
    group: currentUser.value.email,
    options: [
      {
        label: translate('Switch to Desk'),
        icon: 'lucide-layout-grid',
        onClick: () => {
          window.location.href = '/app'
        },
      },
      {
        label: translate('Log out'),
        icon: 'lucide-log-out',
        onClick: () => session.logout.submit({}),
      },
    ],
  },
])
</script>
