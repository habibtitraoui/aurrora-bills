import { AdminPageHeader } from '@/components/admin/admin-shell';
import { SettingsForm } from '@/components/admin/settings-form';
import { PasswordForm } from '@/components/admin/password-form';
import { adminDict } from '@/i18n/admin';
import { getGeneral, getSocial } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const [general, social] = await Promise.all([getGeneral(), getSocial()]);

  return (
    <>
      <AdminPageHeader title={adminDict.settings.title} subtitle={adminDict.settings.subtitle} />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <section className="admin-panel p-4">
            <h2 className="mb-3 text-sm text-ivory">{adminDict.settings.general}</h2>
            <SettingsForm settingKey="general" initial={general as unknown as Record<string, unknown>} />
          </section>

          <section className="admin-panel p-4">
            <h2 className="mb-1 text-sm text-ivory">{adminDict.settings.social}</h2>
            <p className="mb-3 text-[0.68rem] text-smoke">{adminDict.settings.socialHint}</p>
            <SettingsForm settingKey="social" initial={social as unknown as Record<string, unknown>} />
          </section>
        </div>

        <div className="space-y-4">
          <section className="admin-panel p-4">
            <h2 className="mb-3 text-sm text-ivory">{adminDict.settings.changePassword}</h2>
            <PasswordForm />
          </section>

          <section className="admin-panel p-4">
            <h2 className="mb-2 text-sm text-ivory">{adminDict.settings.backup}</h2>
            <p className="text-[0.72rem] leading-6 text-smoke">{adminDict.settings.backupHint}</p>
            <code className="mt-2 block rounded-xs bg-void/70 px-2.5 py-1.5 text-[0.7rem] text-gold-bright" dir="ltr">
              npm run db:backup
            </code>
          </section>

          <section className="admin-panel p-4">
            <h2 className="mb-2 text-sm text-ivory">{adminDict.settings.delivery}</h2>
            <p className="text-[0.72rem] leading-6 text-smoke">{adminDict.settings.deliveryHint}</p>
          </section>
        </div>
      </div>
    </>
  );
}
