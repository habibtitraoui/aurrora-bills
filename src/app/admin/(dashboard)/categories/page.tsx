import { AdminPageHeader } from '@/components/admin/admin-shell';
import { ActionForm } from '@/components/admin/action-form';
import { Badge } from '@/components/ui/badge';
import { adminDict } from '@/i18n/admin';
import { getCategories } from '@/lib/services/catalog';
import { deleteCategoryAction, saveCategoryAction } from '@/app/admin/actions/catalog';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const categories = await getCategories('ar', false);

  return (
    <>
      <AdminPageHeader title={adminDict.categories.title} subtitle={adminDict.categories.subtitle} />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.categories.title}</h2>
            <span className="tabular text-[0.7rem] text-smoke">{categories.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{adminDict.categories.name}</th>
                  <th>{adminDict.categories.slug}</th>
                  <th>{adminDict.categories.booksCount}</th>
                  <th>{adminDict.categories.active}</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <details>
                        <summary className="cursor-pointer list-none text-ivory hover:text-gold-bright">
                          {category.name}
                        </summary>
                        <div className="mt-3 w-64">
                          <ActionForm action={saveCategoryAction} submitLabel={adminDict.common.save}>
                            <input type="hidden" name="id" value={category.id} />
                            <input name="name" defaultValue={category.name} className="admin-input h-8 text-[0.72rem]" />
                            <input name="slug" defaultValue={category.slug} className="admin-input h-8 text-[0.72rem]" dir="ltr" />
                            <input name="description" defaultValue={category.description ?? ''} className="admin-input h-8 text-[0.72rem]" />
                            <input name="fr" className="admin-input h-8 text-[0.72rem]" placeholder="Français" dir="fr" />
                            <input name="en" className="admin-input h-8 text-[0.72rem]" placeholder="English" dir="en" />
                            <label className="flex items-center gap-1.5 text-[0.7rem] text-ivory/80">
                              <input type="checkbox" name="isActive" defaultChecked className="size-3.5 accent-gold" />
                              {adminDict.categories.active}
                            </label>
                          </ActionForm>
                          <div className="mt-2">
                            <ActionForm
                              action={deleteCategoryAction}
                              submitLabel={adminDict.common.delete}
                              variant="danger"
                              confirm="هل تريد حذف هذا التصنيف؟"
                              confirmTitle="حذف التصنيف"
                            >
                              <input type="hidden" name="id" value={category.id} />
                            </ActionForm>
                          </div>
                        </div>
                      </details>
                    </td>
                    <td className="text-[0.72rem] text-smoke" dir="ltr">{category.slug}</td>
                    <td className="tabular">{category.bookCount}</td>
                    <td>
                      <Badge variant={category.bookCount >= 0 ? 'success' : 'muted'}>{adminDict.common.yes}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.categories.newCategory}</h2>
          </div>
          <div className="p-4">
            <ActionForm action={saveCategoryAction} submitLabel={adminDict.common.create}>
              <div>
                <label className="admin-label">{adminDict.categories.name} *</label>
                <input name="name" className="admin-input" required />
              </div>
              <div>
                <label className="admin-label">{adminDict.categories.slug}</label>
                <input name="slug" className="admin-input" dir="ltr" placeholder="dark-fantasy" />
              </div>
              <div>
                <label className="admin-label">{adminDict.categories.description}</label>
                <textarea name="description" rows={2} className="admin-textarea" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="admin-label">Français</label>
                  <input name="fr" className="admin-input" dir="fr" />
                </div>
                <div>
                  <label className="admin-label">English</label>
                  <input name="en" className="admin-input" dir="en" />
                </div>
              </div>
              <div>
                <label className="admin-label">{adminDict.categories.sortOrder}</label>
                <input name="sortOrder" type="number" min={0} defaultValue={0} className="admin-input tabular" />
              </div>
              <label className="flex items-center gap-2 text-[0.75rem] text-ivory/85">
                <input type="checkbox" name="isActive" defaultChecked className="size-4 accent-gold" />
                {adminDict.categories.active}
              </label>
            </ActionForm>
          </div>
        </section>
      </div>
    </>
  );
}
