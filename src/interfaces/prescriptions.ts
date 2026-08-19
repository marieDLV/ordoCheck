export type PrescriptionStatus = 'conforme' | 'a_verifier' | 'non_conforme'
export type PosologieUnite = 'mg' | 'g' | 'µg' | 'ml'
export type FormeUnite = 'comprimé' | 'gélule' | 'patch' | 'ml' | 'unité'

export interface PrescriptionReminder {
  id: string
  prescriptionId: string
  type: 'renouvellement' | 'presentation_pharmacie'
  message: string
  severity: 'info' | 'warning' | 'error'
  date: string
}

export interface Prescription {
  id: string
  medicament: string
  date: string // début du traitement, ISO
  dateOrdonnance: string // ISO
  dateDelivrancePharmacie: string // ISO
  posologie: number // mg/prise
  posologieUnite: PosologieUnite
  prisesParJour: number
  duree: number // jours
  quantite: number
  formeUnite: FormeUnite
  quantiteParBoite: number
  boitesNecessaires: number
  stockRestant: number
  chevauchementAutorise?: boolean
  dateFin: string
  dateRenouvellement: string
  status: PrescriptionStatus
  motifs: string[]
}

export interface PrescriptionValidation {
  status: PrescriptionStatus
  motifs: string[]
}
