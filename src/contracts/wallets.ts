import { z } from 'zod'
import { WalletId } from '@/shared/kernel'

/** Blockchain chosen for the payment (drives the network fee). */
export const networkSchema = z.string().min(1)
export type Network = z.infer<typeof networkSchema>

export const walletSchema = z.object({
  id: WalletId,
  label: z.string(),
  address: z.string().min(1),
  network: networkSchema,
  role: z.enum(['primary', 'secondary']),
})
export type Wallet = z.infer<typeof walletSchema>
