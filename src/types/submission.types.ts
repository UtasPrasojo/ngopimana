import type { SubmissionInput } from '../../supabase/functions/_shared/submission-validation'
export type { SubmissionInput }
export interface Proposal {
  id: string
  data: SubmissionInput & { maps_key: string }
  status: 'uploading' | 'pending' | 'changes_requested' | 'approved' | 'rejected'
  front_path: string | null
  interior_path: string | null
  feedback: string
  cafe_id: string | null
  created_at: string
  updated_at: string
}
export interface ProposalPage {
  items: Proposal[]
  total: number
}
export interface DuplicateCafe {
  id: string
  name: string
  slug: string
  address: string | null
  district: string | null
}
export const statusLabel: Record<Proposal['status'], string> = {
  uploading: 'Unggahan belum selesai',
  pending: 'Menunggu ditinjau',
  changes_requested: 'Perlu perbaikan',
  approved: 'Disetujui',
  rejected: 'Ditolak',
}
