import { logout } from '@/lib/actions/auth'

export default async function PendingAccessPage({
  params,
}: {
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  const isUrdu = lang === 'ur'

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <section className="w-full max-w-lg space-y-4 rounded-xl border bg-card p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold">
          {isUrdu ? 'اکاؤنٹ تک رسائی زیرِ التوا ہے' : 'Account access is pending'}
        </h1>
        <p className="text-muted-foreground">
          {isUrdu
            ? 'آپ کے اکاؤنٹ کے لیے فعال کردار یا پورٹل ترتیب نہیں دیا گیا۔ براہِ کرم اپنے ادارے کے منتظم سے رابطہ کریں۔'
            : 'No active role or portal is configured for this account. Please contact your institution administrator.'}
        </p>
        <form action={logout.bind(null, lang)}>
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
          >
            {isUrdu ? 'لاگ آؤٹ' : 'Sign out'}
          </button>
        </form>
      </section>
    </main>
  )
}
