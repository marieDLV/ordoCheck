<template>
  <div>
    <v-alert v-if="status === 'non_conforme'" dense type="error">
      <div v-for="m in motifs" :key="m">{{ m }}</div>
      <span v-if="motifs.length === 0">Non conforme</span>
    </v-alert>
    <v-alert v-else-if="status === 'a_verifier'" dense type="warning">
      <div v-for="m in motifs" :key="m">{{ m }}</div>
      <span v-if="motifs.length === 0">À vérifier</span>
    </v-alert>
    <v-alert v-else dense type="success">
      Conforme
    </v-alert>
  </div>
</template>

<script setup lang="ts">
  import type { PrescriptionStatus } from '../interfaces/prescriptions'
  defineProps<{ status: PrescriptionStatus, motifs: string[] }>()
</script>
