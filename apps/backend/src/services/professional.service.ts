import { ProfessionalRepository } from '@repositories/professional.repository.js'
import { UserRepository } from '@repositories/user.repository.js'
import { hashPassword } from '@utils/index.js'
import { pool } from '@config/database.js'
import { env } from '@config/env.js'
import { provisionDocProfessional, deactivateDocProfessional, syncDocLicense } from './docProfessionalProvision.service.js'
import type {
  ProfessionalPublic,
  CreateProfessionalDTO,
  UpdateProfessionalDTO,
  ProfessionalStatus,
  ProfessionalStats,
} from '../types/professional.types.js'
import type { UserPublic, UserRole } from '../types/auth.types.js'

export const ProfessionalService = {

  async list(): Promise<ProfessionalPublic[]> {
    return ProfessionalRepository.list()
  },

  async getById(id: string): Promise<ProfessionalPublic> {
    const pro = await ProfessionalRepository.findById(id)
    if (!pro) throw Object.assign(new Error('Profesional no encontrado.'), { statusCode: 404 })
    return pro
  },

  async create(dto: CreateProfessionalDTO & { role?: UserRole }): Promise<{
    professional: ProfessionalPublic | UserPublic
    docSync?: { ok: boolean; error?: string }
  }> {
    const exists = await UserRepository.emailExists(dto.email)
    if (exists) throw Object.assign(new Error('El email ya está registrado.'), { statusCode: 409 })

    const idNumberTaken = await UserRepository.idNumberExists(dto.idNumber)
    if (idNumberTaken) throw Object.assign(new Error('El número de documento ya está registrado.'), { statusCode: 409 })

    if (!/^\d+$/.test(dto.idNumber)) {
      throw Object.assign(new Error('El número de documento debe contener solo dígitos.'), { statusCode: 400 })
    }

    if (!dto.role || dto.role === 'PROFESSIONAL') {
      if (!dto.medicalRegistrationNumber || !dto.sisproUsername || !dto.sisproPassword) {
        throw Object.assign(new Error('Registro Médico, Usuario SISPRO y Contraseña SISPRO son obligatorios para profesionales.'), { statusCode: 400 })
      }
    }

    const passwordHash = hashPassword(dto.password)
    if (dto.role && dto.role !== 'PROFESSIONAL') {
      const user = await UserRepository.create({ ...dto, role: dto.role, passwordHash })
      return { professional: user }
    }

    const professional = await ProfessionalRepository.create({ ...dto, passwordHash })

    // Aprovisiona la cuenta correspondiente en CuidameDoc — best-effort, nunca
    // bloquea la creación local ya exitosa. Ver
    // docs/superpowers/specs/2026-08-10-doctores-cuidamedoc-provision-design.md.
    const docSync = await provisionDocProfessional({
      email: dto.email,
      password: dto.password,
      firstName: dto.firstName,
      lastName: dto.lastName,
      idType: dto.idType,
      idNumber: dto.idNumber,
      phone: dto.phone ?? '',
      address: dto.personalAddress,
      medicalRegistrationNumber: dto.medicalRegistrationNumber!,
      specialties: dto.specialties,
    })
    let docSyncResult = { ok: docSync.ok, error: docSync.error }
    if (docSync.ok && docSync.docProfessionalId) {
      try {
        await ProfessionalRepository.setDocProfessionalId(professional.id, docSync.docProfessionalId)
      } catch (err: any) {
        // El aprovisionado en CuidameDoc sí funcionó — no dejemos que un fallo
        // al guardar el enlace local convierta una creación exitosa en un 500.
        console.error('❌ setDocProfessionalId falló tras aprovisionado exitoso en CuidameDoc:', err)
        docSyncResult = {
          ok: false,
          error: `Profesional aprovisionado en CuidameDoc (id ${docSync.docProfessionalId}) pero no se pudo guardar el enlace local: ${err.message}`,
        }
      }
    }

    return { professional, docSync: docSyncResult }
  },

  async update(id: string, dto: UpdateProfessionalDTO): Promise<ProfessionalPublic> {
    const current = await UserRepository.findById(id)
    if (!current) throw Object.assign(new Error('Usuario no encontrado.'), { statusCode: 404 })

    if (dto.email !== undefined) {
      const emailTaken = await UserRepository.emailExists(dto.email, id)
      if (emailTaken) throw Object.assign(new Error('El email ya está registrado.'), { statusCode: 409 })
    }

    if (dto.idNumber !== undefined) {
      if (!/^\d+$/.test(dto.idNumber)) {
        throw Object.assign(new Error('El número de documento debe contener solo dígitos.'), { statusCode: 400 })
      }
      const idTaken = await UserRepository.idNumberExists(dto.idNumber, id)
      if (idTaken) throw Object.assign(new Error('El número de documento ya está registrado.'), { statusCode: 409 })
    }

    const effectiveRole = dto.role ?? current.role
    if (effectiveRole === 'PROFESSIONAL') {
      if (!dto.medicalRegistrationNumber || !dto.sisproUsername) {
        throw Object.assign(new Error('Registro Médico y Usuario SISPRO son obligatorios para profesionales.'), { statusCode: 400 })
      }
    }

    if (current.role === 'PROFESSIONAL' && effectiveRole !== 'PROFESSIONAL') {
      const { rows } = await pool.query(
        `SELECT COUNT(*) AS cnt FROM service_offers WHERE professional_id = $1 AND status != 'cancelled'`,
        [id]
      )
      if (parseInt(rows[0].cnt, 10) > 0) {
        throw Object.assign(new Error('Este profesional tiene servicios activos asignados. Elimina o reasigna los servicios antes de cambiar su rol.'), { statusCode: 409 })
      }
    }

    const updated = await ProfessionalRepository.update(id, dto)
    if (!updated) throw Object.assign(new Error('Profesional no encontrado.'), { statusCode: 404 })

    // El registro médico de Medis es la fuente: si cambió, se refleja en CuidameDoc (que lo imprime en sus documentos).
    // Best-effort: un fallo allá nunca revierte la edición local.
    if (dto.medicalRegistrationNumber !== undefined && dto.medicalRegistrationNumber.trim() !== (current.medical_registration_number ?? '').trim()) {
      const docId = (await ProfessionalRepository.getDocProfessionalId(id)) ?? (current.email === env.DOC_DIANA_EMAIL ? env.DOC_HEAD_PROFESSIONAL_ID : null)
      if (docId) {
        const sync = await syncDocLicense(docId, dto.medicalRegistrationNumber)
        if (!sync.ok) console.error(`❌ No se pudo sincronizar el registro médico con CuidameDoc (profesional ${docId}):`, sync.error)
      }
    }
    return updated
  },

  async deactivate(id: string): Promise<{ docSync?: { ok: boolean; error?: string } }> {
    const docProfessionalId = await ProfessionalRepository.getDocProfessionalId(id)

    const ok = await ProfessionalRepository.deactivate(id)
    if (!ok) throw Object.assign(new Error('Profesional no encontrado.'), { statusCode: 404 })

    if (!docProfessionalId) return {}
    const docSync = await deactivateDocProfessional(docProfessionalId)
    return { docSync }
  },

  async updateStatus(id: string, status: ProfessionalStatus): Promise<void> {
    const VALID: ProfessionalStatus[] = ['available', 'in_session', 'offline']
    if (!VALID.includes(status)) {
      throw Object.assign(new Error('Estado inválido.'), { statusCode: 400 })
    }
    const ok = await ProfessionalRepository.updateStatus(id, status)
    if (!ok) throw Object.assign(new Error('Profesional no encontrado.'), { statusCode: 404 })
  },

  async getStats(): Promise<ProfessionalStats> {
    return ProfessionalRepository.getStats()
  },
}
