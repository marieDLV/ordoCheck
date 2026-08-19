<template>
  <v-container class="pb-16">
    <v-window v-model="activeTab">
      <v-window-item value="current">
        <CurrentTreatments @edit="activeTab = 'form'" />
      </v-window-item>
      <v-window-item value="form">
        <PrescriptionForm />
      </v-window-item>
      <v-window-item value="history">
        <PrescriptionList @edit="activeTab = 'form'" />
      </v-window-item>
    </v-window>
    <v-bottom-navigation v-model="activeTab" grow mandatory>
      <v-btn value="current">
        <v-icon>mdi-pill</v-icon>
        <span>En cours</span>
      </v-btn>
      <v-btn value="form">
        <v-icon>mdi-plus-circle</v-icon>
        <span>Ajouter</span>
      </v-btn>
      <v-btn value="history">
        <v-icon>mdi-history</v-icon>
        <span>Historique</span>
      </v-btn>
    </v-bottom-navigation>
  </v-container>
</template>

<script setup lang="ts">
  import { ref } from 'vue'
  import CurrentTreatments from '../components/currentTreatments.vue'
  import PrescriptionForm from '../components/prescriptionForm.vue'
  import PrescriptionList from '../components/prescriptionList.vue'

  const activeTab = ref('current')
</script>
