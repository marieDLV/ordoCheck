export type PrescriptionStatus = 'conforme' | 'a_verifier' | 'non_conforme'

export interface Prescription {
  id: string
  medicament: string
  date: string // ISO
  posologie: number // mg/prise
  prisesParJour: number
  duree: number // jours
  quantite: number // gélules
  quantiteParBoite: number // gélules par boîte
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
