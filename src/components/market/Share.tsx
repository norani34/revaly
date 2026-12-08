import { useState } from 'react';
import type { Listing } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { Modal } from '../ui/Bits';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { BASE } from '../../lib/asset';

/** Share a listing: native share sheet on phones, otherwise WhatsApp + copy link. */
export function ShareButton({ l, className = '' }: { l: Listing; className?: string }) {
  const { t, f } = useI18n();
  const { toast } = useApp();
  const [open, setOpen] = useState(false);
  const url = `${window.location.origin}${BASE}listing/${encodeURIComponent(l.listing_id)}`;
  const text = f(t.share.text, { title: l.title });

  const onClick = async () => {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void>; canShare?: (d: ShareData) => boolean };
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (coarse && nav.share) {
      try {
        await nav.share({ title: l.title, text, url });
        return;
      } catch {
        /* cancelled — fall back to the dialog */
      }
    }
    setOpen(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast(t.share.copied, 'lime');
    setOpen(false);
  };

  return (
    <>
      <Button variant="surface" size="lg" iconStart="share" onClick={onClick} className={className}>
        {t.share.button}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t.share.title}>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-bg p-3">
          {l.images?.[0] && <img src={l.images[0].storage_key_or_url} alt="" className="h-14 w-16 rounded-xl object-cover" />}
          <p className="clamp-2 font-display font-semibold" dir="auto">
            {l.title}
          </p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent font-display font-bold text-on-accent card press"
          >
            <Icon name="phone" size={18} /> {t.share.whatsapp}
          </a>
          <Button variant="surface" iconStart="copy" onClick={copy} className="!h-12">
            {t.share.copy}
          </Button>
        </div>
        <p className="mt-4 truncate rounded-xl bg-bg-2 px-3 py-2 font-mono text-xs text-muted" dir="ltr">
          {url}
        </p>
      </Modal>
    </>
  );
}
