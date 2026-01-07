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
  </v-row>
  <v-list>
    <v-list-item v-for="p in filteredPrescriptions" :key="p.id">
      <v-list-item-content>
        <div>
          <v-chip class="mr-2" :color="statusColor(p.status)" small>
            <v-icon left size="16">{{ statusIcon(p.status) }}</v-icon>
            {{ statusLabel(p.status) }}
          </v-chip>
          <strong>{{ p.date }}</strong> - {{ p.posologie }}mg x {{ p.prisesParJour }} prises/jour, {{ p.duree }} jours
          <br>
          Fin: {{ p.dateFin }} | Renouvellement: {{ p.dateRenouvellement }} | Total: {{ p.quantite }} gélules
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
        <v-btn icon @click="removePrescription(p.id)">
          <v-icon>mdi-delete</v-icon>
        </v-btn>
      </v-list-item-action>
    </v-list-item>
  </v-list>
</template>

<script setup lang="ts">
  import type { PrescriptionStatus } from '../interfaces/prescriptions'
  import { computed, ref } from 'vue'
  import { usePrescriptions } from '../composables/usePrescriptions'

  const { sortedPrescriptions, removePrescription } = usePrescriptions()

  const statusOptions = [
    { value: 'all', title: 'Toutes' },
    { value: 'conforme', title: 'Conforme' },
    { value: 'a_verifier', title: 'À vérifier' },
    { value: 'non_conforme', title: 'Non conforme' },
  ]
  const selectedStatus = ref('all')

  const filteredPrescriptions = computed(() => {
    if (selectedStatus.value === 'all') return sortedPrescriptions.value
    return sortedPrescriptions.value.filter(p => p.status === selectedStatus.value)
  })

  function statusColor (status: PrescriptionStatus) {
    if (status === 'conforme') return 'success'
    if (status === 'a_verifier') return 'warning'
    return 'error'
  }
  function statusIcon (status: PrescriptionStatus) {
    if (status === 'conforme') return 'mdi-check-circle'
    if (status === 'a_verifier') return 'mdi-alert'
    return 'mdi-close-circle'
  }
  function statusLabel (status: PrescriptionStatus) {
    if (status === 'conforme') return 'Conforme'
    if (status === 'a_verifier') return 'À vérifier'
    return 'Non conforme'
  }
</script>
