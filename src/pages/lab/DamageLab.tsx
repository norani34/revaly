import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { aiApi, listingsApi } from '../../api/services';
import type { DamageAnalysis, Listing } from '../../api/types';
import { colorFor, DetectionImage, locationText } from '../../components/ai/Detections';
import { ContractCard, IdleScanner, LabHeader, ServiceState } from '../../components/ai/LabBits';
import { LaptopSelect, LabShell, useLaptopListings } from '../../components/ai/LabShell';
import { Button, LinkButton } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { EASE } from '../../components/ui/Motion';
import { ME } from '../../data/seed';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { aiSession } from '../../state/aiSession';
import { processImage } from '../../lib/images';

type Phase = 'idle' | 'running' | 'done' | 'error';

export default function DamageLab() {
  const { t, f, num } = useI18n();
  const { toast } = useApp();
  const [params, setParams] = useSearchParams();
  const { data } = useLaptopListings();
  const [listing, setListing] = useState<Listing | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<DamageAnalysis | null>(null);
  const [error, setError] = useState<unknown>(null);
  const abort = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const listingId = params.get('listing') ?? data?.mine[0]?.listing_id ?? data?.all[0]?.listing_id ?? '';

  useEffect(() => {
    if (!listingId) return;
    let alive = true;
    listingsApi.get(listingId).then((l) => {
      if (!alive) return;
      setListing(l);
      const ids = (l.images ?? []).slice(0, 5).map((i) => i.image_id);
      setSelected(ids);
      setActive(ids[0] ?? null);
      const prev = aiSession.getDamage(l.listing_id);
      setResult(prev);
      setPhase(prev ? 'done' : 'idle');
      setError(null);
    });
    return () => {
      alive = false;
      abort.current?.abort();
    };
  }, [listingId]);

  const images = listing?.images ?? [];
  const mine = listing?.seller_id === ME.student_id;
  const activeImg = images.find((i) => i.image_id === active) ?? images[0];
  const detectionsFor = (imageId: string) => (result?.detections ?? []).filter((d) => d.image_id === imageId);
  const allDetections = useMemo(() => result?.detections ?? [], [result]);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 5 ? s : [...s, id]));

  const run = async () => {
    if (!listing || selected.length === 0) return;
    abort.current?.abort();
    abort.current = new AbortController();
    setPhase('running');
    setError(null);
    setResult(null);
    setActive(selected[0]);
    try {
      const a = await aiApi.runDamageAnalysis(listing.listing_id, selected, abort.current.signal);
      setResult(a);
      if (a.status === 'completed') aiSession.setDamage(listing.listing_id, a);
      setPhase(a.status === 'completed' ? 'done' : 'error');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setError(e);
      setPhase('error');
    }
  };

  const addPhotos = async (files: FileList) => {
    if (!listing) return;
    for (const [i, file] of Array.from(files).entries()) {
      try {
        const dataUrl = await processImage(file);
        await listingsApi.uploadImage(listing.listing_id, file, dataUrl, images.length + i);
      } catch {
        toast(f(t.sell.photoInvalid, { name: file.name }), 'coral');
      }
    }
    const l = await listingsApi.get(listing.listing_id);
    setListing(l);
  };

  return (
    <LabShell>
      <LabHeader title={t.damage.title} method={t.damage.method} what={t.damage.what} />

      {data && data.all.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-night-line p-8">
          <p className="text-lg">{t.damage.noLaptop}</p>
          <LinkButton to="/sell?category=cat_laptops" variant="limeDark" className="mt-5" iconStart="plus">
            {t.damage.createOne}
          </LinkButton>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
          {/* Inputs */}
          <div className="space-y-6">
            <LaptopSelect
              id="dmg-listing"
              label={t.damage.pickListing}
              value={listingId}
              data={data}
              onChange={(v) => setParams(v ? { listing: v } : {}, { replace: true })}
            />

            <div>
              <div className="flex items-baseline justify-between">
                <p className="label-mono text-accent">{t.damage.pickImages}</p>
                <span className="font-mono text-sm text-night-muted">{f(t.damage.selected, { n: selected.length })}</span>
              </div>
              {images.length === 0 ? (
                <p className="mt-3 text-night-muted">{t.damage.noImages}</p>
              ) : (
                <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {images.map((im) => {
                    const order = selected.indexOf(im.image_id);
                    const on = order >= 0;
                    return (
                      <li key={im.image_id}>
                        <button
                          onClick={() => toggle(im.image_id)}
                          aria-pressed={on}
                          disabled={!on && selected.length >= 5}
                          className={`relative block aspect-square w-full overflow-hidden rounded-2xl border-[2.5px] transition-all ${
                            on ? 'border-accent' : 'border-night-line opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img src={im.storage_key_or_url} alt="" className="h-full w-full object-cover" />
                          {on && (
                            <span className="absolute end-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-accent font-mono text-xs font-bold text-on-accent">
                              {order + 1}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                  {mine && (
                    <li>
                      <button
                        onClick={() => fileInput.current?.click()}
                        className="grid aspect-square w-full place-items-center rounded-2xl border-[2.5px] border-dashed border-night-line text-night-muted hover:border-accent hover:text-accent"
                      >
                        <span className="flex flex-col items-center gap-1 text-xs font-semibold">
                          <Icon name="plus" size={20} /> {t.damage.addPhotos}
                        </span>
                      </button>
                      <input
                        ref={fileInput}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="sr-only"
                        aria-label={t.damage.addPhotos}
                        onChange={(e) => e.target.files && addPhotos(e.target.files)}
                      />
                    </li>
                  )}
                </ul>
              )}
              {!mine && listing && <p className="mt-3 text-sm text-night-muted">{t.listing.aiOwnerOnly} ({t.common.toConfirm})</p>}
            </div>

            <Button variant="limeDark" size="lg" icon="scan" onClick={run} disabled={!listing || selected.length === 0 || phase === 'running'} className="w-full">
              {phase === 'running' ? t.damage.running : t.damage.run}
            </Button>

            <ContractCard fields={t.damage.fields} />
          </div>

          {/* Output console */}
          <div className="min-w-0 space-y-5" aria-live="polite">
            {activeImg && phase !== 'idle' ? (
              <DetectionImage src={activeImg.storage_key_or_url} detections={phase === 'done' ? detectionsFor(activeImg.image_id) : []} scanning={phase === 'running'} />
            ) : (
              <IdleScanner label={t.damage.awaiting}>
                {activeImg ? (
                  <img src={activeImg.storage_key_or_url} alt="" className="mx-auto max-h-56 rounded-2xl border-2 border-night-line opacity-80" />
                ) : (
                  <Icon name="camera" size={46} className="mx-auto text-accent" />
                )}
              </IdleScanner>
            )}

            {selected.length > 1 && phase !== 'idle' && (
              <div className="flex flex-wrap gap-2">
                {selected.map((id, i) => {
                  const n = detectionsFor(id).length;
                  return (
                    <button
                      key={id}
                      onClick={() => setActive(id)}
                      className={`rounded-full border-2 px-3 py-1 font-mono text-xs ${active === id ? 'border-accent bg-accent text-on-accent' : 'border-night-line text-night-ink'}`}
                    >
                      {t.damage.photo} {i + 1}
                      {phase === 'done' ? ` · ${n}` : ''}
                    </button>
                  );
                })}
              </div>
            )}

            <AnimatePresence mode="wait">
              {phase === 'error' && (
                <motion.div key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <ServiceState error={error} status={result?.status} tool={t.lab.modules.damage.name} />
                </motion.div>
              )}
              {phase === 'done' && result && (
                <motion.section
                  key="res"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="rounded-3xl border-2 border-accent/50 bg-night-2 p-6"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-2xl font-extrabold">{t.damage.findings}</h2>
                    {result.model_version && (
                      <span className="font-mono text-xs text-night-muted">
                        {t.damage.model}: {result.model_version}
                      </span>
                    )}
                  </div>
                  {allDetections.length === 0 ? (
                    <div className="mt-4">
                      <p className="font-display text-lg font-bold text-accent">{t.damage.none}</p>
                      <p className="mt-1 text-night-muted">{t.damage.noneNote}</p>
                    </div>
                  ) : (
                    <>
                      <p className="mt-1 text-night-muted">{f(t.damage.findingsCount, { n: allDetections.length })}</p>
                      <table className="mt-4 w-full text-start text-sm">
                        <thead>
                          <tr className="label-mono text-night-muted">
                            <th className="py-2 text-start font-medium">{t.damage.type}</th>
                            <th className="py-2 text-start font-medium">{t.damage.photo}</th>
                            <th className="py-2 text-start font-medium">{t.damage.location}</th>
                            <th className="py-2 text-end font-medium">{t.damage.confidence}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allDetections.map((d, i) => (
                            <tr key={i} className="border-t border-night-line">
                              <td className="py-2.5">
                                <span className="inline-flex items-center gap-2 font-semibold">
                                  <span className="h-3 w-3 rounded-sm" style={{ background: colorFor(d.damage_type) }} />
                                  {d.damage_type}
                                </span>
                              </td>
                              <td className="py-2.5 font-mono">{selected.indexOf(d.image_id) + 1 || '—'}</td>
                              <td className="py-2.5 font-mono text-night-muted" dir="ltr">
                                {locationText(d.location_or_bbox)}
                              </td>
                              <td className="py-2.5 text-end">
                                <span className="inline-flex items-center gap-2">
                                  <span className="h-1.5 w-16 overflow-hidden rounded-full bg-surface/10">
                                    <span className="block h-full bg-accent text-on-accent" style={{ width: `${Math.max(0, Math.min(1, d.confidence)) * 100}%` }} />
                                  </span>
                                  <span className="font-mono">{num(Math.round(d.confidence * 1000) / 10)}%</span>
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  )}
                  <p className="mt-5 flex items-start gap-2 text-sm text-night-muted">
                    <Icon name="info" size={16} className="mt-0.5" /> {t.home.honesty}
                  </p>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </LabShell>
  );
}
