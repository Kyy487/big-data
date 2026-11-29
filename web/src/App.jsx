import { useEffect, useMemo, useRef, useState } from 'react'

/* ---------- format & label ---------- */

const nf = new Intl.NumberFormat('id-ID')
const fmt = (value, digits = 0) =>
  new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
const pct = (value, digits = 1) => `${fmt(value, digits)}%`

const ARMS = ['Placebo', 'VAX-A', 'VAX-B']
const ARM_LABEL = { Placebo: 'Plasebo', 'VAX-A': 'VAX-A', 'VAX-B': 'VAX-B' }

const COUNTRY_LABEL = {
  US: 'Amerika Serikat',
  Germany: 'Jerman',
  Japan: 'Jepang',
  France: 'Prancis',
  Indonesia: 'Indonesia',
}
const SEVERITY_LABEL = { none: 'Tidak ada', mild: 'Ringan', moderate: 'Sedang', severe: 'Berat' }
const SEVERITY_ORDER = ['none', 'mild', 'moderate', 'severe']
const SEX_LABEL = { male: 'Laki-laki', female: 'Perempuan', unknown: 'Tidak diketahui' }
const SYMPTOM_LABEL = {
  none: 'Tanpa keluhan',
  fever: 'Demam',
  headache: 'Sakit kepala',
  fatigue: 'Lelah',
  nausea: 'Mual',
}
const FACET_LABEL = {
  country: 'Negara',
  hospitalId: 'Rumah sakit',
  vaccineType: 'Vaksin',
  sex: 'Jenis kelamin',
  ageGroup: 'Kelompok usia',
  severity: 'Tingkat gejala',
}

const countryName = (value) => COUNTRY_LABEL[value] || value
const armName = (value) => ARM_LABEL[value] || value
const ageName = (value) => (value === 'unknown' ? 'Tidak diketahui' : value)

function optionLabel(facet, value) {
  if (facet === 'country') return countryName(value)
  if (facet === 'severity') return SEVERITY_LABEL[value] || value
  if (facet === 'sex') return SEX_LABEL[value] || value
  if (facet === 'ageGroup') return ageName(value)
  if (facet === 'vaccineType') return armName(value)
  return value
}

function fetchJson(path) {
  return fetch(path).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return response.json()
  })
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}

/* ---------- hooks ---------- */

function useInView(threshold = 0.25) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || seen) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { threshold },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [seen, threshold])
  return [ref, seen]
}

/* ---------- ikon ---------- */

