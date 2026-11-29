import { lazy, Suspense, useEffect, useMemo, useState } from 'react'

const ChartBundle = lazy(() => import('./charts.jsx'))

const idNumber = new Intl.NumberFormat('id-ID')
const idDecimal = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const idFine = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 })

const FACET_LABELS = {
  country: 'Negara',
  hospitalId: 'Rumah sakit',
  vaccineType: 'Vaksin',
  sex: 'Jenis kelamin',
  ageGroup: 'Kelompok usia',
  severity: 'Tingkat gejala',
}

const VALUE_LABELS = {
  none: 'Tidak ada',
  mild: 'Ringan',
  moderate: 'Sedang',
  severe: 'Berat',
  male: 'Laki-laki',
  female: 'Perempuan',
  unknown: 'Tidak diketahui',
}

function labelFor(key) {
  return (
    FACET_LABELS[key] ||
    key.replace(/([A-Z])/g, ' $1').replace(/^./, (value) => value.toUpperCase())
  )
}

function displayValue(value) {
  return VALUE_LABELS[String(value).toLowerCase()] || value
}

function formatCell(value) {
  if (value === '' || value === undefined || value === null) return '—'
  const numeric = Number(value)
  if (!Number.isNaN(numeric)) {
    return Number.isInteger(numeric) ? idNumber.format(numeric) : idFine.format(numeric)
  }
  return displayValue(value)
}

function fetchJson(path) {
  return fetch(path).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return response.json()
  })
}

