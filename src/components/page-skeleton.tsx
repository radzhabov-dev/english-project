/** Заглушка на время подгрузки содержимого страницы при клиентской навигации. */
export function PageSkeleton() {
  return (
    <div aria-busy aria-label="Загрузка" className="animate-pulse space-y-4">
      <div className="h-4 w-40 rounded bg-surface-2" />
      <div className="h-8 w-2/3 rounded bg-surface-2" />
      <div className="h-32 rounded-xl bg-surface-2" />
      <div className="h-48 rounded-xl bg-surface-2" />
    </div>
  );
}
