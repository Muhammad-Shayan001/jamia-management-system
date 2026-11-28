import 'server-only'

import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { sendEmail } from '@/lib/communication'
import { getAppOrigin } from '@/lib/actions/auth'
import type { UserRole } from '@/lib/supabase/types'

type AdminClient = ReturnType<typeof createAdminClient>

export interface InstitutionAdminContext {
  adminClient: AdminClient
  actorId: string
  actorRole: UserRole
  institutionId: string
}

export async function requireInstitutionAdmin(): Promise<InstitutionAdminContext> {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('You must be signed in to create accounts.')
  }

  const adminClient = createAdminClient()
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('role, institution_id, is_active')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) {
    throw new Error(`Unable to verify your account permissions: ${profileError.message}`)
  }

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'nazim') ||
    profile.is_active !== true ||
    !profile.institution_id
  ) {
    throw new Error('An active institution administrator is required to create accounts.')
  }

  const { data: institution, error: institutionError } = await adminClient
    .from('institutions')
    .select('id, status')
    .eq('id', profile.institution_id)
    .maybeSingle()

  if (institutionError) {
    throw new Error(`Unable to verify the institution: ${institutionError.message}`)
  }

  if (!institution || institution.status === 'suspended') {
    throw new Error('The institution is unavailable for account creation.')
  }

  return {
    adminClient,
    actorId: user.id,
    actorRole: profile.role,
    institutionId: profile.institution_id,
  }
}

export async function requireInstitutionClass(
  context: InstitutionAdminContext,
  classId: string
): Promise<void> {
  const { data, error } = await context.adminClient
    .from('classes')
    .select('id')
    .eq('id', classId)
    .eq('institution_id', context.institutionId)
    .maybeSingle()

  if (error) {
    throw new Error(`Unable to verify the selected class: ${error.message}`)
  }
  if (!data) {
    throw new Error('The selected class does not belong to your institution.')
  }
}

interface CreateInvitedAccountInput<T> {
  context: InstitutionAdminContext
  role: 'teacher' | 'student'
  email: string
  fullName: string
  fullNameUr?: string | null
  phone?: string | null
  locale: 'en' | 'ur'
  createEntity: (userId: string) => Promise<T>
  cleanupEntity: (userId: string) => Promise<void>
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

async function rollbackAccount(
  adminClient: AdminClient,
  userId: string,
  cleanupEntity?: () => Promise<void>
): Promise<string[]> {
  const errors: string[] = []

  if (cleanupEntity) {
    try {
      await cleanupEntity()
    } catch (error) {
      errors.push(`Related record cleanup failed: ${error instanceof Error ? error.message : 'unknown error'}`)
    }
  }

  const { error: profileError } = await adminClient.from('profiles').delete().eq('id', userId)
  if (profileError) {
    errors.push(`Profile cleanup failed: ${profileError.message}`)
  }

  const { error: authError } = await adminClient.auth.admin.deleteUser(userId)
  if (authError) {
    errors.push(`Authentication user cleanup failed: ${authError.message}`)
  }

  return errors
}

export async function createInvitedAccount<T>({
  context,
  role,
  email,
  fullName,
  fullNameUr,
  phone,
  locale,
  createEntity,
  cleanupEntity,
}: CreateInvitedAccountInput<T>): Promise<{ userId: string; entity: T }> {
  const origin = await getAppOrigin()
  const redirectTo = new URL(`/${locale}/update-password`, origin).toString()
  const { data: invitation, error: invitationError } =
    await context.adminClient.auth.admin.generateLink({
      type: 'invite',
      email,
      options: {
        redirectTo,
        data: { full_name_en: fullName },
      },
    })

  if (invitationError) {
    throw new Error(`Unable to create an invitation: ${invitationError.message}`)
  }

  const userId = invitation.user?.id
  const actionLink = invitation.properties?.action_link
  if (!userId) {
    throw new Error('The authentication provider did not return a usable invitation link.')
  }
  if (!actionLink) {
    const cleanupErrors = await rollbackAccount(context.adminClient, userId)
    if (cleanupErrors.length > 0) {
      console.error('Unable to clean up an invitation without a link:', cleanupErrors)
      throw new Error(`The invitation link could not be generated and account cleanup failed: ${cleanupErrors.join('; ')}`)
    }
    throw new Error('The authentication provider did not return a usable invitation link.')
  }

  try {
    const { error: profileError } = await context.adminClient.from('profiles').insert({
      id: userId,
      role,
      full_name_en: fullName,
      full_name_ur: fullNameUr || null,
      phone: phone || null,
      institution_id: context.institutionId,
      is_active: true,
      totp_enabled: false,
    })

    if (profileError) {
      throw new Error(`Unable to create the account profile: ${profileError.message}`)
    }

    const createdEntity = await createEntity(userId)

    const greetingName = escapeHtml(fullName)
    const safeActionLink = escapeHtml(actionLink)
    const emailResult = await sendEmail({
      to: email,
      subject: 'Your Jamia Management System account invitation',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px;">
          <h2>Account invitation</h2>
          <p>As-salamu alaykum ${greetingName},</p>
          <p>An administrator created a ${role} account for you. Use the secure link below to set your password and access your account.</p>
          <p><a href="${safeActionLink}">Accept invitation and set password</a></p>
          <p>If you were not expecting this invitation, you can ignore this email.</p>
        </div>
      `,
    })

    if (!emailResult.success) {
      throw new Error('The invitation email could not be sent. Check the configured SMTP settings.')
    }

    const { error: auditError } = await context.adminClient.from('audit_logs').insert({
      actor_id: context.actorId,
      actor_role: context.actorRole,
      action: `CREATE_${role.toUpperCase()}_ACCOUNT`,
      entity_type: role,
      entity_id: userId,
      details: { email, institution_id: context.institutionId },
    })
    if (auditError) {
      console.error('Unable to write managed-account audit log:', auditError)
    }

    return { userId, entity: createdEntity }
  } catch (error) {
    const cleanupErrors = await rollbackAccount(
      context.adminClient,
      userId,
      () => cleanupEntity(userId)
    )
    if (cleanupErrors.length > 0) {
      console.error('Managed-account rollback was incomplete:', cleanupErrors)
    }
    const message = error instanceof Error ? error.message : 'Account creation failed.'
    if (cleanupErrors.length > 0) {
      throw new Error(`${message} Cleanup also requires administrator attention: ${cleanupErrors.join('; ')}`)
    }
    throw error
  }
}
