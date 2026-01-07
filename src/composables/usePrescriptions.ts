import type { Prescription, PrescriptionValidation } from '../interfaces/prescriptions'
import { computed, ref, watch } from 'vue'

const STORAGE_KEY = 'prescriptions'

function loadPrescriptions (): Prescription[] {
  if (typeof window === 'undefined') {
    return []
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function savePrescriptions (prescriptions: Prescription[]) {
  if (typeof window === 'undefined') {
    return
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prescriptions))
  } catch {
    // ignore
  }
}

const prescriptions = ref<Prescription[]>(loadPrescriptions())
watch(prescriptions, val => savePrescriptions(val), { deep: true })

function removePrescription (id: string) {
  prescriptions.value = prescriptions.value.filter(p => p.id !== id)
}

function validatePrescription (p: Prescription): PrescriptionValidation {
  const motifs: string[] = []
  let status: 'conforme' | 'a_verifier' | 'non_conforme' = 'conforme'
  const startDate = new Date(p.date)
  const endDate = new Date(startDate)
  endDate.setDate(startDate.getDate() + p.duree - 1)

  // Durée max 28 jours
  if (p.duree > 28) {
    motifs.push('Durée supérieure à 28 jours')
    status = 'non_conforme'
  }

  // Quantité incohérente
  const quantiteCalculee = p.prisesParJour * p.duree
  if (p.quantite !== quantiteCalculee) {
    motifs.push(`Quantité incohérente (attendue : ${quantiteCalculee})`)
    status = 'non_conforme'
  }

  // Aller à la pharmacie dans les 3 jours
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 3600 * 24))
  if (diffDays > 3) {
    motifs.push('Ordonnance périmée, aller à la pharmacie dans les 3 jours')
    if (status !== 'non_conforme') {
      status = 'a_verifier'
    }
  }

  // Chevauchement
  for (const prev of prescriptions.value) {
    // Ignore la prescription en cours d'ajout (pas encore dans la liste)
    if (!prev.id || !p.id || prev.id === p.id) {
      continue
    }
    const prevStart = new Date(prev.date)
    const prevEnd = new Date(prevStart)
    prevEnd.setDate(prevStart.getDate() + prev.duree - 1)
    if (
      (startDate <= prevEnd && endDate >= prevStart)
    ) {
      if (p.chevauchementAutorise) {
        motifs.push('Chevauchement autorisé')
      } else {
        motifs.push('Chevauchement avec une autre ordonnance')
        if (status !== 'non_conforme') {
          status = 'a_verifier'
        }
      }
    }
  }

  return {
    status,
    motifs,
  }
}

function getDateFin (date: string, duree: number): string {
  const d = new Date(date)
  d.setDate(d.getDate() + duree - 1)
  return d.toISOString().split('T')[0] || ''
}

function getDateRenouvellement (dateFin: string): string {
  const d = new Date(dateFin)
  d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0] || ''
}

function addPrescription (p: Prescription) {
  p.dateFin = getDateFin(p.date, p.duree)
  p.dateRenouvellement = getDateRenouvellement(p.dateFin)
  const validation = validatePrescription(p)
  p.status = validation.status
  p.motifs = validation.motifs
  prescriptions.value.push(p)
}

function filterByStatus (status: 'conforme' | 'a_verifier' | 'non_conforme' | 'all') {
  if (status === 'all') {
    return prescriptions.value
  }
  return prescriptions.value.filter(p => p.status === status)
}

// Historique toujours visible, trié par date décroissante (timestamp)
const sortedPrescriptions = computed(() =>
  [...prescriptions.value].sort((a: Prescription, b: Prescription) => new Date(b.date).getTime() - new Date(a.date).getTime()),
)

export function usePrescriptions () {
  return {
    prescriptions,
    addPrescription,
    removePrescription,
    validatePrescription,
    getDateFin,
    getDateRenouvellement,
    filterByStatus,
    sortedPrescriptions,
  }
}
