import type { PrescriptionStatus } from '../interfaces/prescriptions'

export const STATUS_LABEL: Record<PrescriptionStatus, string> = {
  conforme: 'Conforme',
  a_verifier: 'À vérifier',
  non_conforme: 'Non conforme',
}

export const STATUS_ICON: Record<PrescriptionStatus, string> = {
  conforme: 'mdi-check-circle',
  a_verifier: 'mdi-alert',
  non_conforme: 'mdi-close-circle',
}

export const STATUS_COLOR: Record<PrescriptionStatus, string> = {
  conforme: 'success',
  a_verifier: 'warning',
  non_conforme: 'error',
}
