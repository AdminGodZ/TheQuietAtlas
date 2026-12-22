<script setup lang="ts">
import { ref } from 'vue'
import { sound } from '../game/session'
import { exportSave, profile, readSave, sessionOnly, type Profile } from '../game/progress'

const pending = ref<Profile>()
const message = ref('')
const input = ref<HTMLInputElement>()
function download() {
  sound.menu('page')
  const file = new Blob([exportSave()], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'quiet-atlas-save.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
async function select() {
  const file = input.value?.files?.[0]
  if (!file) return
  input.value!.value = ''
  message.value = ''
  try {
    if (file.size > 1024 * 1024) throw new Error('File too large')
    pending.value = readSave(await file.text(), true)
    sound.menu('page')
  } catch {
    message.value = 'That file is not a compatible Quiet Atlas save.'
  }
}
function confirm() {
  if (!pending.value) return
  sound.menu('open')
  Object.assign(profile, pending.value)
  message.value = 'Save loaded.'
  pending.value = undefined
}
</script>
<template>
  <details class="progress" :open="sessionOnly">
    <summary>Transfer progress</summary>
    <p v-if="sessionOnly">This browser could not store your progress. Download a save before leaving.</p>
    <div v-if="pending">
      <p>Replace progress and settings in this browser with the selected save?</p>
      <div class="choices">
        <button @click="pending = undefined">Cancel</button>
        <button @click="confirm">Load save</button>
      </div>
    </div>
    <div v-else class="choices">
      <button @click="download">Download save</button>
      <button @click="input?.click()">Import save</button>
      <input
        type="file"
        ref="input"
        accept="application/json,.json"
        aria-label="Choose save"
        hidden
        @change="select"
      />
    </div>
    <p role="status" v-if="message">{{ message }}</p>
  </details>
</template>
<style scoped>
.progress {
  border-top: 1px solid #e6c08226;
  margin: 0;
  padding: 1.25em 0 0;
}
summary {
  font-size: 16px;
}
.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: space-evenly;
  margin-top: 12px;
}
button {
  font-size: 15px;
  padding: 9px 12px;
  border: 1px solid #e6c08270;
  border-radius: 4px;
}
button:is(:hover, :focus-visible) {
  background: #1a4047;
}
p {
  font-size: 15px;
  margin-top: 14px;
  line-height: 1.45;
  text-wrap: balance;
}
</style>
