import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { GovernmentStamp } from './GovernmentStamp';
import { createTimers, cx, usePrefersReducedMotion, useLatestRef } from './shared';

export interface CertificateUnveilProps {
  /** Mount + play when true. Unmounts when false (set false in onDismiss). */
  open: boolean;
  holderName: string;
  title?: string;
  department?: string;
  preamble?: string;
  body?: string;
  certificateNo?: string;
  issuedOn?: string;
  signatory?: string;
  stampText?: string;
  stampSubtext?: string;
  footnote?: string;
  /** Rendered beneath the certificate once the unveiling completes (e.g. a Continue button). */
  actions?: ReactNode;
  /** Full-screen dark backdrop + dialog semantics. Default true. Set false to render inline. */
  modal?: boolean;
  onStampImpact?: () => void;
  /** Fires once, when the whole sequence (incl. sheen) has finished. */
  onComplete?: () => void;
  /** Backdrop click / Escape, only after completion. */
  onDismiss?: () => void;
  className?: string;
}

// Timeline (ms). Keep in sync with the delays in commonform-vfx.css (.cf-cert section).
const T_STAMP = 3050;
const T_TOTAL = 4500;
const T_TOTAL_REDUCED = 900;

/**
 * Certificate unveiling: a letter-folded document rises out of the dark, unfolds panel by
 * panel ("OFFICIAL — DO NOT FOLD" on the back), guilloché security border engraves itself,
 * lines of type ink in, the signature writes, the seal slams (paper jolts), a sheen passes.
 */
export function CertificateUnveil(props: CertificateUnveilProps) {
  if (!props.open) return null;
  return <CertificateRun {...props} />;
}

