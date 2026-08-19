import type { Prescription, PrescriptionReminder, PrescriptionValidation } from '../interfaces/prescriptions'
import { computed, ref, watch } from 'vue'

const STORAGE_KEY = 'prescriptions'
const DEFAULT_QUANTITE_PAR_BOITE = 28
const RENEWAL_REMINDER_DAYS = 5
const PHARMACY_PRESENTATION_DAYS = 3

function loadPrescriptions(): Prescription[] {
  if (typeof window === 'undefined') {
    return []
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.map(normalizePrescription) : []
  } catch {
    return []
  }
}

function normalizePrescription(prescription: Partial<Prescription>): Prescription {
  const prisesParJour = Number(prescription.prisesParJour) || 1
  const duree = Number(prescription.duree) || 1
  const quantiteParBoite = Number(prescription.quantiteParBoite) || DEFAULT_QUANTITE_PAR_BOITE
  const quantite = prisesParJour * duree
  const boitesNecessaires = Math.ceil(quantite / quantiteParBoite)
  const fallbackDate = new Date().toISOString().split('T')[0] || ''
  const date = prescription.date || prescription.dateDelivrancePharmacie || prescription.dateOrdonnance || fallbackDate
  const dateOrdonnance = prescription.dateOrdonnance || prescription.date || fallbackDate

  return {
    id: prescription.id || Date.now().toString(),
    medicament: prescription.medicament || '',
    date,
    dateOrdonnance,
    dateDelivrancePharmacie: prescription.dateDelivrancePharmacie || '',
    posologie: Number(prescription.posologie) || 1,
    posologieUnite: prescription.posologieUnite || 'mg',
    prisesParJour,
    duree,
    quantite,
    formeUnite: prescription.formeUnite || 'gélule',
    quantiteParBoite,
    boitesNecessaires,
    stockRestant: boitesNecessaires * quantiteParBoite - quantite,
    chevauchementAutorise: prescription.chevauchementAutorise || false,
    dateFin: prescription.dateFin || getDateFin(date, duree),
    dateRenouvellement: prescription.dateRenouvellement || getDateRenouvellement(prescription.dateFin || getDateFin(date, duree)),
    status: prescription.status || 'conforme',
    motifs: prescription.motifs || [],
  }
}

