<template>
  <v-row class="mb-2 mt-2">
    <v-col cols="12" sm="6">
      <v-select
        v-model="selectedStatus"
        dense
        :items="statusOptions"
        label="Filtrer par statut"
        outlined
      />
    </v-col>
    <v-col cols="12" sm="6">
      <v-text-field
        v-model="search"
        clearable
        density="compact"
        label="Rechercher un médicament"
        prepend-inner-icon="mdi-magnify"
      />
    </v-col>
  </v-row>
  <v-list>
    <v-list-item v-for="p in filteredPrescriptions" :key="p.id">
      <v-list-item-content>
        <div>
          <v-chip class="mr-2" :color="STATUS_COLOR[p.status]" small>
            <v-icon left size="16">{{ STATUS_ICON[p.status] }}</v-icon>
            {{ STATUS_LABEL[p.status] }}
          </v-chip>
          <strong>{{ p.medicament || 'Médicament non renseigné' }}</strong>
          <span class="text-medium-emphasis"> - début {{ formatDate(p.date) }}</span>
          <br>
          Ordonnance: {{ formatDate(p.dateOrdonnance) }} | Délivrance: {{ p.dateDelivrancePharmacie ? formatDate(p.dateDelivrancePharmacie) : 'non renseignée' }}
          <br>
          {{ p.posologie }}{{ p.posologieUnite }} x {{ p.prisesParJour }} prises/jour, {{ p.duree }} jours
          <br>
          Fin: {{ formatDate(p.dateFin) }} | Renouvellement: {{ formatDate(p.dateRenouvellement) }} | Total: {{ p.quantite }} {{ formatUnit(p.formeUnite, p.quantite) }}
          <br>
          Boîtes: {{ p.boitesNecessaires }} x {{ p.quantiteParBoite }} | Reste: {{ p.stockRestant }} {{ formatUnit(p.formeUnite, p.stockRestant) }}
          <div v-if="Array.isArray(p.motifs) && p.motifs.length > 0">
            <v-alert
              v-for="m in p.motifs || []"
              :key="m"
              class="mt-1"
              dense
              type="warning"
            >{{ m }}</v-alert>
          </div>
        </div>
      </v-list-item-content>
      <v-list-item-action>
        <v-btn aria-label="Modifier l’ordonnance" icon @click="openPrescriptionEdition(p.id)">
          <v-icon>mdi-pencil</v-icon>
        </v-btn>
        <v-btn aria-label="Supprimer l’ordonnance" icon @click="askRemovePrescription(p.id)">
          <v-icon>mdi-delete</v-icon>
        </v-btn>
      </v-list-item-action>
    </v-list-item>
  </v-list>
  <v-dialog v-model="deleteDialog" max-width="420">
    <v-card>
      <v-card-title>Supprimer l’ordonnance ?</v-card-title>
      <v-card-text>Cette action retirera définitivement l’ordonnance de l’historique local.</v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="cancelRemovePrescription">Annuler</v-btn>
        <v-btn color="error" @click="confirmRemovePrescription">Supprimer</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
  import type { PrescriptionStatus } from '../interfaces/prescriptions'
  import { computed, ref } from 'vue'
  import { usePrescriptions } from '../composables/usePrescriptions'
  import { STATUS_COLOR, STATUS_ICON, STATUS_LABEL } from '../constants/prescriptions'

  const { sortedPrescriptions, removePrescription, editPrescription } = usePrescriptions()
  const emit = defineEmits<{
    edit: []
  }>()

  const statusOptions = [
    { value: 'all', title: 'Toutes' },
    { value: 'conforme', title: 'Conforme' },
    { value: 'a_verifier', title: 'À vérifier' },
    { value: 'non_conforme', title: 'Non conforme' },
  ]
  const selectedStatus = ref('all')
  const search = ref('')
  const deleteDialog = ref(false)
  const prescriptionToDelete = ref<string | null>(null)

  const filteredPrescriptions = computed(() => {
    const statusFilteredPrescriptions = selectedStatus.value === 'all'
      ? sortedPrescriptions.value
      : sortedPrescriptions.value.filter(p => p.status === selectedStatus.value)
    const normalizedSearch = search.value.trim().toLowerCase()

    if (!normalizedSearch) return statusFilteredPrescriptions
    return statusFilteredPrescriptions.filter(p => p.medicament.toLowerCase().includes(normalizedSearch))
  })

  function formatDate (dateStr: string | undefined) {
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

  function askRemovePrescription (id: string) {
    prescriptionToDelete.value = id
    deleteDialog.value = true
  }

  function cancelRemovePrescription () {
    prescriptionToDelete.value = null
    deleteDialog.value = false
  }

  function confirmRemovePrescription () {
    if (prescriptionToDelete.value) {
      removePrescription(prescriptionToDelete.value)
    }
    cancelRemovePrescription()
  }

  function openPrescriptionEdition (id: string) {
    editPrescription(id)
    emit('edit')
  }
</script>
