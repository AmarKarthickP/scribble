<template>
	<SettingsHeader
		title="Profile"
		description="Manage your profile details and Scribble account session."
	>
		<template #actions>
			<Badge
				v-if="isDirty && !isReadOnlyProfile"
				variant="subtle"
				theme="amber"
				size="sm"
				label="Not Saved"
			/>
			<Button
				v-if="isDirty && !isReadOnlyProfile"
				variant="solid"
				theme="gray"
				size="sm"
				label="Save"
				:loading="isSaving"
				@click="saveProfile"
			/>
		</template>
	</SettingsHeader>

	<SettingsBody>
		<div class="space-y-6 pt-6">
			<!-- Profile Summary Card -->
			<div class="flex flex-wrap items-center justify-between gap-4 rounded-4 border border-outline-gray-1 bg-surface-sidebar p-4">
				<div class="flex items-center gap-3.5 min-w-0">
					<Avatar
						:image="currentUserAvatar"
						:label="displayFullName"
						size="2xl"
						theme="blue"
					/>
					<div class="min-w-0 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="text-base font-semibold text-ink-gray-9 truncate">
								{{ displayFullName }}
							</span>
							<Badge
								v-if="roleLabel"
								:label="roleLabel"
								variant="subtle"
								:theme="isAdmin ? 'violet' : 'gray'"
								size="sm"
							/>
						</div>
						<div class="text-sm text-ink-gray-6 truncate">
							{{ currentUser.email || currentUser.name }}
						</div>
					</div>
				</div>
			</div>

			<Alert
				v-if="isReadOnlyProfile"
				title="Profile fields are read-only"
				description="Your Frappe account does not have permission to edit User profile details directly."
				theme="blue"
			/>

			<!-- Editable Name Fields -->
			<div class="space-y-1">
				<h3 class="text-base font-semibold text-ink-gray-9">Personal Details</h3>
				<p class="text-sm text-ink-gray-6">
					Update how your name appears in spaces and collaboration avatars.
				</p>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<TextInput
					v-model="draftFirstName"
					label="First Name"
					variant="outline"
					placeholder="First name"
					:disabled="isReadOnlyProfile"
					@keydown.enter.prevent="saveProfile"
				/>
				<TextInput
					v-model="draftLastName"
					label="Last Name"
					variant="outline"
					placeholder="Last name"
					:disabled="isReadOnlyProfile"
					@keydown.enter.prevent="saveProfile"
				/>
			</div>

			<Divider />

			<!-- Account Info -->
			<div>
				<h3 class="text-base font-semibold text-ink-gray-9 mb-2">Account Information</h3>
				<SettingsRow
					title="Email Address"
					description="Primary email linked to your Frappe user."
				>
					<span class="text-sm text-ink-gray-7">
						{{ currentUser.email || currentUser.name }}
					</span>
				</SettingsRow>
				<Divider />
				<SettingsRow
					title="Language"
					description="Preferred interface language on your User record."
				>
					<Badge
						:label="currentUser.language || 'en'"
						variant="subtle"
						theme="gray"
						size="sm"
					/>
				</SettingsRow>
				<Divider />
				<SettingsRow
					title="Timezone"
					description="Active user or system timezone."
				>
					<span class="text-sm text-ink-gray-7">
						{{ activeTimezone }}
					</span>
				</SettingsRow>
			</div>

			<Divider />

			<!-- Session / Sign Out -->
			<SettingsRow
				title="Sign Out"
				description="End your current Frappe session and return to the login screen."
			>
				<Button
					variant="outline"
					theme="red"
					size="sm"
					label="Sign Out"
					icon-left="lucide-log-out"
					:loading="session.logout.loading"
					@click="handleSignOut"
				/>
			</SettingsRow>
		</div>
	</SettingsBody>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
	Alert,
	Avatar,
	Badge,
	Button,
	Divider,
	SettingsBody,
	SettingsHeader,
	SettingsRow,
	TextInput,
	frappeRequest,
	toast,
} from 'frappe-ui'
import defaultAvatar from '@/assets/people/amar-karthick-p.png'
import { closeSettings } from '@/composables/useSettingsDialog'
import { sessionStore } from '@/stores/session'
import { usersStore } from '@/stores/users'

const session = sessionStore()
const users = usersStore()

const currentUser = computed(() => users.getUser('sessionUser'))
const isAdmin = computed(() => users.isAdmin('sessionUser'))
const roleLabel = computed(() => currentUser.value.role || currentUser.value.user_type || 'User')
const currentUserAvatar = computed(() => currentUser.value.user_image || defaultAvatar)

const activeTimezone = computed(
	() =>
		window.timezone?.user ||
		window.timezone?.system ||
		Intl.DateTimeFormat().resolvedOptions().timeZone ||
		'UTC',
)

const draftFirstName = ref(currentUser.value.first_name ?? '')
const draftLastName = ref(currentUser.value.last_name ?? '')
const isSaving = ref(false)
const isReadOnlyProfile = ref(false)

const displayFullName = computed(() => {
	const combined = [draftFirstName.value.trim(), draftLastName.value.trim()]
		.filter(Boolean)
		.join(' ')
	return combined || currentUser.value.full_name || currentUser.value.name
})

const isDirty = computed(() => {
	return (
		draftFirstName.value.trim() !== (currentUser.value.first_name ?? '').trim() ||
		draftLastName.value.trim() !== (currentUser.value.last_name ?? '').trim()
	)
})

watch(
	() => [currentUser.value.first_name, currentUser.value.last_name] as const,
	([first, last]) => {
		if (!isSaving.value) {
			draftFirstName.value = first ?? ''
			draftLastName.value = last ?? ''
		}
	},
)

async function saveProfile() {
	if (!isDirty.value || isSaving.value || isReadOnlyProfile.value) return
	const firstName = draftFirstName.value.trim()
	const lastName = draftLastName.value.trim()
	if (!firstName) {
		toast.warning('First name cannot be empty')
		return
	}

	isSaving.value = true
	try {
		await frappeRequest({
			url: 'frappe.client.set_value',
			method: 'POST',
			params: {
				doctype: 'User',
				name: currentUser.value.name,
				fieldname: {
					first_name: firstName,
					last_name: lastName,
				},
			},
		})
		const userRecord = users.getUser('sessionUser')
		userRecord.first_name = firstName
		userRecord.last_name = lastName
		userRecord.full_name = [firstName, lastName].filter(Boolean).join(' ')
		await users.users.reload().catch(() => undefined)
		toast.success('Profile updated successfully')
	} catch (err) {
		const excType = (err as { exc_type?: string; status?: number })?.exc_type
		const status = (err as { status?: number })?.status
		if (excType === 'PermissionError' || status === 403) {
			isReadOnlyProfile.value = true
			draftFirstName.value = currentUser.value.first_name ?? ''
			draftLastName.value = currentUser.value.last_name ?? ''
			toast.info('Profile editing is restricted for your role')
		} else {
			toast.error('Could not update profile')
		}
	} finally {
		isSaving.value = false
	}
}

function handleSignOut() {
	closeSettings()
	session.logout.submit()
}
</script>
