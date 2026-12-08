import { LinkButton } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { useI18n } from '../i18n/I18nProvider';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <section className="relative -mt-[76px] grid min-h-[85vh] place-items-center overflow-hidden px-5 pt-[96px] text-center">
      <div className="pointer-events-none absolute inset-0 bg-graph" aria-hidden />
      <div className="glow drift start-1/3 top-1/4 h-[26rem] w-[26rem] bg-accent" aria-hidden />
      <div className="relative">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-sage-soft text-sage-ink">
          <Icon name="search" size={34} />
        </span>
        <h1 className="mt-6 font-display text-[clamp(3rem,10vw,7.5rem)] font-extrabold leading-display condensed">{t.notFound.title}</h1>
        <p className="mt-4 text-xl text-muted">{t.notFound.body}</p>
        <LinkButton to="/" variant="ink" size="lg" icon="arrow" className="mt-8">
          {t.notFound.cta}
        </LinkButton>
      </div>
    </section>
  );
}