function Icon({ name, className = '' }) {
  const paths = {
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    shield: (
      <>
        <path d="M12 3 5 6v5c0 4.2 2.8 8 7 10 4.2-2 7-5.8 7-10V6l-7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19h16" />
        <path d="M7 16V10" />
        <path d="M12 16V5" />
        <path d="M17 16v-4" />
      </>
    ),
    database: (
      <>
        <path d="M4 6c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3Z" />
        <path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6" />
        <path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
      </>
    ),
    spark: (
      <>
        <path d="M12 3v4m0 10v4M3 12h4m10 0h4" />
        <path d="m5.6 5.6 2.8 2.8m7.2 7.2 2.8 2.8m0-12.8-2.8 2.8m-7.2 7.2-2.8 2.8" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    document: (
      <>
        <path d="M6 3h8l4 4v14H6z" />
        <path d="M14 3v5h5" />
        <path d="M9 12h6m-6 4h6" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
  }
  return (
    <svg
      className={`icon ${className}`.trim()}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || null}
    </svg>
  )
}

function Card({ label, value, detail, tone = 'teal' }) {
  return (
    <div className={`metric tone-${tone}`}>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <span className="metric-detail">{detail}</span>
    </div>
  )
}

function Panel({ title, children, subtitle, className = '' }) {
  return (
    <section className={`panel ${className}`.trim()}>
      <h3>{title}</h3>
      {subtitle && <p className="panel-subtitle">{subtitle}</p>}
      {children}
    </section>
  )
}

function SectionHead({ index, kicker, title, description }) {
  return (
    <div className="section-head">
      <span className="section-kicker">
        <span>{index}</span>
        {kicker}
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}

function FeatureCard({ icon, tag, title, description, href }) {
  return (
    <a className="feature-card" href={href}>
      <span className="feature-icon">
        <Icon name={icon} />
      </span>
      <span className="feature-tag">{tag}</span>
      <h3>{title}</h3>
      <p>{description}</p>
      <span className="feature-link">
        Lihat bagian <Icon name="arrow" />
      </span>
    </a>
  )
}

function StepCard({ number, icon, title, description }) {
  return (
    <div className="step-card">
      <span className="step-number">{number}</span>
      <span className="step-icon">
        <Icon name={icon} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}

function HeroPreview({ summary, volume, veracity, velocity, bestEfficacy, updatedAt, athenaCount }) {
  return (
    <div className="hero-preview" aria-label="Pratinjau ringkasan analitik">
      <div className="preview-window">
        <div className="preview-top">
          <span className="preview-dots">
            <i />
            <i />
            <i />
          </span>
          <span>Ringkasan eksekutif</span>
          <span className="preview-live">Live</span>
        </div>
        <div className="preview-body">
          <div className="preview-heading">
            <span>
              Diperbarui{' '}
              {new Date(updatedAt).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
            <strong>Analitik Vaksin</strong>
          </div>
          <div className="preview-metrics">
            <div>
              <span>Baris bersih</span>
              <strong>{idNumber.format(volume.clean_rows)}</strong>
            </div>
            <div>
              <span>Skor kualitas</span>
              <strong>{idDecimal.format(veracity.quality_score_percent)}%</strong>
            </div>
            <div>
              <span>VE terbaik</span>
              <strong>{idDecimal.format(bestEfficacy.ve_percent)}%</strong>
            </div>
          </div>
          <div className="preview-chart">
            <div className="preview-chart-head">
              <span>Efektivitas vaksin</span>
              <span>IK95 tersedia</span>
            </div>
            {summary.vaccineEfficacy.map((entry) => (
              <div className="preview-bar" key={entry.arm}>
                <span>{entry.arm}</span>
                <div className="preview-track">
                  <i style={{ width: `${entry.ve_percent}%` }} />
                </div>
                <strong>{idDecimal.format(entry.ve_percent)}%</strong>
              </div>
            ))}
          </div>
          <div className="preview-footer">
            <Icon name="check" /> {athenaCount} pernyataan Athena berhasil
          </div>
        </div>
      </div>
      <div className="preview-float preview-float-top">
        <Icon name="shield" /> Kualitas {idDecimal.format(veracity.quality_score_percent)}%
      </div>
      <div className="preview-float preview-float-bottom">
        <Icon name="clock" /> {velocity.total_pipeline_seconds} dtk pipeline
      </div>
    </div>
  )
}

function DataTable({ rows }) {
  if (!rows.length) return <p className="empty">Tidak ada baris yang cocok.</p>
  const headers = Object.keys(rows[0])
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{labelFor(header)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {headers.map((header) => (
                <td key={header}>{formatCell(row[header])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function FactList({ facts }) {
  return (
    <dl className="facts">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function App() {
  const [summary, setSummary] = useState(null)
  const [records, setRecords] = useState([])
  const [filters, setFilters] = useState({})
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [activeQuery, setActiveQuery] = useState('Q1')
  const [activeSection, setActiveSection] = useState('overview')
  const [error, setError] = useState('')

  useEffect(() => {
    const ids = ['overview', 'features', 'explore', 'charts', 'reports']
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActiveSection(visible.target.id)
      },
      { rootMargin: '-100px 0px -60% 0px', threshold: [0, 0.1, 0.25, 0.5] },
    )
    ids.forEach((id) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [summary])

  useEffect(() => {
    const base = import.meta.env.BASE_URL
    Promise.all([fetchJson(`${base}data/summary.json`), fetchJson(`${base}data/records.json`)])
      .then(([summaryData, recordsData]) => {
        setSummary(summaryData)
        setRecords(recordsData.rows || [])
        setFilters(
          Object.fromEntries(summaryData.contract.facets.map((facet) => [facet, 'all'])),
        )
      })
      .catch((reason) => setError(reason.message))
  }, [])

  const facets = summary?.contract.facets || []
  const pageSize = summary?.contract.pageSize || 10

  const facetOptions = useMemo(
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

  const filteredRows = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return records.filter((row) => {
      const matchesFacets = facets.every(
        (facet) => filters[facet] === 'all' || String(row[facet]) === filters[facet],
      )
      const matchesSearch =
        !needle ||
        [row.hospitalId, row.country, row.symptom, row.vaccineType]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle))
      return matchesFacets && matchesSearch
    })
  }, [records, facets, filters, search])

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  function updateFilter(facet, value) {
    setFilters((current) => ({ ...current, [facet]: value }))
    setPage(1)
  }

  function resetFilters() {
    setFilters(Object.fromEntries(facets.map((facet) => [facet, 'all'])))
    setSearch('')
    setPage(1)
  }

  if (error) {
    return (
      <main className="state-page">
        <div className="notice error">Gagal memuat data web: {error}</div>
      </main>
    )
  }

  if (!summary) {
    return (
      <main className="state-page">
        <div className="notice">Memuat halaman analitik…</div>
      </main>
    )
  }

  const volume = summary.volume
  const velocity = summary.velocity
  const veracity = summary.veracity
  const variety = summary.variety
  const queryNames = Object.keys(summary.queries)
  const athenaStats = summary.velocity.athena || []
  const athenaScanned = athenaStats.reduce((total, item) => total + (item.data_scanned_bytes || 0), 0)
  const athenaMillis = athenaStats.reduce((total, item) => total + (item.engine_execution_ms || 0), 0)
  const updatedAt = summary.athenaRefreshedAtUtc || summary.generatedAtUtc
  const bestEfficacy = summary.vaccineEfficacy.reduce((best, item) =>
    item.ve_percent > best.ve_percent ? item : best,
  )
  const navItems = [
    ['overview', 'Ringkasan'],
    ['features', 'Kemampuan'],
    ['explore', 'Jelajahi'],
    ['charts', 'Visualisasi'],
    ['reports', 'Laporan'],
  ]

  return (
    <div className="site">
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="Kembali ke atas">
            <span className="brand-mark">VA</span>
            <span className="brand-text">
              <strong>Analitik Vaksin</strong>
              <small>Big Data · Kelompok 10</small>
            </span>
          </a>
          <nav className="site-nav" aria-label="Navigasi halaman">
            {navItems.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className={activeSection === id ? 'active' : ''}
                aria-current={activeSection === id ? 'true' : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <span className="header-pill">
              <i /> Data sintetis
            </span>
            <a className="button button-sm primary" href="#explore">
              Buka data <Icon name="arrow" />
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-glow hero-glow-one" aria-hidden="true" />
          <div className="hero-glow hero-glow-two" aria-hidden="true" />
          <div className="container hero-inner">
            <div className="hero-copy">
              <span className="hero-badge">
                <Icon name="spark" /> Analitik klinis · Modul 10
              </span>
              <h1>
                Dari data uji klinis menjadi{' '}
                <span className="hero-accent">keputusan yang lebih jernih.</span>
              </h1>
              <p className="hero-subtitle">
                Kualitas data, efektivitas vaksin, dan hasil kueri Athena hadir dalam satu ruang
                kerja yang rapi, aman, dan mudah dipahami tim rumah sakit.
              </p>
              <div className="hero-actions">
                <a className="button primary" href="#explore">
                  Jelajahi data <Icon name="arrow" />
                </a>
                <a className="button ghost" href="#reports">
                  Lihat laporan
                </a>
              </div>
              <ul className="hero-proof">
                <li>
                  <Icon name="check" /> {athenaStats.length} kueri Athena berhasil
                </li>
                <li>
                  <Icon name="check" /> Tanpa identitas pasien
                </li>
                <li>
                  <Icon name="check" /> Diperbarui {new Date(updatedAt).toLocaleDateString('id-ID')}
                </li>
              </ul>
            </div>
            <HeroPreview
              summary={summary}
              volume={volume}
              veracity={veracity}
              velocity={velocity}
              bestEfficacy={bestEfficacy}
              updatedAt={updatedAt}
              athenaCount={athenaStats.length}
            />
          </div>
          <div className="container">
            <div className="hero-stats">
              <div className="hero-stat">
                <span>Baris layak olah</span>
                <strong>{idNumber.format(volume.clean_rows)}</strong>
              </div>
              <div className="hero-stat">
                <span>Skor kualitas</span>
                <strong>{idDecimal.format(veracity.quality_score_percent)}%</strong>
              </div>
              <div className="hero-stat">
                <span>VE terbaik</span>
                <strong>{idDecimal.format(bestEfficacy.ve_percent)}%</strong>
              </div>
              <div className="hero-stat">
                <span>Penghematan ruang</span>
                <strong>{idDecimal.format(volume.storage_saving_percent)}%</strong>
              </div>
            </div>
          </div>
        </section>

        <section id="overview" className="section">
          <div className="container">
            <SectionHead
              index="01"
              kicker="Ringkasan"
              title="Angka utama, langsung terbaca"
              description="Hasil pipeline dari Athena ditampilkan apa adanya. Angka di bawah tidak berubah saat sampel disaring."
            />
            <div className="metrics">
              <Card label="Baris mentah" value={idNumber.format(volume.raw_rows)} detail="dari CSV sumber" tone="teal" />
              <Card label="Baris bersih" value={idNumber.format(volume.clean_rows)} detail={`${idDecimal.format(veracity.rows_passed_percent)}% lolos pemeriksaan`} tone="blue" />
              <Card label="Skor kualitas" value={`${idDecimal.format(veracity.quality_score_percent)}%`} detail="setelah pembersihan" tone="violet" />
              <Card label="VE VAX-A" value={`${idDecimal.format(summary.vaccineEfficacy[0].ve_percent)}%`} detail={`IK95 ${idDecimal.format(summary.vaccineEfficacy[0].ci95_low_percent)}–${idDecimal.format(summary.vaccineEfficacy[0].ci95_high_percent)}%`} tone="amber" />
              <Card label="VE VAX-B" value={`${idDecimal.format(summary.vaccineEfficacy[1].ve_percent)}%`} detail={`IK95 ${idDecimal.format(summary.vaccineEfficacy[1].ci95_low_percent)}–${idDecimal.format(summary.vaccineEfficacy[1].ci95_high_percent)}%`} tone="pink" />
              <Card label="Penghematan ruang" value={`${idDecimal.format(volume.storage_saving_percent)}%`} detail="CSV ke Parquet" tone="slate" />
            </div>
            <details className="detail-panel">
              <summary>Lihat detail sumber dan ukuran data</summary>
              <div className="detail-grid">
                <FactList
                  facts={[
                    ['Baris sampel', idNumber.format(summary.contract.sampledRecords)],
                    ['Kolom terpilih', summary.contract.outputFields.length],
                    ['Sumber', summary.athenaRegion ? `Athena ${summary.athenaRegion}` : 'Pipeline lokal'],
                    ['Diperbarui', new Date(updatedAt).toLocaleString('id-ID')],
                  ]}
                />
                <FactList
                  facts={[
                    ['Partisi', volume.partitions],
                    ['Berkas Parquet', volume.parquet_files],
                    ['Ukuran CSV', `${(volume.csv_bytes / 1024 / 1024).toFixed(1)} MB`],
                    ['Ukuran Parquet', `${(volume.parquet_bytes / 1024 / 1024).toFixed(1)} MB`],
                  ]}
                />
              </div>
            </details>
          </div>
        </section>

        <section id="features" className="section section-muted">
          <div className="container">
            <SectionHead
              index="02"
              kicker="Kemampuan"
              title="Satu ruang untuk seluruh hasil analisis"
              description="Tidak perlu berpindah alat. Setiap bagian dirancang untuk menjawab pertanyaan yang paling sering muncul saat meninjau uji klinis."
            />
            <div className="feature-grid">
              <FeatureCard
                icon="shield"
                tag="Kualitas"
                title="Kualitas data terukur"
                description="Lihat skor kualitas, baris lolos pemeriksaan, dan anomali yang ditemukan selama pembersihan."
                href="#reports"
              />
              <FeatureCard
                icon="chart"
                tag="Efektivitas"
                title="Efektivitas vaksin"
                description="Bandingkan estimasi VE tiap cabang uji lengkap dengan interval kepercayaan 95%."
                href="#charts"
              />
              <FeatureCard
                icon="database"
                tag="Auditabilitas"
                title="Jejak kueri Athena"
                description="Telusuri lima kueri utama, jumlah byte yang dipindai, dan waktu eksekusinya."
                href="#reports"
              />
            </div>
            <div className="workflow">
              <StepCard
                number="01"
                icon="database"
                title="Kumpulkan"
                description="Berkas CSV, JSON, dan hasil olahan disatukan di S3 sebelum diproses."
              />
              <span className="workflow-line" aria-hidden="true" />
              <StepCard
                number="02"
                icon="shield"
                title="Bersihkan"
                description="Nilai diseragamkan, identitas pasien dibuang, lalu disimpan sebagai Parquet."
              />
              <span className="workflow-line" aria-hidden="true" />
              <StepCard
                number="03"
                icon="spark"
                title="Tanya Athena"
                description="Kueri dijalankan pada data akhir dan hasilnya langsung tampil di halaman ini."
              />
            </div>
          </div>
        </section>

        <section id="explore" className="section">
          <div className="container">
            <SectionHead
              index="03"
              kicker="Jelajahi data"
              title="Saring sampel sesuai kebutuhan"
              description="Pilih negara, rumah sakit, vaksin, dan kriteria lainnya. Tabel serta grafik di bawah akan mengikuti pilihan Anda."
            />
            <Panel
              title="Filter data"
              subtitle="Sampel hanya memuat kolom yang dibutuhkan, tanpa identitas pasien, dengan nilai yang sudah seragam."
            >
              <div className="filters">
                {facets.map((facet) => (
                  <label key={facet}>
                    <span>{labelFor(facet)}</span>
                    <select
                      value={filters[facet] || 'all'}
                      onChange={(event) => updateFilter(facet, event.target.value)}
                    >
                      <option value="all">Semua</option>
                      {(facetOptions[facet] || []).map((option) => (
                        <option key={option} value={option}>
                          {displayValue(option)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                <label>
                  <span>Cari</span>
                  <div className="search-field">
                    <Icon name="search" />
                    <input
                      type="search"
                      placeholder="Negara, rumah sakit, vaksin, atau gejala"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value)
                        setPage(1)
                      }}
                    />
                  </div>
                </label>
                <button type="button" className="reset" onClick={resetFilters}>
                  Reset
                </button>
              </div>
            </Panel>
            <Panel
              title="Data sampel terfilter"
              subtitle={`${idNumber.format(filteredRows.length)} baris cocok · menampilkan ${idNumber.format(pageRows.length)} baris pada halaman ${currentPage} dari ${pageCount}.`}
            >
              <DataTable rows={pageRows} />
              <div className="pagination">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Sebelumnya
                </button>
                <span>
                  {currentPage} / {pageCount}
                </span>
                <button
                  type="button"
                  disabled={currentPage === pageCount}
                  onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                >
                  Berikutnya
                </button>
              </div>
            </Panel>
          </div>
        </section>

        <section id="charts" className="section section-muted">
          <div className="container">
            <SectionHead
              index="04"
              kicker="Visualisasi"
              title="Empat gambaran utama"
              description="Tiga grafik mengikuti filter; efektivitas vaksin berasal dari hasil Athena."
            />
            <div className="insight-strip">
              <span className="insight-icon">
                <Icon name="spark" />
              </span>
              <p>
                Efektivitas tertinggi saat ini pada <strong>{bestEfficacy.arm}</strong> sebesar{' '}
                <strong>{idDecimal.format(bestEfficacy.ve_percent)}%</strong> dengan IK95{' '}
                {idDecimal.format(bestEfficacy.ci95_low_percent)}–
                {idDecimal.format(bestEfficacy.ci95_high_percent)}%.
              </p>
            </div>
            <Suspense fallback={<div className="notice">Memuat grafik…</div>}>
              <div className="chart-grid">
                <Panel title="Porsi tiap vaksin" subtitle="Pada data yang sedang dipilih.">
                  <ChartBundle name="VaccineDonut" rows={filteredRows} />
                </Panel>
                <Panel title="Kondisi pasien" subtitle="Tingkat gejala pada data yang sedang dipilih.">
                  <ChartBundle name="SeverityDonut" rows={filteredRows} />
                </Panel>
                <Panel title="Infeksi dan gejala berat per negara" subtitle="Perbandingan tiap negara pada data yang sedang dipilih.">
                  <ChartBundle name="CountryBar" rows={filteredRows} />
                </Panel>
                <Panel title="Efektivitas vaksin" subtitle="Estimasi dari hasil kueri Athena.">
                  <ChartBundle name="VeBar" efficacy={summary.vaccineEfficacy} />
                  <div className="ci-row">
                    {summary.vaccineEfficacy.map((entry) => (
                      <span key={entry.arm}>
                        {entry.arm}: IK95 {idDecimal.format(entry.ci95_low_percent)}–
                        {idDecimal.format(entry.ci95_high_percent)}%
                      </span>
                    ))}
                  </div>
                </Panel>
              </div>
            </Suspense>
          </div>
        </section>

        <section id="reports" className="section">
          <div className="container">
            <SectionHead
              index="05"
              kicker="Laporan"
              title="Rincian 5V dan hasil kueri"
              description="Empat metrik pendukung, rumah sakit teratas, dan hasil kueri Athena dalam satu tempat."
            />
            <div className="grid">
              <Panel title="Jumlah data">
                <FactList
                  facts={[
                    ['Baris mentah', idNumber.format(volume.raw_rows)],
                    ['Baris bersih', idNumber.format(volume.clean_rows)],
                    ['Ukuran CSV', `${(volume.csv_bytes / 1024 / 1024).toFixed(1)} MB`],
                    ['Ukuran Parquet', `${(volume.parquet_bytes / 1024 / 1024).toFixed(1)} MB`],
                  ]}
                />
              </Panel>
              <Panel title="Kecepatan proses">
                <FactList
                  facts={[
                    ['Pembacaan data', `${velocity.ingest_seconds} dtk`],
                    ['Pembersihan data', `${velocity.transform_seconds} dtk`],
                    ['Penulisan Parquet', `${velocity.parquet_write_seconds} dtk`],
                    ['Total pipeline', `${velocity.total_pipeline_seconds} dtk`],
                    ['Waktu kueri Athena', `${idNumber.format(athenaMillis)} ms`],
                  ]}
                />
              </Panel>
              <Panel title="Keragaman data">
                <FactList
                  facts={[
                    ['Kolom mentah / bersih', `${variety.schemas.raw_columns} / ${variety.schemas.clean_columns}`],
                    ['Format tanggal didukung', variety.date_formats_supported.length],
                    ['Field dari JSON', variety.json_fields_extracted.join(', ')],
                    ['Field diseragamkan', variety.standardized_fields.join(', ')],
                  ]}
                />
              </Panel>
              <Panel title="Kualitas data">
                <FactList
                  facts={[
                    ['Usia tidak valid', idNumber.format(veracity.anomalies_detected.invalid_age)],
                    ['Tanggal tidak valid', idNumber.format(veracity.anomalies_detected.invalid_date)],
                    ['Kunci ganda', idNumber.format(veracity.anomalies_detected.duplicate_keys)],
                    ['Gejala di luar daftar', idNumber.format(veracity.anomalies_detected.nonstandard_severity)],
                    ['Identitas dibuang', summary.quality.actions.pii_column_removed],
                  ]}
                />
              </Panel>
            </div>
            <Panel title="Rumah sakit dengan gejala berat tertinggi" subtitle="Tiga besar berdasarkan rasio dari Athena.">
              <DataTable rows={summary.hospitals} />
            </Panel>
            <Panel title="Hasil kueri Athena" subtitle="Lima kueri yang dijalankan pada data akhir.">
              <div className="tabs">
                {queryNames.map((query) => (
                  <button
                    className={query === activeQuery ? 'active' : ''}
                    key={query}
                    onClick={() => setActiveQuery(query)}
                    type="button"
                  >
                    {query}
                  </button>
                ))}
              </div>
              <DataTable rows={summary.queries[activeQuery]} />
              <p className="query-note">
                {summary.athenaRegion ? `${summary.athenaRegion} · ` : ''}
                {summary.athenaBucket ? `${summary.athenaBucket} · ` : ''}
                {athenaStats.length} pernyataan · {idNumber.format(athenaScanned)} byte dipindai ·{' '}
                {idNumber.format(athenaMillis)} ms eksekusi
              </p>
            </Panel>
          </div>
        </section>

        <section className="section section-muted">
          <div className="container faq-wrap">
            <div className="faq-intro">
              <span className="section-kicker">
                <span>06</span>
                Pertanyaan umum
              </span>
              <h2>Hal yang sering ditanyakan</h2>
              <p>Jawaban singkat agar data bisa dibaca dengan aman dan konsisten.</p>
            </div>
            <div className="faq-list">
              <details>
                <summary>
                  Apakah data ini memuat identitas pasien? <Icon name="shield" />
                </summary>
                <p>
                  Tidak. Kolom identitas dibuang melalui{' '}
                  <strong>{summary.quality.actions.pii_column_removed}</strong>. Sampel hanya
                  berisi kolom yang dibutuhkan untuk analisis.
                </p>
              </details>
              <details>
                <summary>
                  Dari mana angka efektivitas vaksin dihitung? <Icon name="chart" />
                </summary>
                <p>
                  Angka VE berasal dari kueri Athena pada data akhir. Interval kepercayaan 95%
                  ditampilkan berdampingan pada bagian Visualisasi dan Ringkasan.
                </p>
              </details>
              <details>
                <summary>
                  Mengapa angka ringkasan tidak berubah saat filter dipakai? <Icon name="database" />
                </summary>
                <p>
                  Ringkasan memakai hasil Athena penuh. Filter hanya memengaruhi tabel sampel dan
                  grafik yang berbasis sampel, sehingga angka resmi tetap stabil.
                </p>
              </details>
            </div>
          </div>
        </section>

        <section className="cta-band">
          <div className="container cta-inner">
            <div>
              <span className="cta-kicker">Siap meninjau data?</span>
              <h2>Mulai dari sampel, lanjut ke laporan lengkap.</h2>
              <p>
                Semua angka di halaman ini dapat ditelusuri kembali ke kueri Athena dan sumber
                datanya.
              </p>
            </div>
            <a className="button light" href="#explore">
              Buka penjelajah data <Icon name="arrow" />
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <span className="brand-mark">VA</span>
            <div>
              <strong>Analitik Vaksin</strong>
              <p>{summary.disclaimer}</p>
            </div>
          </div>
          <div className="footer-col">
            <h3>Halaman</h3>
            {navItems.map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </div>
          <div className="footer-col">
            <h3>Sumber data</h3>
            <span>Athena {summary.athenaRegion || '—'}</span>
            <span>{summary.athenaBucket || '—'}</span>
            <span>Diperbarui {new Date(updatedAt).toLocaleDateString('id-ID')}</span>
          </div>
          <div className="footer-col">
            <h3>Catatan</h3>
            <span>Data sintetis untuk demonstrasi.</span>
            <span>Tanpa identitas pasien.</span>
            <span>Modul 10 · Kelompok 10</span>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© 2026 Kelompok 10 · Big Data</span>
          <span>{summary.disclaimer}</span>
        </div>
      </footer>
    </div>
  )
}
