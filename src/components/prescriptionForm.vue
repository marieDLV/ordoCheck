<template>
  <v-card class="pa-4">
    <v-card-title class="text-h6 mb-2">Nouvelle ordonnance</v-card-title>
    <v-form @submit.prevent="submit">
      <v-file-input
        accept="image/*"
        capture="environment"
        clearable
        label="Photo de l'ordonnance"
        prepend-icon="mdi-camera"
        :model-value="prescriptionImage"
        @update:model-value="onPrescriptionImageChange"
      />
      <v-img
        v-if="prescriptionImagePreview"
        class="mb-3"
        cover
        height="180"
        :src="prescriptionImagePreview"
      />
      <div class="d-flex align-center ga-2 mb-3">
        <v-btn
          color="secondary"
          :disabled="!prescriptionImage || isScanningPrescription"
          :loading="isScanningPrescription"
          prepend-icon="mdi-text-recognition"
          @click="scanPrescriptionImage"
        >Analyser la photo</v-btn>
        <span v-if="isScanningPrescription" class="text-caption text-medium-emphasis">
          {{ Math.round(scanProgress * 100) }}%
        </span>
      </div>
      <v-alert v-if="scanMessage" class="mb-3" density="compact" type="success">
        {{ scanMessage }}
      </v-alert>
      <v-alert v-if="scanError" class="mb-3" density="compact" type="warning">
        {{ scanError }}
      </v-alert>
      <v-text-field v-model.trim="medicament" label="Nom du médicament" required />
      <v-text-field v-model="date" label="Date de l'ordonnance" required type="date" />
      <v-text-field v-model.number="posologie" label="Posologie (mg/prise)" required type="number" />
      <v-text-field v-model.number="prisesParJour" label="Nombre de prises/jour" required type="number" />
      <v-text-field v-model.number="duree" label="Durée (jours)" required type="number" />
      <v-checkbox v-model="chevauchementAutorise" label="Chevauchement autorisé" />
      <v-btn color="primary" type="submit">Ajouter</v-btn>
      <div v-if="hasSubmitted" class="mt-4">
        <v-alert dense type="info">
          Tu prends {{ prisesParJour }} gélule(s) par jour, ton traitement se termine le {{ formatDate(dateFin) }}.
          Renouvellement à prévoir à partir du {{ formatDate(dateRenouvellement) }}.
        </v-alert>
      </div>
    </v-form>
  </v-card>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, ref } from 'vue'
  import { recognize } from 'tesseract.js'
  import { usePrescriptions } from '../composables/usePrescriptions'

  const { addPrescription, validatePrescription, getDateFin, getDateRenouvellement } = usePrescriptions()

  const today = new Date().toISOString().split('T')[0]
  const medicament = ref('')
  const date = ref(today)
  const posologie = ref(20)
  const prisesParJour = ref(1)
  const duree = ref(28)
  const chevauchementAutorise = ref(false)
  const prescriptionImage = ref<File | null>(null)
  const prescriptionImagePreview = ref<string | null>(null)
  const isScanningPrescription = ref(false)
  const scanProgress = ref(0)
  const scanMessage = ref('')
  const scanError = ref('')

  const quantite = computed(() => prisesParJour.value * duree.value)
  const dateFin = computed(() => {
    const val = date.value ? getDateFin(date.value, duree.value) : ''
    return val ?? ''
  })
  const dateRenouvellement = computed(() => {
    const val = dateFin.value ? getDateRenouvellement(dateFin.value) : ''
    return val ?? ''
  })

  const hasSubmitted = ref(false)

  onBeforeUnmount(() => {
    clearPrescriptionImage()
  })

  function onPrescriptionImageChange (value: File | File[] | null) {
    const file = Array.isArray(value) ? value[0] ?? null : value
    prescriptionImage.value = file
    scanMessage.value = ''
    scanError.value = ''
    scanProgress.value = 0

    if (prescriptionImagePreview.value) {
      URL.revokeObjectURL(prescriptionImagePreview.value)
      prescriptionImagePreview.value = null
    }

    if (file) {
      prescriptionImagePreview.value = URL.createObjectURL(file)
    }
  }

  function clearPrescriptionImage () {
    prescriptionImage.value = null
    if (prescriptionImagePreview.value) {
      URL.revokeObjectURL(prescriptionImagePreview.value)
      prescriptionImagePreview.value = null
    }
  }

  async function scanPrescriptionImage () {
    if (!prescriptionImage.value) return

    isScanningPrescription.value = true
    scanProgress.value = 0
    scanMessage.value = ''
    scanError.value = ''

    try {
      const result = await recognize(prescriptionImage.value, 'fra+eng', {
        logger: event => {
          if (event.status === 'recognizing text') {
            scanProgress.value = event.progress
          }
        },
      })
      const detectedFields = applyExtractedPrescriptionText(result.data.text)
      if (detectedFields.length === 0) {
        scanError.value = 'Aucun champ reconnu automatiquement. Tu peux compléter ou corriger les valeurs manuellement.'
        return
      }
      scanMessage.value = `Champs détectés : ${detectedFields.join(', ')}. Vérifie les valeurs avant ajout.`
    } catch {
      scanError.value = 'Analyse impossible pour cette photo. Essaie une image plus nette ou complète les champs manuellement.'
    } finally {
      isScanningPrescription.value = false
    }
  }

  function applyExtractedPrescriptionText (text: string): string[] {
    const detectedFields: string[] = []
    const normalizedText = normalizeOcrText(text)
    const extractedMedicament = extractMedicament(text)
    const extractedDate = extractDate(normalizedText)
    const extractedPosologie = extractNumber(normalizedText, [
      /(?:posologie|dosage)\D{0,20}(\d+(?:[,.]\d+)?)\s*(?:mg|milligrammes?)/i,
      /(\d+(?:[,.]\d+)?)\s*(?:mg|milligrammes?)/i,
    ])
    const extractedPrisesParJour = extractNumber(normalizedText, [
      /(\d+)\s*(?:prises?|gelules?|comprime?s?|fois|x)\s*(?:par|\/)?\s*(?:jour|j)\b/i,
      /(?:matin|midi|soir)\D{0,20}(\d+)\s*(?:prises?|gelules?|comprime?s?)/i,
    ]) ?? extractDailySchedule(normalizedText)
    const extractedDuree = extractNumber(normalizedText, [
      /(?:duree|pendant|pour)\D{0,20}(\d+)\s*(?:jours?|j)\b/i,
      /(\d+)\s*(?:jours?|j)\b/i,
    ])

    if (extractedMedicament) {
      medicament.value = extractedMedicament
      detectedFields.push('médicament')
    }
    if (extractedDate) {
      date.value = extractedDate
      detectedFields.push('date')
    }
    if (extractedPosologie && extractedPosologie > 0) {
      posologie.value = extractedPosologie
      detectedFields.push('posologie')
    }
    if (extractedPrisesParJour && extractedPrisesParJour > 0) {
      prisesParJour.value = extractedPrisesParJour
      detectedFields.push('prises/jour')
    }
    if (extractedDuree && extractedDuree > 0) {
      duree.value = extractedDuree
      detectedFields.push('durée')
    }

    return detectedFields
  }

  function normalizeOcrText (text: string): string {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
  }

  function extractMedicament (text: string): string | null {
    const lines = text
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)
    const labeledLine = lines.find(line => /(?:medicament|traitement|specialite|prescription)\s*[:\-]/i.test(normalizeOcrText(line)))
    const value = labeledLine?.split(/[:\-]/).slice(1).join('-').trim()
    if (value && isLikelyMedicamentLine(value)) {
      return cleanMedicamentName(value)
    }

    const lineWithDosage = lines.find(line => /\b\d+(?:[,.]\d+)?\s*(?:mg|g|ml|µg|mcg)\b/i.test(line) && isLikelyMedicamentLine(line))
    return lineWithDosage ? cleanMedicamentName(lineWithDosage) : null
  }

  function isLikelyMedicamentLine (line: string): boolean {
    const normalizedLine = normalizeOcrText(line)
    return !/(?:date|duree|pendant|posologie|matin|midi|soir|jour|renouvellement|ordonnance|docteur|medecin)/i.test(normalizedLine)
  }

  function cleanMedicamentName (line: string): string {
    return line
      .replace(/\s+/g, ' ')
      .replace(/[;,.]$/, '')
      .trim()
  }

  function extractDate (text: string): string | null {
    const dateMatch = text.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/)
    if (!dateMatch) return null

    const [, rawDay, rawMonth, rawYear] = dateMatch
    if (!rawDay || !rawMonth || !rawYear) return null

    const day = Number(rawDay)
    const month = Number(rawMonth)
    const year = Number(rawYear.length === 2 ? `20${rawYear}` : rawYear)

    if (day < 1 || day > 31 || month < 1 || month > 12 || year < 2000) return null
    return `${year}-${rawMonth.padStart(2, '0')}-${rawDay.padStart(2, '0')}`
  }

  function extractNumber (text: string, patterns: RegExp[]): number | null {
    for (const pattern of patterns) {
      const match = text.match(pattern)
      const value = match?.[1]
      if (!value) continue

      const parsedValue = Number(value.replace(',', '.'))
      if (Number.isFinite(parsedValue)) {
        return parsedValue
      }
    }
    return null
  }

  function extractDailySchedule (text: string): number | null {
    const matches = [
      ...text.matchAll(/(\d+)\s*(?:le\s*)?(?:matin|midi|soir)/gi),
      ...text.matchAll(/(?:matin|midi|soir)\s*[:\-]?\s*(\d+)/gi),
    ]
    const total = matches.reduce((sum, match) => sum + Number(match[1] ?? 0), 0)
    return total > 0 ? total : null
  }

  function submit () {
    hasSubmitted.value = true
    const id = Date.now().toString()
    addPrescription({
      id,
      medicament: medicament.value.trim(),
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
    medicament.value = ''
    date.value = today
    posologie.value = 20
    prisesParJour.value = 1
    duree.value = 28
    chevauchementAutorise.value = false
    clearPrescriptionImage()
    scanMessage.value = ''
    scanError.value = ''
    scanProgress.value = 0
  }
  function formatDate (dateStr: string | undefined): string {
    if (!dateStr) return ''
    const [year, month, day] = dateStr.split('-')
    if (!year || !month || !day) return dateStr
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`
  }
</script>
