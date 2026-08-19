<template>
  <v-container>
    <CurrentTreatments />
    <PrescriptionForm />
    <PrescriptionList />
  </v-container>
</template>

<script setup lang="ts">
  import CurrentTreatments from '../components/currentTreatments.vue'
  import PrescriptionForm from '../components/prescriptionForm.vue'
  import PrescriptionList from '../components/prescriptionList.vue'
</script>
