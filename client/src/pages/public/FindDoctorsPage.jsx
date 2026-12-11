import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useDoctors } from '../../api/doctors.js';
import { Button, Card, EmptyState, ErrorState, Pagination } from '../../components/ui/index.js';
import { DoctorCard, DoctorCardSkeleton } from '../../features/doctors/DoctorCard.jsx';
import { FilterSidebar } from '../../features/doctors/FilterSidebar.jsx';
import { useDebounce } from '../../lib/useDebounce.js';

const KEYS = ['specialty', 'q', 'minFee', 'maxFee', 'language', 'sort', 'page'];

export default function FindDoctorsPage() {
  // The URL is the single source of truth for filters, so results are shareable/bookmarkable
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(KEYS.map((k) => [k, params.get(k) || '']));
  const page = Number(filters.page) || 1;

  const [search, setSearch] = useState(filters.q);
  const debouncedSearch = useDebounce(search);
  const [showFilters, setShowFilters] = useState(false);

  const update = (changes, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === '' || v == null) next.delete(k);
      else next.set(k, String(v));
    }
    if (resetPage && !('page' in changes)) next.delete('page');
    setParams(next, { replace: true });
  };

  // Push the debounced search box value into the URL
  useEffect(() => {
    if (debouncedSearch !== filters.q) update({ q: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const { data, isLoading, isFetching, isError, refetch } = useDoctors({
    specialty: filters.specialty,
    q: filters.q,
    minFee: filters.minFee,
    maxFee: filters.maxFee,
    language: filters.language,
    sort: filters.sort || 'rating',
    page,
    limit: 9,
  });

  const reset = () => {
    setSearch('');
    setParams({}, { replace: true });
  };

  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Find a doctor</h1>
        <p className="mt-1 text-sm text-slate-500">Verified doctors available for online consultation.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className={showFilters ? 'block' : 'hidden lg:block'}>
          <Card className="p-5 lg:sticky lg:top-24">
            <div className="mb-4 flex items-center justify-between lg:hidden">
              <p className="font-semibold">Filters</p>
              <button onClick={() => setShowFilters(false)} aria-label="Close filters"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <FilterSidebar filters={filters} onChange={update} onReset={reset} />
          </Card>
        </aside>

        <div>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by doctor name or specialty"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm shadow-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filters.sort || 'rating'}
                onChange={(e) => update({ sort: e.target.value })}
                className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-100"
                aria-label="Sort by"
              >
                <option value="rating">Top rated</option>
                <option value="experience">Most experienced</option>
                <option value="fee">Lowest fee</option>
              </select>
              <Button variant="secondary" className="h-11 lg:hidden" onClick={() => setShowFilters((s) => !s)}>
                <SlidersHorizontal className="h-4 w-4" /> Filters
              </Button>
            </div>
          </div>

          {data && (
            <p className="mb-4 text-sm text-slate-500">
              {data.total} doctor{data.total === 1 ? '' : 's'} found
              {isFetching && !isLoading && <span className="ml-2 text-primary-600">Updating…</span>}
            </p>
          )}

          {isError && <ErrorState message="Could not load doctors." onRetry={refetch} />}

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {isLoading && Array.from({ length: 6 }, (_, i) => <DoctorCardSkeleton key={i} />)}
            {data?.data.map((d) => <DoctorCard key={d.id} doctor={d} />)}
          </div>

          {data && data.total === 0 && (
            <EmptyState
              icon={Search}
              title="No doctors match these filters"
              message="Try another specialty, widen the fee range or clear the search."
              action={<Button variant="secondary" onClick={reset}>Clear all filters</Button>}
            />
          )}

          {data && (
            <Pagination
              page={data.page}
              pages={data.pages}
              onChange={(p) => {
                update({ page: p }, false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
