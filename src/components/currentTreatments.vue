<template>
  <div>
    <v-card class="pa-4 mb-4" variant="tonal">
      <div class="d-flex align-center justify-space-between mb-3">
        <div>
          <div class="text-overline text-medium-emphasis">Aujourd'hui</div>
          <h1 class="text-h6">Traitements en cours</h1>
        </div>
        <v-chip color="primary" prepend-icon="mdi-pill" variant="flat">
          {{ currentPrescriptions.length }} actif(s)
        </v-chip>
      </div>

      <div v-if="priorityReminders.length" class="mb-3">
        <v-alert
          v-for="reminder in priorityReminders"
          :key="reminder.id"
          class="mb-2"
          density="comfortable"
          :icon="reminder.type === 'presentation_pharmacie' ? 'mdi-pharmacy' : 'mdi-calendar-clock'"
          :type="reminder.severity"
        >
          <div class="d-flex align-center justify-space-between ga-3">
            <span>{{ reminder.message }}</span>
            <v-btn size="small" variant="text" @click="openPrescription(reminder.prescriptionId)">Voir</v-btn>
          </div>
        </v-alert>
      </div>

      <v-alert v-if="currentPrescriptions.length === 0" density="compact" type="info" variant="tonal">
        Aucun traitement en cours aujourd'hui.
      </v-alert>

      <v-row v-else dense>
        <v-col v-for="p in currentPrescriptions" :key="p.id" cols="12" md="6">
          <v-card class="pa-3" variant="flat">
            <div class="d-flex align-start justify-space-between ga-3">
              <div>
                <div class="text-subtitle-1 font-weight-bold">{{ p.medicament || 'Médicament non renseigné' }}</div>
                <div class="text-body-2 text-medium-emphasis">
                  {{ p.posologie }}{{ p.posologieUnite }} x {{ p.prisesParJour }}/jour
                </div>
              </div>
              <v-chip :color="daysRemaining(p.dateFin) <= 1 ? 'warning' : 'success'" size="small" variant="tonal">
                {{ daysRemaining(p.dateFin) }} j restant(s)
              </v-chip>
            </div>
            <v-divider class="my-3" />
            <div class="d-flex justify-space-between text-caption text-medium-emphasis">
              <span>Fin {{ formatDate(p.dateFin) }}</span>
              <span>Renouv. {{ formatDate(p.dateRenouvellement) }}</span>
            </div>
            <div class="d-flex align-center justify-space-between mt-3">
              <span class="text-caption">Reste après traitement : {{ p.stockRestant }} {{ formatUnit(p.formeUnite, p.stockRestant) }}</span>
              <v-btn size="small" variant="text" @click="openPrescription(p.id)">Modifier</v-btn>
            </div>
          </v-card>
        </v-col>
      </v-row>
    </v-card>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import { usePrescriptions } from '../composables/usePrescriptions'

  const emit = defineEmits<{
    edit: []
  }>()

  const { currentPrescriptions, reminders, editPrescription } = usePrescriptions()

  const priorityReminders = computed(() => reminders.value.slice(0, 3))

  function openPrescription (id: string) {
    editPrescription(id)
    emit('edit')
  }

  function daysRemaining (dateStr: string): number {
    const today = new Date()
    const endDate = new Date(dateStr)
    return Math.max(0, Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 3600 * 24)))
  }

  function formatDate (dateStr: string | undefined): string {
    if (!dateStr) return ''
    const [year, month, day] = dateStr.split('-')
    if (!year || !month || !day) return dateStr
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`
  }

  function formatUnit (unit: string, quantity: number): string {
    if (quantity > 1 && unit === 'comprimé') return 'comprimés'
    if (quantity > 1 && unit === 'gélule') return 'gélules'
    if (quantity > 1 && unit === 'unité') return 'unités'
    return unit
  }
</script>
