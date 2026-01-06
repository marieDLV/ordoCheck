<template>
  <v-container>
    <PrescriptionForm />
    <PrescriptionList />
  </v-container>
</template>

<script setup lang="ts">
  import PrescriptionForm from '../components/prescriptionForm.vue'
  import PrescriptionList from '../components/prescriptionList.vue'
</script>