function savePrescriptions(prescriptions: Prescription[]) {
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
const editingPrescription = ref<Prescription | null>(null)
watch(prescriptions, val => savePrescriptions(val), { deep: true })

function removePrescription(id: string) {
  prescriptions.value = prescriptions.value.filter(p => p.id !== id)
  if (editingPrescription.value?.id === id) {
    editingPrescription.value = null
  }
}

function normalizeMedicamentName(medicament: string): string {
  return medicament
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function validatePrescription(p: Prescription): PrescriptionValidation {
  const motifs: string[] = []
  let status: 'conforme' | 'a_verifier' | 'non_conforme' = 'conforme'
  const startDate = new Date(p.date)
  const endDate = new Date(startDate)
  endDate.setDate(startDate.getDate() + p.duree - 1)
  const prescriptionDate = new Date(p.dateOrdonnance)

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

  if (p.quantiteParBoite <= 0) {
    motifs.push('Quantité par boîte invalide')
    status = 'non_conforme'
  }

  // Présenter l'ordonnance à la pharmacie dans les 3 jours
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - prescriptionDate.getTime()) / (1000 * 3600 * 24))
  if (!p.dateDelivrancePharmacie && diffDays > PHARMACY_PRESENTATION_DAYS) {
    motifs.push('Ordonnance à vérifier : présentation à la pharmacie au-delà de 3 jours')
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
    if (normalizeMedicamentName(prev.medicament) !== normalizeMedicamentName(p.medicament)) {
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

function getDateFin(date: string, duree: number): string {
  const d = new Date(date)
  d.setDate(d.getDate() + duree - 1)
  return d.toISOString().split('T')[0] || ''
}

function getDateRenouvellement(dateFin: string): string {
  const d = new Date(dateFin)
  d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0] || ''
}

function applyPrescriptionComputedFields(p: Prescription) {
  p.quantite = p.prisesParJour * p.duree
  p.dateFin = getDateFin(p.date, p.duree)
  p.dateRenouvellement = getDateRenouvellement(p.dateFin)
  p.boitesNecessaires = p.quantiteParBoite > 0 ? Math.ceil(p.quantite / p.quantiteParBoite) : 0
  p.stockRestant = p.boitesNecessaires * p.quantiteParBoite - p.quantite
}

function addPrescription(p: Prescription) {
  applyPrescriptionComputedFields(p)
  const validation = validatePrescription(p)
  p.status = validation.status
  p.motifs = validation.motifs
  prescriptions.value.push(p)
}

function updatePrescription(p: Prescription) {
  applyPrescriptionComputedFields(p)
  const validation = validatePrescription(p)
  p.status = validation.status
  p.motifs = validation.motifs

  const index = prescriptions.value.findIndex(prescription => prescription.id === p.id)
  if (index !== -1) {
    prescriptions.value[index] = p
  }
  editingPrescription.value = null
}

function editPrescription(id: string) {
  const prescription = prescriptions.value.find(p => p.id === id)
  editingPrescription.value = prescription ? { ...prescription } : null
}

function cancelEdit() {
  editingPrescription.value = null
}

function filterByStatus(status: 'conforme' | 'a_verifier' | 'non_conforme' | 'all') {
  if (status === 'all') {
    return prescriptions.value
  }
  return prescriptions.value.filter(p => p.status === status)
}

// Historique toujours visible, trié par date décroissante (timestamp)
const sortedPrescriptions = computed(() =>
  [...prescriptions.value].sort((a: Prescription, b: Prescription) => new Date(b.date).getTime() - new Date(a.date).getTime()),
)

const currentPrescriptions = computed(() => {
  const today = new Date().toISOString().split('T')[0] || ''
  return sortedPrescriptions.value.filter(p => p.date <= today && p.dateFin >= today)
})

const reminders = computed<PrescriptionReminder[]>(() => {
  const today = new Date()
  return prescriptions.value.flatMap(p => getPrescriptionReminders(p, today))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
})

function getPrescriptionReminders(p: Prescription, today: Date): PrescriptionReminder[] {
  const items: PrescriptionReminder[] = []
  const renewalDate = new Date(p.dateRenouvellement)
  const daysBeforeRenewal = Math.ceil((renewalDate.getTime() - today.getTime()) / (1000 * 3600 * 24))

  if (daysBeforeRenewal >= 0 && daysBeforeRenewal <= RENEWAL_REMINDER_DAYS) {
    items.push({
      id: `${p.id}-renouvellement`,
      prescriptionId: p.id,
      type: 'renouvellement',
      message: `${p.medicament || 'Traitement'} : renouvellement à prévoir le ${formatDate(p.dateRenouvellement)}.`,
      severity: daysBeforeRenewal <= 1 ? 'warning' : 'info',
      date: p.dateRenouvellement,
    })
  }

  if (!p.dateDelivrancePharmacie) {
    const prescriptionDate = new Date(p.dateOrdonnance)
    const daysSincePrescription = Math.floor((today.getTime() - prescriptionDate.getTime()) / (1000 * 3600 * 24))
    if (daysSincePrescription >= 0) {
      const remainingDays = PHARMACY_PRESENTATION_DAYS - daysSincePrescription
      items.push({
        id: `${p.id}-presentation`,
        prescriptionId: p.id,
        type: 'presentation_pharmacie',
        message: remainingDays >= 0
          ? `${p.medicament || 'Ordonnance'} : à présenter à la pharmacie sous ${remainingDays} jour(s).`
          : `${p.medicament || 'Ordonnance'} : délai de présentation pharmacie dépassé de ${Math.abs(remainingDays)} jour(s).`,
        severity: remainingDays < 0 ? 'error' : remainingDays <= 1 ? 'warning' : 'info',
        date: p.dateOrdonnance,
      })
    }
  }

  return items
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-')
  if (!year || !month || !day) return dateStr
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`
}

export function usePrescriptions() {
  return {
    prescriptions,
    editingPrescription,
    addPrescription,
    updatePrescription,
    editPrescription,
    cancelEdit,
    removePrescription,
    validatePrescription,
    getDateFin,
    getDateRenouvellement,
    filterByStatus,
    sortedPrescriptions,
    currentPrescriptions,
    reminders,
  }
}