function CertificateRun(props: CertificateUnveilProps) {
  const {
    holderName,
    title = 'Certificate of Provisional Humanity',
    department = 'Department of Personhood · Form CF-1H',
    preamble = 'Be it known to all departments concerned that',
    body = 'has demonstrated, to the reasonable satisfaction of this office, a sufficient quantity of being human, and is hereby permitted to continue, pending review.',
    certificateNo = 'No. 000417-H',
    issuedOn = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }),
    signatory = 'Deputy Registrar of Personhood',
    stampText = 'CERTIFIED\nHUMAN',
    stampSubtext = 'Department of Personhood',
    footnote = 'Valid until revoked. Revocation may occur without notice, reason or paperwork.',
    actions,
    modal = true,
    className,
  } = props;
  const reduced = usePrefersReducedMotion();
  const live = useLatestRef(props);
  const stageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timers = createTimers();
    setDone(false);
    timers.at(reduced ? T_TOTAL_REDUCED : T_TOTAL, () => {
      setDone(true);
      live.current.onComplete?.();
    });
    rootRef.current?.focus({ preventScroll: true });
    return () => timers.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useEffect(() => {
    if (!done || !modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') live.current.onDismiss?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, modal]);

  const guilloche = useMemo(buildGuilloche, []);

  const face = (hidden: boolean) => (
    <div className="cf-cert__face" aria-hidden={hidden || undefined}>
      <svg className="cf-cert__guilloche" viewBox="0 0 500 700" aria-hidden="true" focusable="false">
        <path className="cf-cert__rosette" d={guilloche.rosette} />
        {guilloche.bands.map((d, i) => (
          <path key={i} d={d} pathLength={1} className={cx('cf-cert__band', i % 2 ? 'is-ink' : 'is-red')} />
        ))}
        <rect x="40" y="40" width="420" height="620" pathLength={1} className="cf-cert__frame" />
      </svg>
      <div className="cf-cert__content">
        <div className="cf-cert__line cf-cert__eyebrow" style={d(0)}>{department}</div>
        <h2 className="cf-cert__line cf-cert__title" style={d(1)}>{title}</h2>
        <div className="cf-cert__line cf-cert__rule" style={d(2)}><span /></div>
        <p className="cf-cert__line cf-cert__preamble" style={d(3)}>{preamble}</p>
        <p className="cf-cert__line cf-cert__name" style={d(4)}>{holderName}</p>
        <p className="cf-cert__line cf-cert__body" style={d(5)}>{body}</p>
        <div className="cf-cert__line cf-cert__meta" style={d(6)}>
          <span>{certificateNo}</span>
          <span>Issued {issuedOn}</span>
        </div>
        <div className="cf-cert__line cf-cert__sign" style={d(7)}>
          <svg viewBox="0 0 160 48" aria-hidden="true" focusable="false">
            <path
              pathLength={1}
              d="M6 34 C 16 8, 30 6, 27 28 S 18 46, 38 31 S 58 9, 61 27 S 70 40, 84 23 C 92 13, 99 31, 108 27 S 124 17, 130 25 S 142 33, 154 20 M 40 40 L 120 38"
            />
          </svg>
          <span>{signatory}</span>
        </div>
        {footnote && <p className="cf-cert__line cf-cert__foot" style={d(8)}>{footnote}</p>}
      </div>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={cx('cf-cert', modal && 'cf-cert--modal', reduced && 'is-reduced', done && 'is-done', className)}
      role={modal ? 'dialog' : 'figure'}
      aria-modal={modal || undefined}
      aria-label={`${title}: ${holderName}`}
      tabIndex={-1}
    >
      {modal && <div className="cf-cert__backdrop" onClick={done ? () => live.current.onDismiss?.() : undefined} />}
      <div className="cf-cert__stage" ref={stageRef}>
        <div className="cf-cert__sheet">
          <div className="cf-cert__panel cf-cert__panel--mid">
            <div className="cf-cert__window" style={{ top: '-100%' }}>{face(false)}</div>
          </div>
          <div className="cf-cert__panel cf-cert__panel--bot cf-cert__flap">
            <div className="cf-cert__flap-front">
              <div className="cf-cert__window" style={{ top: '-200%' }}>{face(true)}</div>
              <span className="cf-cert__shade" />
            </div>
            <div className="cf-cert__flap-back"><span>OFFICIAL DOCUMENT {'·'} DO NOT FOLD</span></div>
          </div>
          <div className="cf-cert__panel cf-cert__panel--top cf-cert__flap">
            <div className="cf-cert__flap-front">
              <div className="cf-cert__window" style={{ top: 0 }}>{face(true)}</div>
              <span className="cf-cert__shade" />
            </div>
            <div className="cf-cert__flap-back"><span>OFFICIAL DOCUMENT {'·'} DO NOT FOLD</span></div>
          </div>
          <GovernmentStamp
            className="cf-cert__stamp"
            shape="seal"
            tone="red"
            text={stampText}
            subtext={stampSubtext}
            code={certificateNo}
            size="31cqw"
            rotation={-11}
            delayMs={reduced ? 250 : T_STAMP}
            joltTarget={stageRef}
            onImpact={() => live.current.onStampImpact?.()}
          />
          <span className="cf-cert__sheen" aria-hidden="true" />
        </div>
      </div>
      {actions && <div className={cx('cf-cert__actions', done && 'is-visible')} aria-hidden={!done || undefined}>{actions}</div>}
    </div>
  );
}

const d = (n: number) => ({ '--i': n } as CSSProperties);

/** Engraved security border (interleaved sine bands around the frame) + faint centre rosette. */
function buildGuilloche(): { bands: string[]; rosette: string } {
  const x0 = 24, y0 = 24, w = 452, h = 652;
  const per = 2 * (w + h);
  const bands: string[] = [];
  const pt = (s: number): [number, number, number, number] => {
    // position on rect perimeter + inward normal
    if (s < w) return [x0 + s, y0, 0, 1];
    if (s < w + h) return [x0 + w, y0 + (s - w), -1, 0];
    if (s < 2 * w + h) return [x0 + w - (s - w - h), y0 + h, 0, -1];
    return [x0, y0 + h - (s - 2 * w - h), 1, 0];
  };
  for (let k = 0; k < 4; k++) {
    const phase = (k * Math.PI) / 2;
    let p = '';
    for (let s = 0; s <= per; s += 3) {
      const [x, y, nx, ny] = pt(s % per);
      const off = 8 + 6 * Math.sin((s / per) * Math.PI * 2 * 64 + phase);
      p += `${p ? 'L' : 'M'}${(x + nx * off).toFixed(1)},${(y + ny * off).toFixed(1)}`;
    }
    bands.push(p + 'Z');
  }
  // Epitrochoid rosette
  const R = 50, r = 20, dd = 46;
  let ros = '';
  for (let i = 0; i <= 900; i++) {
    const t = (i / 900) * Math.PI * 2 * 2;
    const x = 250 + ((R + r) * Math.cos(t) - dd * Math.cos(((R + r) / r) * t)) * 1.35;
    const y = 372 + ((R + r) * Math.sin(t) - dd * Math.sin(((R + r) / r) * t)) * 1.35;
    ros += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return { bands, rosette: ros };
}

export default CertificateUnveil;
