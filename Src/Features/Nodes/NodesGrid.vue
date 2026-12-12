<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useNovaApp } from '../../App/context'
import UiCheckbox from '../../Components/Material/UiCheckbox.vue'
import UiIcon from '../../Components/Material/UiIcon.vue'

const { t } = useI18n()
const app = useNovaApp()
const state = app.nodes.nodesPageState
const actions = app.nodes.nodesPageActions
const busy = app.runtime.busy
</script>

<template>
  <div class="tile-grid node-grid">
    <article
      v-for="profile in state.filteredProfiles"
      :key="profile.indexId"
      class="view-tile"
      :class="{ 'is-current': profile.isCurrent, 'is-selected': state.selectedIds.includes(profile.indexId) }"
      @contextmenu.prevent="actions.openContext($event, profile)"
    >
      <button
        type="button"
        class="tile-pick"
        :data-profile-id="profile.indexId"
        :aria-pressed="Boolean(profile.isCurrent)"
        @keydown="actions.handleRowKeydown($event, profile)"
        :aria-disabled="busy"
        :title="profile.remarks || profile.address"
        @click="!busy && actions.selectProfile(profile)"
      >
        <span class="tile-title">
          <strong class="truncate">{{ profile.remarks || profile.address }}</strong>
          <UiIcon v-if="profile.isCurrent" name="check" :size="18" :label="t('nodes.current')" />
        </span>
        <small class="truncate">{{ profile.subscriptionName || profile.address }}</small>
        <span class="tile-stats">
          <span class="badge protocol-code truncate">{{ profile.protocol }}</span>
          <span :class="{ 'danger-text': profile.delay < 0, 'success-text': profile.delay > 0 }">
            {{ actions.formatDelay(profile.delay) }}<template v-if="profile.delay > 0"> ms</template>
          </span>
        </span>
      </button>
      <div class="tile-tools">
        <UiCheckbox :model-value="state.selectedIds.includes(profile.indexId)" :aria-label="profile.remarks || profile.address" @change="actions.toggleProfile(profile.indexId)" />
        <small v-if="profile.speed" class="truncate">{{ profile.speed }} MB/s</small>
        <button type="button" class="icon-btn icon-btn-small" :aria-label="t('nodes.actions')" @click="actions.openContext($event, profile)">
          <UiIcon name="dots-vertical" />
        </button>
      </div>
    </article>
  </div>
</template>