function Icon({ name, size = 18 }) {
  const paths = {
    cross: <path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z" fill="currentColor" stroke="none" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    download: (
      <>
        <path d="M12 4v11" />
        <path d="m7 11 5 5 5-5" />
        <path d="M5 20h14" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </>
    ),
    close: (
      <>
        <path d="m6 6 12 12" />
        <path d="m18 6-12 12" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3 5 6v5c0 4.2 2.8 8 7 10 4.2-2 7-5.8 7-10V6l-7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

/* ---------- header ---------- */

const NAV = [
  ['efektivitas', 'Efektivitas'],
  ['rumah-sakit', 'Rumah sakit'],
  ['data', 'Data pasien'],
  ['kualitas', 'Kualitas data'],
  ['proses', 'Proses'],
]

function Header({ active }) {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > 24)
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const className = ['header', solid || open ? 'is-solid' : '', open ? 'is-open' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <header className={className}>
      <span className="header__progress" style={{ '--p': `${progress}%` }} aria-hidden="true" />
      <div className="wrap header__bar">
        <nav className="header__nav" aria-label="Navigasi utama">
          {NAV.map(([id, label], index) => (
            <a
              key={id}
              href={`#${id}`}
              className={[index === 0 ? 'is-primary' : '', active === id ? 'is-active' : '']
                .filter(Boolean)
                .join(' ')}
              aria-current={active === id ? 'true' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          className="header__toggle"
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={open ? 'close' : 'menu'} size={22} />
        </button>
      </div>

      <div className="header__sheet" hidden={!open}>
        <nav aria-label="Navigasi seluler">
          {NAV.map(([id, label], index) => (
            <a
              key={id}
              href={`#${id}`}
              className={index === 0 ? 'is-primary' : ''}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}

/* ---------- hero: simulasi 100 pasien ---------- */

function seededRanks(seed = 42) {
  let state = seed
  const rand = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const order = Array.from({ length: 100 }, (_, index) => index)
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  // rank[dot] = urutan titik itu "terinfeksi"; urutan sama dipakai semua kelompok
  const rank = new Array(100)
  order.forEach((dot, position) => {
    rank[dot] = position
  })
  return rank
}
const DOT_RANK = seededRanks()

function PatientGrid({ arm, risk, selected, armed, onSelect }) {
  const infected = Math.round(risk * 100)
  return (
    <button
      type="button"
      className={`cohort ${selected ? 'is-selected' : ''}`}
      onClick={() => onSelect(arm)}
      aria-pressed={selected}
      aria-label={`${armName(arm)}: sekitar ${infected} dari 100 pasien terinfeksi`}
    >
      <span className="cohort__grid" aria-hidden="true">
        {DOT_RANK.map((rank, index) => {
          const hit = rank < infected
          return (
            <i
              key={index}
              className={hit && armed ? 'dot dot--hit' : 'dot'}
              style={hit ? { transitionDelay: `${rank * 45}ms` } : undefined}
            />
          )
        })}
      </span>
      <span className="cohort__label">{armName(arm)}</span>
      <span className="cohort__count">
        <strong>{infected}</strong> dari 100
      </span>
    </button>
  )
}

function Hero({ summary, arm, setArm, hospitalCount, countryCount }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setArmed(true), 500)
    return () => clearTimeout(timer)
  }, [])

  const risks = Object.fromEntries(
    summary.queries.Q2.map((row) => [row.vaccine_type, Number(row.risk)]),
  )
  const efficacy = Object.fromEntries(summary.vaccineEfficacy.map((item) => [item.arm, item]))
  const current = efficacy[arm]

  return (
    <section className="hero" id="top">
      <svg className="hero__pulse" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path
          pathLength="1"
          d="M0 70h430l22-4 14 4h60l12-36 20 78 18-58 12 16h70l16-6 14 6h752"
        />
      </svg>

      <div className="wrap hero__inner">
        <div className="hero__copy">
          <p className="hero__note">
            <span className="hero__dot" /> {Object.keys(summary.queries).length} kueri Athena
          </p>
          <h1>Seberapa besar vaksin menurunkan risiko infeksi?</h1>
          <p className="hero__lead">
            Ringkasan uji klinis dari {hospitalCount} rumah sakit di {countryCount} negara,
            ditulis agar bisa dibaca tanpa latar belakang statistik. Tiap titik pada simulasi
            mewakili satu pasien.
          </p>
          <div className="hero__actions">
            <a className="btn btn--light" href="#efektivitas">
              Baca hasilnya
            </a>
            <a className="btn btn--outline" href="#data">
              Jelajahi data pasien
            </a>
          </div>
          <dl className="hero__facts">
            <div>
              <dt>Pasien dianalisis</dt>
              <dd>{nf.format(summary.volume.clean_rows)}</dd>
            </div>
            <div>
              <dt>Rumah sakit</dt>
              <dd>{hospitalCount}</dd>
            </div>
            <div>
              <dt>Kualitas data</dt>
              <dd>{pct(summary.veracity.quality_score_percent)}</dd>
            </div>
          </dl>
        </div>

        <div className="sim" aria-label="Simulasi 100 pasien per kelompok">
          <div className="sim__head">
            <h2>Jika ada 100 pasien di tiap kelompok</h2>
            <p>Titik merah adalah pasien yang terinfeksi setelah vaksinasi. Pilih kelompok untuk melihat rinciannya.</p>
          </div>
          <div className="sim__cohorts">
            {ARMS.map((name) => (
              <PatientGrid
                key={name}
                arm={name}
                risk={risks[name]}
                selected={arm === name}
                armed={armed}
                onSelect={setArm}
              />
            ))}
          </div>
          <div className="sim__readout" aria-live="polite">
            {current ? (
              <>
                <p className="sim__big">{pct(current.risk_vaccine * 100, 2)}</p>
                <p>
                  <strong>{armName(arm)}:</strong> risiko terinfeksi lebih rendah{' '}
                  {pct(current.ve_percent)} dibanding plasebo (rentang keyakinan 95%:{' '}
                  {pct(current.ci95_low_percent)}–{pct(current.ci95_high_percent)}).
                </p>
              </>
            ) : (
              <>
                <p className="sim__big">{pct(risks.Placebo * 100, 2)}</p>
                <p>
                  <strong>Plasebo:</strong> kelompok pembanding yang tidak menerima vaksin
                  sungguhan. Angka inilah patokan untuk menilai kedua vaksin.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- komponen umum ---------- */

function SectionHead({ kicker, title, children }) {
  return (
    <div className="section-head">
      <span className="section-head__kicker">{kicker}</span>
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  )
}

function Glossary({ items }) {
  return (
    <dl className="glossary">
      {items.map(([term, text]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ---------- efektivitas ---------- */

function EfficacyChart({ summary, arm, setArm, inView }) {
  const risks = Object.fromEntries(
    summary.queries.Q2.map((row) => [row.vaccine_type, Number(row.risk)]),
  )
  const maxRisk = Math.max(...Object.values(risks))

  return (
    <div className={`panel efficacy ${inView ? 'is-in' : ''}`}>
      <h3>Penurunan risiko infeksi dibanding plasebo</h3>
      <p className="panel__sub">Garis tipis menunjukkan rentang keyakinan 95%. Klik baris untuk melihat rincian.</p>

      <div className="axis" aria-hidden="true">
        {[0, 25, 50, 75, 100].map((tick) => (
          <span key={tick} style={{ left: `${tick}%` }}>
            {tick}%
          </span>
        ))}
      </div>
      <ul className="ve-list">
        {summary.vaccineEfficacy.map((item) => (
          <li key={item.arm}>
            <button
              type="button"
              className={`ve-row ${arm === item.arm ? 'is-selected' : ''}`}
              onClick={() => setArm(item.arm)}
              aria-pressed={arm === item.arm}
            >
              <span className="ve-row__name">{armName(item.arm)}</span>
              <span className="ve-row__track">
                <span className="ve-row__bar" style={{ '--w': `${item.ve_percent}%` }} />
                <span
                  className="ve-row__ci"
                  style={{
                    left: `${item.ci95_low_percent}%`,
                    width: `${item.ci95_high_percent - item.ci95_low_percent}%`,
                  }}
                />
              </span>
              <span className="ve-row__value">{pct(item.ve_percent)}</span>
            </button>
          </li>
        ))}
      </ul>

      <h3 className="panel__second">Risiko infeksi tiap kelompok</h3>
      <ul className="risk-list">
        {ARMS.map((name) => (
          <li key={name}>
            <button
              type="button"
              className={`risk-row ${arm === name ? 'is-selected' : ''}`}
              onClick={() => setArm(name)}
              aria-pressed={arm === name}
            >
              <span className="risk-row__name">{armName(name)}</span>
              <span className="risk-row__track">
                <span
                  className={`risk-row__bar ${name === 'Placebo' ? 'is-placebo' : ''}`}
                  style={{ '--w': `${(risks[name] / maxRisk) * 100}%` }}
                />
              </span>
              <span className="risk-row__value">{pct(risks[name] * 100, 2)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ArmDetail({ summary, arm }) {
  const item = summary.vaccineEfficacy.find((entry) => entry.arm === arm)
  const q2 = summary.queries.Q2.find((row) => row.vaccine_type === arm)
  const lab = summary.queries.Q4

  return (
    <div className="panel detail" aria-live="polite">
      <h3>Rincian {armName(arm)}</h3>
      {item ? (
        <>
          <p className="detail__big">{pct(item.ve_percent)}</p>
          <p className="detail__text">
            lebih rendah risikonya dibanding plasebo. Dari {nf.format(Number(q2.n))} pasien,{' '}
            {nf.format(Number(q2.infections))} terinfeksi.
          </p>
          <dl className="detail__list">
            <div>
              <dt>Risiko di kelompok ini</dt>
              <dd>{pct(item.risk_vaccine * 100, 2)}</dd>
            </div>
            <div>
              <dt>Risiko di plasebo</dt>
              <dd>{pct(item.risk_placebo * 100, 2)}</dd>
            </div>
            <div>
              <dt>Risiko relatif</dt>
              <dd>{fmt(item.relative_risk, 2)}</dd>
            </div>
            <div>
              <dt>Rentang keyakinan 95%</dt>
              <dd>
                {pct(item.ci95_low_percent)}–{pct(item.ci95_high_percent)}
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <>
          <p className="detail__big">{pct(Number(q2.risk) * 100, 2)}</p>
          <p className="detail__text">
            pasien plasebo terinfeksi ({nf.format(Number(q2.infections))} dari {nf.format(Number(q2.n))}). Plasebo
            adalah kelompok pembanding tanpa vaksin sungguhan.
          </p>
        </>
      )}
      <div className="detail__lab">
        <span>Rata-rata hasil laboratorium</span>
        <p>
          {lab.map((row) => (
            <span key={row.trial_arm}>
              {row.trial_arm === 'vaccine' ? 'Vaksin' : 'Plasebo'} <strong>{fmt(Number(row.avg_lab_result), 1)}</strong>
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}

function SeverityHeatmap({ rows }) {
  const [hover, setHover] = useState(null)
  const ages = [...new Set(rows.map((row) => row.age_group))].sort()
  const ratios = rows.map((row) => Number(row.severe_ratio) * 100)
  const min = Math.min(...ratios)
  const max = Math.max(...ratios)
  const cell = (arm, age) => rows.find((row) => row.vaccine_type === arm && row.age_group === age)
  const active = hover ? cell(hover.arm, hover.age) : null

  return (
    <div className="panel heat">
      <div className="heat__head">
        <div>
          <h3>Gejala berat menurut kelompok usia</h3>
          <p className="panel__sub">
            Persentase pasien dengan gejala berat. Semakin gelap warnanya, semakin tinggi angkanya.
          </p>
        </div>
        <p className="heat__readout" aria-live="polite">
          {active ? (
            <>
              <strong>
                {armName(active.vaccine_type)}, usia {ageName(active.age_group)}:
              </strong>{' '}
              {nf.format(Number(active.severe_events))} dari {nf.format(Number(active.n))} pasien (
              {pct(Number(active.severe_ratio) * 100, 2)})
            </>
          ) : (
            <>
              Rentang seluruh sel: {pct(min, 2)}–{pct(max, 2)}. Arahkan kursor ke sel untuk jumlah pasien.
            </>
          )}
        </p>
      </div>
      <div className="heat__scroll">
        <table className="heat__table">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Vaksin</span>
              </th>
              {ages.map((age) => (
                <th scope="col" key={age}>
                  {ageName(age)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ARMS.map((arm) => (
              <tr key={arm}>
                <th scope="row">{armName(arm)}</th>
                {ages.map((age) => {
                  const entry = cell(arm, age)
                  if (!entry) return <td key={age}>—</td>
                  const value = Number(entry.severe_ratio) * 100
                  const strength = max === min ? 0.5 : (value - min) / (max - min)
                  const alpha = 0.14 + strength * 0.7
                  return (
                    <td key={age}>
                      <button
                        type="button"
                        className="heat__cell"
                        style={{
                          background: `rgba(15, 139, 141, ${alpha})`,
                          color: alpha > 0.55 ? '#fff' : 'var(--ink)',
                        }}
                        onMouseEnter={() => setHover({ arm, age })}
                        onFocus={() => setHover({ arm, age })}
                        onMouseLeave={() => setHover(null)}
                        onBlur={() => setHover(null)}
                      >
                        {fmt(value, 2)}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Efficacy({ summary, arm, setArm }) {
  const [ref, inView] = useInView(0.2)
  return (
    <section className="section" id="efektivitas">
      <div className="wrap">
        <SectionHead
          kicker="01 · Efektivitas"
          title="Hasil utama: seberapa efektif tiap vaksin"
        >
          Pasien dibagi ke tiga kelompok: vaksin A, vaksin B, dan plasebo. Dengan membandingkan berapa
          banyak yang terinfeksi di tiap kelompok, kita bisa menghitung seberapa jauh vaksin
          menurunkan risiko. Garis di grafik menunjukkan estimasi VE, sedangkan area bayangannya
          menunjukkan rentang keyakinan 95%.
        </SectionHead>

        <div className="split" ref={ref}>
          <EfficacyChart summary={summary} arm={arm} setArm={setArm} inView={inView} />
          <ArmDetail summary={summary} arm={arm} />
        </div>

        <Glossary
          items={[
            ['Plasebo', 'Suntikan tanpa zat aktif. Dipakai sebagai pembanding.'],
            [
              'VE (efektivitas vaksin)',
              'Seberapa persen risiko infeksi turun dibanding plasebo. VE 60% berarti risiko 60% lebih rendah.',
            ],
            [
              'Rentang keyakinan 95%',
              'Kisaran nilai yang masuk akal untuk VE sebenarnya. Rentang sempit berarti estimasinya lebih pasti.',
            ],
          ]}
        />

        <SeverityHeatmap rows={summary.queries.Q3} />
      </div>
    </section>
  )
}

/* ---------- rumah sakit ---------- */

function Hospitals({ summary, onPick }) {
  const [ref, inView] = useInView(0.15)
  const rows = useMemo(
    () =>
      summary.queries.Q1.map((row) => ({
        id: row.hospital_id,
        country: row.country,
        count: Number(row.patient_count),
      })).sort((a, b) => a.id.localeCompare(b.id)),
    [summary],
  )
  const max = Math.max(...rows.map((row) => row.count))
  const severe = Object.fromEntries(
    summary.hospitals.map((item, index) => [item.hospital_id, { rank: index + 1, ratio: item.severe_ratio }]),
  )

  return (
    <section className="section section--tint" id="rumah-sakit">
      <div className="wrap">
        <SectionHead
          kicker="02 · Rumah sakit"
          title={`Sebaran pasien di ${rows.length} rumah sakit`}
        >
          Jumlah pasien yang dianalisis di tiap rumah sakit. Tiga rumah sakit dengan persentase gejala
          berat tertinggi diberi tanda. Klik satu baris untuk melihat sampel pasiennya dan
          membandingkan komposisi gejalanya.
        </SectionHead>

        <ul className={`hospital-list ${inView ? 'is-in' : ''}`} ref={ref}>
          {rows.map((row, index) => {
            const flag = severe[row.id]
            return (
              <li key={row.id}>
                <button
                  type="button"
                  className="hospital"
                  onClick={() => onPick(row.id, row.country)}
                  style={{ '--i': index }}
                >
                  <span className="hospital__id">{row.id}</span>
                  <span className="hospital__place">{countryName(row.country)}</span>
                  <span className="hospital__track">
                    <span className="hospital__bar" style={{ '--w': `${(row.count / max) * 100}%` }} />
                  </span>
                  <span className="hospital__count">{nf.format(row.count)} pasien</span>
                  <span className="hospital__flag">
                    {flag && (
                      <span className="tag tag--alert">
                        Gejala berat #{flag.rank} · {pct(flag.ratio * 100, 2)}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="foot-note">
          Tanda gejala berat hanya menghitung rumah sakit dengan minimal 1.000 pasien (hasil kueri Q5).
        </p>
      </div>
    </section>
  )
}

/* ---------- penjelajah data ---------- */

const FACETS_CHIPS = ['country', 'vaccineType']
const FACETS_SELECT = ['hospitalId', 'ageGroup', 'sex', 'severity']

function Chips({ facet, options, value, onChange }) {
  return (
    <div className="chips" role="group" aria-label={FACET_LABEL[facet]}>
      <button type="button" className={value === 'all' ? 'chip is-on' : 'chip'} onClick={() => onChange(facet, 'all')}>
        Semua
      </button>
      {options.map((option) => (
        <button
          type="button"
          key={option}
          className={value === option ? 'chip is-on' : 'chip'}
          onClick={() => onChange(facet, option)}
        >
          {optionLabel(facet, option)}
        </button>
      ))}
    </div>
  )
}

function exportCsv(rows) {
  const fields = [
    'country',
    'hospitalId',
    'vaccinationDate',
    'ageGroup',
    'sex',
    'vaccineType',
    'doseNumber',
    'infected',
    'severity',
    'symptom',
    'durationDays',
  ]
  const lines = [
    fields.join(','),
    ...rows.map((row) => fields.map((field) => JSON.stringify(row[field] ?? '')).join(',')),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'sampel-pasien-terfilter.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function Explorer({ summary, records, filters, setFilters, search, setSearch }) {
  const [page, setPage] = useState(1)
  const facets = summary.contract.facets
  const pageSize = summary.contract.pageSize || 10

  const options = useMemo(
    () =>
      Object.fromEntries(
        facets.map((facet) => [
          facet,
          [...new Set(records.map((row) => row[facet]))]
            .filter((value) => value !== null && value !== undefined && value !== '')
            .sort(),
        ]),
      ),
    [records, facets],
  )

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return records.filter((row) => {
      const facetsOk = facets.every((facet) => filters[facet] === 'all' || String(row[facet]) === filters[facet])
      if (!facetsOk) return false
      if (!needle) return true
      return [row.hospitalId, countryName(row.country), row.country, row.symptom, SYMPTOM_LABEL[row.symptom], row.vaccineType]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    })
  }, [records, facets, filters, search])

  useEffect(() => {
    setPage(1)
  }, [filters, search])

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, pageCount)
  const pageRows = rows.slice((current - 1) * pageSize, current * pageSize)

  const total = rows.length
  const infected = rows.filter((row) => row.infected === 1).length
  const severe = rows.filter((row) => row.severity === 'severe').length
  const activeCount = facets.filter((facet) => filters[facet] !== 'all').length + (search.trim() ? 1 : 0)

  const byArm = ARMS.map((name) => {
    const group = rows.filter((row) => row.vaccineType === name)
    const hit = group.filter((row) => row.infected === 1).length
    return { name, n: group.length, rate: group.length ? (hit / group.length) * 100 : null }
  })
  const maxRate = Math.max(1, ...byArm.map((item) => item.rate || 0))
  const severityCounts = SEVERITY_ORDER.map((key) => ({
    key,
    count: rows.filter((row) => row.severity === key).length,
  }))

  const update = (facet, value) => setFilters((currentFilters) => ({ ...currentFilters, [facet]: value }))
  const reset = () => {
    setFilters(Object.fromEntries(facets.map((facet) => [facet, 'all'])))
    setSearch('')
  }

  return (
    <section className="section" id="data">
      <div className="wrap">
        <SectionHead kicker="03 · Data pasien" title="Jelajahi sampel data pasien">
          Saring berdasarkan negara, vaksin, usia, dan lainnya. Angka dan tabel di bawah langsung
          menyesuaikan. Sampel berisi {nf.format(summary.contract.sampledRecords)} baris tanpa
          identitas pasien, sehingga aman untuk dibagikan sebagai contoh eksplorasi.
        </SectionHead>

        <div className="explorer">
          <aside className="filters" aria-label="Filter data">
            <div className="filters__top">
              <h3>Filter</h3>
              <button type="button" className="link-btn" onClick={reset} disabled={!activeCount}>
                Atur ulang{activeCount ? ` (${activeCount})` : ''}
              </button>
            </div>

            <label className="field">
              <span>Cari</span>
              <div className="search">
                <Icon name="search" size={16} />
                <input
                  type="search"
                  value={search}
                  placeholder="Negara, rumah sakit, keluhan"
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </label>

            {FACETS_CHIPS.map((facet) => (
              <div className="field" key={facet}>
                <span>{FACET_LABEL[facet]}</span>
                <Chips facet={facet} options={options[facet] || []} value={filters[facet] || 'all'} onChange={update} />
              </div>
            ))}

            {FACETS_SELECT.map((facet) => (
              <label className="field" key={facet}>
                <span>{FACET_LABEL[facet]}</span>
                <select value={filters[facet] || 'all'} onChange={(event) => update(facet, event.target.value)}>
                  <option value="all">Semua</option>
                  {(facet === 'severity'
                    ? SEVERITY_ORDER.filter((key) => (options[facet] || []).includes(key))
                    : options[facet] || []
                  ).map((option) => (
                    <option key={option} value={option}>
                      {optionLabel(facet, option)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </aside>

          <div className="results">
            <div className="stats">
              <div className="stat">
                <span>Pasien cocok</span>
                <strong>{nf.format(total)}</strong>
                <small>dari {nf.format(records.length)} di sampel</small>
              </div>
              <div className="stat">
                <span>Terinfeksi</span>
                <strong>{total ? pct((infected / total) * 100) : '—'}</strong>
                <small>{nf.format(infected)} pasien</small>
              </div>
              <div className="stat">
                <span>Gejala berat</span>
                <strong>{total ? pct((severe / total) * 100) : '—'}</strong>
                <small>{nf.format(severe)} pasien</small>
              </div>
            </div>

            <div className="mini-charts">
              <div className="panel">
                <h3>Infeksi per kelompok</h3>
                <ul className="bars">
                  {byArm.map((item) => (
                    <li key={item.name}>
                      <span className="bars__name">{armName(item.name)}</span>
                      <span className="bars__track">
                        <span
                          className={`bars__fill ${item.name === 'Placebo' ? 'is-placebo' : ''}`}
                          style={{ width: item.rate ? `${(item.rate / maxRate) * 100}%` : 0 }}
                        />
                      </span>
                      <span className="bars__value">{item.rate === null ? '—' : pct(item.rate)}</span>
                    </li>
                  ))}
                </ul>
                <p className="panel__sub">Dihitung dari sampel yang terfilter, bukan dari seluruh data.</p>
              </div>
              <div className="panel">
                <h3>Tingkat gejala</h3>
                <div className="stack" role="img" aria-label="Komposisi tingkat gejala">
                  {severityCounts.map((item) => (
                    <span
                      key={item.key}
                      className={`stack__part sev-${item.key}`}
                      style={{ flexGrow: item.count }}
                      title={`${SEVERITY_LABEL[item.key]}: ${nf.format(item.count)}`}
                    />
                  ))}
                </div>
                <ul className="legend">
                  {severityCounts.map((item) => (
                    <li key={item.key}>
                      <i className={`sev-${item.key}`} />
                      {SEVERITY_LABEL[item.key]}
                      <strong>{nf.format(item.count)}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="panel table-panel">
              <div className="table-panel__head">
                <p>
                  Halaman {current} dari {pageCount}
                </p>
                <button type="button" className="link-btn" onClick={() => exportCsv(rows)} disabled={!rows.length}>
                  <Icon name="download" size={15} /> Unduh CSV
                </button>
              </div>
              {pageRows.length ? (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Rumah sakit</th>
                        <th>Vaksin</th>
                        <th>Pasien</th>
                        <th>Dosis</th>
                        <th>Infeksi</th>
                        <th>Gejala</th>
                        <th>Keluhan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((row, index) => (
                        <tr key={`${current}-${index}`}>
                          <td>{formatDate(row.vaccinationDate)}</td>
                          <td>
                            <strong>{row.hospitalId}</strong>
                            <small>{countryName(row.country)}</small>
                          </td>
                          <td>{armName(row.vaccineType)}</td>
                          <td>
                            {ageName(row.ageGroup)}
                            <small>{SEX_LABEL[row.sex] || row.sex}</small>
                          </td>
                          <td>{row.doseNumber}</td>
                          <td>
                            <span className={`tag ${row.infected === 1 ? 'tag--alert' : 'tag--calm'}`}>
                              {row.infected === 1 ? 'Ya' : 'Tidak'}
                            </span>
                          </td>
                          <td>
                            <span className={`tag tag--sev-${row.severity}`}>{SEVERITY_LABEL[row.severity] || row.severity}</span>
                          </td>
                          <td>
                            {SYMPTOM_LABEL[row.symptom] || row.symptom}
                            {row.symptom !== 'none' && <small>{row.durationDays} hari</small>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty">
                  <p>Tidak ada pasien yang cocok dengan filter ini.</p>
                  <button type="button" className="btn btn--solid" onClick={reset}>
                    Atur ulang filter
                  </button>
                </div>
              )}
              <div className="pager">
                <button type="button" onClick={() => setPage(Math.max(1, current - 1))} disabled={current === 1}>
                  Sebelumnya
                </button>
                <span>
                  {current} / {pageCount}
                </span>
                <button type="button" onClick={() => setPage(Math.min(pageCount, current + 1))} disabled={current === pageCount}>
                  Berikutnya
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- kualitas data ---------- */

function Quality({ summary }) {
  const [ref, inView] = useInView(0.2)
  const { raw_rows: raw, clean_rows: clean } = summary.volume
  const removed = raw - clean
  const detected = summary.quality.detected
  const issues = [
    ['Usia tidak valid', detected.invalid_age, 'Baris dibuang'],
    ['Tanggal vaksinasi tidak valid', detected.invalid_date, 'Baris dibuang'],
    ['Kategori gejala tidak baku', detected.nonstandard_severity, 'Diseragamkan'],
    ['Kunci ganda', detected.duplicate_keys, 'Duplikat dihapus'],
    ['Hasil lab kosong', detected.empty_lab_result, 'Diisi rata-rata'],
    ['Tingkat gejala kosong', detected.empty_severity, 'Diisi “tidak ada”'],
    ['Jenis kelamin kosong', detected.empty_sex, 'Diisi “tidak diketahui”'],
  ]
  const maxIssue = Math.max(...issues.map((item) => item[1]))
  const formats = Object.entries(summary.variety.date_formats_detected)
    .map(([label, count]) => [label.replace(' or ', ' atau ').replace('invalid/other', 'Tidak valid / lainnya'), count])
    .sort((x, y) => y[1] - x[1])
  const maxFormat = Math.max(...formats.map((item) => item[1]))

  return (
    <section className="section section--tint" id="kualitas">
      <div className="wrap">
        <SectionHead kicker="04 · Kualitas data" title="Seberapa bersih datanya">
          Data mentah dari banyak rumah sakit tidak seragam: format tanggal, nama keluhan, dan kode
          negara bisa berbeda. Sebelum dianalisis, data dibersihkan, diseragamkan, dan identitas
          pasien dibuang.
        </SectionHead>

        <div className={`quality ${inView ? 'is-in' : ''}`} ref={ref}>
          <div className="panel quality__flow">
            <h3>Dari data mentah ke data layak olah</h3>
            <div className="flow">
              <div className="flow__row">
                <span>Data mentah</span>
                <div className="flow__track">
                  <span className="flow__bar flow__bar--raw" />
                </div>
                <strong>{nf.format(raw)}</strong>
              </div>
              <div className="flow__row">
                <span>Layak olah</span>
                <div className="flow__track">
                  <span className="flow__bar flow__bar--clean" style={{ '--w': `${(clean / raw) * 100}%` }} />
                </div>
                <strong>{nf.format(clean)}</strong>
              </div>
            </div>
            <p className="quality__sum">
              {nf.format(removed)} baris ({pct((removed / raw) * 100, 2)}) dibuang. Skor kualitas akhir{' '}
              <strong>{pct(summary.veracity.quality_score_percent, 2)}</strong>.
            </p>
            <div className="privacy">
              <Icon name="shield" size={20} />
              <p>
                Kolom identitas pasien (<code>{summary.quality.actions.pii_column_removed}</code>) dibuang. Pemeriksaan
                hash privasi menemukan {nf.format(detected.privacy_hash_mismatch)} ketidakcocokan.
              </p>
            </div>
          </div>

          <div className="panel">
            <h3>Masalah yang ditemukan dan penanganannya</h3>
            <p className="panel__sub">Satu baris bisa punya lebih dari satu masalah.</p>
            <ul className="issues">
              {issues.map(([label, count, action]) => (
                <li key={label}>
                  <div className="issues__top">
                    <span>{label}</span>
                    <strong>{nf.format(count)}</strong>
                  </div>
                  <div className="issues__track">
                    <span style={{ '--w': `${(count / maxIssue) * 100}%` }} />
                  </div>
                  <small>{action}</small>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel">
            <h3>Format tanggal yang bercampur</h3>
            <p className="panel__sub">Tanggal tercatat dalam beberapa format; semuanya diseragamkan sebelum dianalisis.</p>
            <ul className="bars bars--plain">
              {formats.map(([label, count]) => (
                <li key={label}>
                  <span className="bars__name bars__name--wide">{label}</span>
                  <span className="bars__track">
                    <span className="bars__fill is-neutral" style={{ width: `${(count / maxFormat) * 100}%` }} />
                  </span>
                  <span className="bars__value">{nf.format(count)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- proses & kueri ---------- */

const QUERY_INFO = {
  Q1: ['Pasien per rumah sakit', 'Jumlah pasien di tiap rumah sakit.'],
  Q2: ['Risiko infeksi per vaksin', 'Berapa persen pasien yang terinfeksi di tiap kelompok.'],
  Q3: ['Gejala berat per usia', 'Persentase gejala berat menurut vaksin dan kelompok usia.'],
  Q4: ['Hasil laboratorium rata-rata', 'Rata-rata hasil lab pada kelompok vaksin dan plasebo.'],
  Q5: ['Gejala berat tertinggi', 'Tiga rumah sakit teratas dengan minimal 1.000 pasien.'],
}
const COLUMN_LABEL = {
  country: 'Negara',
  hospital_id: 'Rumah sakit',
  patient_count: 'Jumlah pasien',
  vaccine_type: 'Vaksin',
  n: 'Pasien',
  infections: 'Infeksi',
  risk: 'Risiko',
  age_group: 'Kelompok usia',
  severe_events: 'Gejala berat',
  severe_ratio: 'Persentase gejala berat',
  trial_arm: 'Kelompok uji',
  avg_lab_result: 'Rata-rata hasil lab',
}

function queryCell(key, value) {
  if (key === 'country') return countryName(value)
  if (key === 'vaccine_type') return armName(value)
  if (key === 'trial_arm') return value === 'vaccine' ? 'Vaksin' : 'Plasebo'
  if (key === 'age_group') return ageName(value)
  if (key === 'risk' || key === 'severe_ratio') return pct(Number(value) * 100, 2)
  if (key === 'avg_lab_result') return fmt(Number(value), 1)
  if (['n', 'infections', 'severe_events', 'patient_count'].includes(key)) return nf.format(Number(value))
  return value
}

function Process({ summary }) {
  const [active, setActive] = useState('Q1')
  const v = summary.velocity
  const athena = v.athena || []
  const scanned = athena.reduce((sum, item) => sum + (item.data_scanned_bytes || 0), 0)
  const millis = athena.reduce((sum, item) => sum + (item.engine_execution_ms || 0), 0)
  const rows = summary.queries[active]
  const headers = Object.keys(rows[0])
  const steps = [
    ['Kumpulkan', 'CSV mentah dibaca dan disimpan di S3.', `${fmt(v.ingest_seconds, 1)} dtk`],
    ['Bersihkan', 'Nilai diseragamkan, identitas pasien dibuang.', `${fmt(v.transform_seconds, 1)} dtk`],
    ['Simpan sebagai Parquet', `Ukuran turun ${pct(summary.volume.storage_saving_percent)} dari CSV.`, `${fmt(v.parquet_write_seconds, 1)} dtk`],
    ['Tanya Athena', 'Kueri SQL (Q1–Q5 dan hitungan VE) dijalankan pada data akhir.', `${fmt(millis / 1000, 1)} dtk`],
  ]

  return (
    <section className="section" id="proses">
      <div className="wrap">
        <SectionHead kicker="05 · Pipeline" title="Bagaimana angka ini dihasilkan">
          Angka di halaman ini berasal dari kueri Athena berikut. Efektivitas vaksin dihitung dari
          risiko infeksi pada Q2, lalu dirangkum bersama metrik kualitas dan throughput pipeline.
        </SectionHead>

        <ol className="steps">
          {steps.map(([title, text, time], index) => (
            <li key={title}>
              <span className="steps__n">{index + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
              <small>{time}</small>
            </li>
          ))}
        </ol>
        <p className="foot-note">
          Total pipeline {fmt(v.total_pipeline_seconds, 1)} detik, sekitar {nf.format(Math.round(v.throughput_rows_per_second))} baris per detik.
        </p>

        <div className="panel queries">
          <div className="tabs" role="tablist" aria-label="Kueri Athena">
            {Object.keys(summary.queries).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active === key}
                className={active === key ? 'tab is-on' : 'tab'}
                onClick={() => setActive(key)}
              >
                <b>{key}</b>
                <span>{QUERY_INFO[key]?.[0]}</span>
              </button>
            ))}
          </div>
          <p className="queries__desc">{QUERY_INFO[active]?.[1]}</p>
          <div className="table-scroll queries__table">
            <table className="data-table">
              <thead>
                <tr>
                  {headers.map((header) => (
                    <th key={header}>{COLUMN_LABEL[header] || header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    {headers.map((header) => (
                      <td key={header}>{queryCell(header, row[header])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="foot-note foot-note--inset">
            Athena {summary.athenaRegion || '—'} · {summary.athenaBucket || '—'} · {athena.length} pernyataan ·{' '}
            {nf.format(scanned)} byte dipindai · {nf.format(millis)} ms
          </p>
        </div>
      </div>
    </section>
  )
}

/* ---------- FAQ & footer ---------- */

function Faq({ summary }) {
  const items = [
    [
      'Apakah ini bukti klinis yang nyata?',
      'Bukan. Seluruh data dibuat secara sintetis untuk menunjukkan bahwa pipeline analitik berjalan. Angkanya tidak boleh dipakai untuk keputusan medis.',
    ],
    [
      'Apakah ada identitas pasien di sini?',
      `Tidak. Kolom ${summary.quality.actions.pii_column_removed} dibuang saat pembersihan, dan sampel di halaman ini hanya memuat kolom yang dibutuhkan untuk analisis.`,
    ],
    [
      'Mengapa angka ringkasan tidak berubah saat saya memakai filter?',
      'Angka efektivitas dan kualitas berasal dari seluruh data lewat Athena. Filter hanya memengaruhi sampel 5.000 baris di bagian Data pasien.',
    ],
    [
      'Bagaimana VE dihitung?',
      'VE = 1 dikurangi risiko relatif. Risiko relatif adalah risiko infeksi di kelompok vaksin dibagi risiko di kelompok plasebo. Rentang keyakinan 95% memakai metode Wald pada log risiko relatif.',
    ],
  ]
  return (
    <section className="section section--tint">
      <div className="wrap faq">
        <div className="section-head section-head--faq">
          <span className="section-head__kicker">06 · Tanya jawab</span>
          <h2>Pertanyaan yang sering muncul</h2>
          <p>
            Jawaban singkat agar angka di halaman ini dibaca dengan tepat. Cari tahu arti VE, rentang
            keyakinan, dan batasan sampel yang dipakai.
          </p>
        </div>
        <div className="faq__list">
          {items.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function Footer({ summary, updatedAt }) {
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div>
          <a className="brand brand--footer" href="#top">
            <span className="brand__mark">
              <Icon name="cross" size={16} />
            </span>
            <span className="brand__name">
              Analitik Vaksin
              <small>Big Data · Kelompok 10</small>
            </span>
          </a>
          <p className="footer__disclaimer">{summary.disclaimer}</p>
        </div>
        <div>
          <h3>Halaman</h3>
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </div>
        <div>
          <h3>Sumber data</h3>
          <span>Athena {summary.athenaRegion || '—'}</span>
          <span>{summary.athenaBucket || '—'}</span>
          <span>Diperbarui {formatDate(updatedAt)}</span>
        </div>
      </div>
      <div className="wrap footer__bottom">
        <span>© 2026 Kelompok 10 · IFB-451 Big Data</span>
        <span>Modul 10 · Analitik uji klinis vaksin</span>
      </div>
    </footer>
  )
}

/* ---------- aplikasi ---------- */

export default function App() {
  const [summary, setSummary] = useState(null)
  const [records, setRecords] = useState([])
  const [filters, setFilters] = useState({})
  const [search, setSearch] = useState('')
  const [arm, setArm] = useState('VAX-A')
  const [active, setActive] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const base = import.meta.env.BASE_URL
    Promise.all([fetchJson(`${base}data/summary.json`), fetchJson(`${base}data/records.json`)])
      .then(([summaryData, recordsData]) => {
        setSummary(summaryData)
        setRecords(recordsData.rows || [])
        setFilters(Object.fromEntries(summaryData.contract.facets.map((facet) => [facet, 'all'])))
      })
      .catch((reason) => setError(reason.message))
  }, [])

  useEffect(() => {
    if (!summary) return undefined
    const ids = NAV.map(([id]) => id)
    const visible = new Map()
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0))
        const best = [...visible.entries()].sort((a, b) => b[1] - a[1])[0]
        setActive(best && best[1] > 0 ? best[0] : '')
      },
      { rootMargin: '-30% 0px -50% 0px', threshold: [0, 0.1, 0.3, 0.6] },
    )
    ids.forEach((id) => {
      const node = document.getElementById(id)
      if (node) observer.observe(node)
    })
    return () => observer.disconnect()
  }, [summary])

  function pickHospital(hospitalId, country) {
    setSearch('')
    setFilters((current) => ({
      ...Object.fromEntries(Object.keys(current).map((key) => [key, 'all'])),
      hospitalId,
      country,
    }))
    document.getElementById('data')?.scrollIntoView({ behavior: 'smooth' })
  }

  if (error) {
    return (
      <main className="state">
        <div className="state__box">
          <h1>Data belum bisa dimuat</h1>
          <p>
            Berkas <code>public/data/summary.json</code> atau <code>records.json</code> tidak terbaca ({error}). Jalankan{' '}
            <code>python export_summary.py</code> di folder <code>web</code>, lalu muat ulang halaman.
          </p>
        </div>
      </main>
    )
  }

  if (!summary) {
    return (
      <main className="state">
        <div className="state__box">
          <span className="state__pulse" aria-hidden="true" />
          <p>Memuat data analitik…</p>
        </div>
      </main>
    )
  }

  const hospitalCount = summary.queries.Q1.length
  const countryCount = new Set(summary.queries.Q1.map((row) => row.country)).size
  const updatedAt = summary.athenaRefreshedAtUtc || summary.generatedAtUtc

  return (
    <>
      <Header active={active} />
      <main>
        <Hero summary={summary} arm={arm} setArm={setArm} hospitalCount={hospitalCount} countryCount={countryCount} />
        <Efficacy summary={summary} arm={arm} setArm={setArm} />
        <Hospitals summary={summary} onPick={pickHospital} />
        <Explorer
          summary={summary}
          records={records}
          filters={filters}
          setFilters={setFilters}
          search={search}
          setSearch={setSearch}
        />
        <Quality summary={summary} />
        <Process summary={summary} />
        <Faq summary={summary} />
      </main>
      <Footer summary={summary} updatedAt={updatedAt} />
    </>
  )
}
