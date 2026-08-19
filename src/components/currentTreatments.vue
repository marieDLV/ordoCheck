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

      <v-btn-toggle v-model="viewMode" class="mb-3" density="comfortable" divided mandatory variant="outlined">
        <v-btn value="quick">
          <v-icon start>mdi-eye</v-icon>
          Lecture rapide
        </v-btn>
        <v-btn value="detail">
          <v-icon start>mdi-format-list-bulleted</v-icon>
          Détail
        </v-btn>
      </v-btn-toggle>

      <div v-if="priorityReminders.length" class="mb-3">
        <v-alert
          v-for="reminder in priorityReminders"
          :key="reminder.id"
          class="mb-2"
          density="comfortable"
          :icon="reminderIcon(reminder.type)"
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

      <div v-else-if="viewMode === 'quick'">
        <v-card class="pa-3 mb-3" :color="quickAction.color" variant="tonal">
          <div class="d-flex align-center ga-3">
            <v-avatar :color="quickAction.color" variant="flat">
              <v-icon>{{ quickAction.icon }}</v-icon>
            </v-avatar>
            <div>
              <div class="text-caption text-medium-emphasis">À surveiller</div>
              <div class="text-subtitle-1 font-weight-bold">{{ quickAction.title }}</div>
              <div class="text-body-2">{{ quickAction.subtitle }}</div>
            </div>
          </div>
        </v-card>

        <v-row dense>
          <v-col cols="6">
            <v-card class="pa-3 h-100" color="primary" variant="tonal">
              <v-icon class="mb-2">mdi-pill</v-icon>
              <div class="text-h6">{{ currentPrescriptions.length }}</div>
              <div class="text-caption">traitement(s) actif(s)</div>
            </v-card>
          </v-col>
          <v-col cols="6">
            <v-card class="pa-3 h-100" :color="nextRenewalColor" variant="tonal">
              <v-icon class="mb-2">mdi-calendar-clock</v-icon>
              <div class="text-h6">{{ nextRenewalLabel }}</div>
              <div class="text-caption">prochain renouvellement</div>
            </v-card>
          </v-col>
        </v-row>

        <v-list class="mt-3" density="compact">
          <v-list-item v-for="p in currentPrescriptions" :key="p.id" rounded="lg" @click="openPrescription(p.id)">
            <template #prepend>
              <v-avatar :color="treatmentColor(p.dateFin)" variant="tonal">
                <v-icon>{{ treatmentIcon(p.dateFin) }}</v-icon>
              </v-avatar>
            </template>
            <v-list-item-title>{{ p.medicament || 'Médicament non renseigné' }}</v-list-item-title>
            <v-list-item-subtitle>
              {{ p.posologie }}{{ p.posologieUnite }} x {{ p.prisesParJour }}/jour · {{ daysRemaining(p.dateFin) }} j restant(s)
            </v-list-item-subtitle>
            <template #append>
              <v-icon>mdi-chevron-right</v-icon>
            </template>
          </v-list-item>
        </v-list>
      </div>

      <v-row v-else dense>
        <v-col v-for="p in currentPrescriptions" :key="p.id" cols="12" md="6">
          <v-card class="pa-3" variant="flat">
            <div class="d-flex align-start justify-space-between ga-3">
              <div>
                <div class="d-flex align-center ga-2">
                  <v-icon :color="treatmentColor(p.dateFin)">{{ treatmentIcon(p.dateFin) }}</v-icon>
                  <div class="text-subtitle-1 font-weight-bold">{{ p.medicament || 'Médicament non renseigné' }}</div>
                </div>
                <div class="text-body-2 text-medium-emphasis">
                  {{ p.posologie }}{{ p.posologieUnite }} x {{ p.prisesParJour }}/jour
                </div>
              </div>
              <v-chip :color="treatmentColor(p.dateFin)" :prepend-icon="treatmentIcon(p.dateFin)" size="small" variant="tonal">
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
  import type { Prescription, PrescriptionReminder } from '../interfaces/prescriptions'
  import { computed, ref } from 'vue'
  import { usePrescriptions } from '../composables/usePrescriptions'

  const emit = defineEmits<{
    edit: []
  }>()

  const { currentPrescriptions, reminders, editPrescription } = usePrescriptions()
  const viewMode = ref<'quick' | 'detail'>('quick')

  const priorityReminders = computed(() => reminders.value.slice(0, 3))
  const nextRenewal = computed(() => reminders.value.find(reminder => reminder.type === 'renouvellement'))
  const nextRenewalLabel = computed(() => nextRenewal.value ? formatDate(nextRenewal.value.date) : 'RAS')
  const nextRenewalColor = computed(() => nextRenewal.value ? reminderColor(nextRenewal.value) : 'success')
  const quickAction = computed(() => {
    const reminder = priorityReminders.value[0]
    if (reminder) {
      return {
        icon: reminderIcon(reminder.type),
        color: reminderColor(reminder),
        title: reminder.type === 'presentation_pharmacie' ? 'Pharmacie' : 'Renouvellement',
        subtitle: reminder.message,
      }
    }

    const soonestTreatment = [...currentPrescriptions.value].sort((a, b) => daysRemaining(a.dateFin) - daysRemaining(b.dateFin))[0]
    if (soonestTreatment) {
      return {
        icon: treatmentIcon(soonestTreatment.dateFin),
        color: treatmentColor(soonestTreatment.dateFin),
        title: soonestTreatment.medicament || 'Traitement en cours',
        subtitle: `${daysRemaining(soonestTreatment.dateFin)} jour(s) restant(s), renouvellement le ${formatDate(soonestTreatment.dateRenouvellement)}.`,
      }
    }

    return {
      icon: 'mdi-check-circle',
      color: 'success',
      title: 'Rien à signaler',
      subtitle: 'Aucun traitement actif ni rappel prioritaire aujourd’hui.',
    }
  })

  function openPrescription (id: string) {
    editPrescription(id)
    emit('edit')
  }

  function daysRemaining (dateStr: string): number {
    const today = new Date()
    const endDate = new Date(dateStr)
    return Math.max(0, Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 3600 * 24)))
  }

  function reminderIcon (type: PrescriptionReminder['type']): string {
    return type === 'presentation_pharmacie' ? 'mdi-pharmacy' : 'mdi-calendar-clock'
  }

  function reminderColor (reminder: PrescriptionReminder): string {
    if (reminder.severity === 'error') return 'error'
    if (reminder.severity === 'warning') return 'warning'
    return reminder.type === 'presentation_pharmacie' ? 'teal' : 'primary'
  }

  function treatmentIcon (dateFin: Prescription['dateFin']): string {
    const remainingDays = daysRemaining(dateFin)
    if (remainingDays <= 1) return 'mdi-timer-sand'
    if (remainingDays <= 5) return 'mdi-calendar-clock'
    return 'mdi-pill'
  }

  function treatmentColor (dateFin: Prescription['dateFin']): string {
    const remainingDays = daysRemaining(dateFin)
    if (remainingDays <= 1) return 'warning'
    if (remainingDays <= 5) return 'primary'
    return 'success'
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
