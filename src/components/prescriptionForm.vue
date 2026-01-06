<template>
  <v-card class="pa-4">
    <v-card-title class="text-h6 mb-2">Nouvelle ordonnance</v-card-title>
    <v-form @submit.prevent="submit">
      <v-text-field v-model="date" label="Date de l'ordonnance" required type="date" />
      <v-text-field v-model.number="posologie" label="Posologie (mg/prise)" required type="number" />
      <v-text-field v-model.number="prisesParJour" label="Nombre de prises/jour" required type="number" />
      <v-text-field v-model.number="duree" label="Durée (jours)" required type="number" />
      <v-checkbox v-model="chevauchementAutorise" label="Chevauchement autorisé" />
      <v-btn color="primary" type="submit">Ajouter</v-btn>
      <AlertBanner :motifs="validation.motifs" :status="validation.status" />
      <div v-if="date && posologie && prisesParJour && duree" class="mt-4">
        <v-alert dense type="info">
          Tu prends {{ prisesParJour }} gélule(s) par jour, ton traitement se termine le {{ dateFin }}.
          Renouvellement à prévoir à partir du {{ dateRenouvellement }}.
        </v-alert>
      </div>
    </v-form>
  </v-card>
</template>

<script setup lang="ts">
  import type { Prescription } from '../interfaces/prescriptions'
  import { computed, ref } from 'vue'
  import { usePrescriptions } from '../composables/usePrescriptions'
  import AlertBanner from './alertBanner.vue'

  const { addPrescription, validatePrescription, getDateFin, getDateRenouvellement } = usePrescriptions()

  const today = new Date().toISOString().split('T')[0]
  const date = ref(today)
  const posologie = ref(20)
  const prisesParJour = ref(1)
  const duree = ref(28)
  const chevauchementAutorise = ref(false)

  const quantite = computed(() => prisesParJour.value * duree.value)
  const dateFin = computed(() => {
    const val = date.value ? getDateFin(date.value, duree.value) : ''
    return val ?? ''
  })
  const dateRenouvellement = computed(() => {
    const val = dateFin.value ? getDateRenouvellement(dateFin.value) : ''
    return val ?? ''
  })

  const validation = computed(() =>
    validatePrescription({
      id: '',
      date: date.value ?? '',
      posologie: posologie.value,
      prisesParJour: prisesParJour.value,
      duree: duree.value,
      quantite: quantite.value,
      chevauchementAutorise: chevauchementAutorise.value,
      dateFin: dateFin.value,
      dateRenouvellement: dateRenouvellement.value,
      status: 'conforme',
      motifs: [],
    }),
  )

  function submit () {
    const id = Date.now().toString()
    addPrescription({
      id,
      date: date.value ?? '',
      posologie: posologie.value,
      prisesParJour: prisesParJour.value,
      duree: duree.value,
      quantite: quantite.value,
      chevauchementAutorise: chevauchementAutorise.value,
      dateFin: dateFin.value,
      dateRenouvellement: dateRenouvellement.value,
      status: 'conforme',
      motifs: [],
    })
    // reset fields
    date.value = today
    posologie.value = 20
    prisesParJour.value = 1
    duree.value = 28
    chevauchementAutorise.value = false
  }
</script>
