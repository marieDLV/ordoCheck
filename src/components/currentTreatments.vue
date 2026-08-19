<template>
  <v-card class="pa-4 mb-4">
    <v-card-title class="text-h6 mb-2">Traitements en cours</v-card-title>
    <div v-if="reminders.length" class="mb-3">
      <v-alert
        v-for="reminder in reminders"
        :key="reminder.id"
        class="mb-2"
        density="compact"
        :type="reminder.severity"
      >
        {{ reminder.message }}
      </v-alert>
    </div>
    <v-alert v-if="currentPrescriptions.length === 0" density="compact" type="info" variant="tonal">
      Aucun traitement en cours aujourd'hui.
    </v-alert>
    <v-list v-else density="compact">
      <v-list-item v-for="p in currentPrescriptions" :key="p.id">
        <v-list-item-title>{{ p.medicament || 'Médicament non renseigné' }}</v-list-item-title>
        <v-list-item-subtitle>
          {{ p.posologie }}{{ p.posologieUnite }} x {{ p.prisesParJour }}/jour jusqu'au {{ formatDate(p.dateFin) }}.
          Renouvellement le {{ formatDate(p.dateRenouvellement) }}.
        </v-list-item-subtitle>
      </v-list-item>
    </v-list>
  </v-card>
</template>

<script setup lang="ts">
  import { usePrescriptions } from '../composables/usePrescriptions'

  const { currentPrescriptions, reminders } = usePrescriptions()

  function formatDate (dateStr: string | undefined): string {
    if (!dateStr) return ''
    const [year, month, day] = dateStr.split('-')
    if (!year || !month || !day) return dateStr
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`
  }
</script>
