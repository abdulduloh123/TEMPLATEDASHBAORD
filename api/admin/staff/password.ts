import type { VercelRequest, VercelResponse } from '@vercel/node'
import { randomBytes, scrypt as scryptCallback } from 'node:crypto'
import { promisify } from 'node:util'
import { firestore, requireUser } from '../../_lib/clients.js'

const scrypt = promisify(scryptCallback)
const APP_ID = process.env.FIREBASE_PROJECT_ID || 'guruhebat-nusantara'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' })
  if (!await requireUser(req, res, ['admin'])) return

  const body = typeof req.body === 'object' && req.body !== null ? req.body as Record<string, unknown> : {}
  const id = typeof body.id === 'string' ? body.id.trim() : ''
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''
  if (!id || id.length > 150) return res.status(400).json({ error: 'ID akun tidak valid.' })
  if (!newPassword || newPassword.length < 8 || newPassword.length > 256) {
    return res.status(400).json({ error: 'Password baru minimal 8 karakter.' })
  }

  try {
    const userDoc = await firestore.collection(`artifacts/${APP_ID}/public/data/usersData`).doc(id).get()
    if (!userDoc.exists) return res.status(404).json({ error: 'Akun tidak ditemukan.' })

    const role = userDoc.data()?.role === 'admin' ? 'admin' : 'staff'
    const salt = randomBytes(16).toString('hex')
    const hash = await scrypt(newPassword, salt, 64) as Buffer
    await firestore.collection('internalAuth').doc(id).set({
      salt,
      passwordHash: hash.toString('hex'),
      role,
      updatedAt: new Date().toISOString(),
    }, { merge: true })

    return res.json({ ok: true })
  } catch (error) {
    const value = error as { code?: unknown; message?: unknown }
    console.error('Account password update failed:', { code: value?.code, message: value?.message })
    return res.status(500).json({ error: 'Gagal mengganti password akun.' })
  }
}
