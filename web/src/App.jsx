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

function Card({ label, value, detail, tone = 'teal', trend = '' }) {
  return (
    <div className={`card tone-${tone}`}>
      <div className="card-top">
        <span className="card-label">{label}</span>
        {trend && <span className="card-trend">{trend}</span>}
      </div>
      <strong className="card-value">{value}</strong>
      <span className="card-detail">{detail}</span>
    </div>
  )
}

function Panel({ title, children, subtitle, className = '' }) {
  return (
    <section className={`panel ${className}`.trim()}>
      <h2>{title}</h2>
      {subtitle && <p className="panel-subtitle">{subtitle}</p>}
      {children}
    </section>
  )
}

function SectionHead({ kicker, title, description }) {
  return (
    <div className="section-head">
      <span className="section-kicker">{kicker}</span>
      <h2>{title}</h2>
      <p>{description}</p>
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
    const ids = ['overview', 'explore', 'charts', 'reports']
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActiveSection(visible.target.id)
      },
      { rootMargin: '-80px 0px -55% 0px', threshold: [0, 0.1, 0.25, 0.5] },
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

  const infected = filteredRows.filter((row) => row.infected === 1).length
  const severe = filteredRows.filter((row) => row.severity === 'severe').length
  const infectedPercent = filteredRows.length ? (infected / filteredRows.length) * 100 : 0
  const severePercent = filteredRows.length ? (severe / filteredRows.length) * 100 : 0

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
      <main className="shell">
        <div className="notice error">Gagal memuat data web: {error}</div>
      </main>
    )
  }

  if (!summary) {
    return (
      <main className="shell">
        <div className="notice">Memuat dashboard…</div>
      </main>
    )
  }

  const volume = summary.volume
  const velocity = summary.velocity
  const veracity = summary.veracity
  const variety = summary.variety
  const queryNames = Object.keys(summary.queries)

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navigasi utama">
        <div className="brand">
          <span className="brand-mark">BD</span>
          <span className="brand-text">
            <strong>Big Data</strong>
            <small>Kelompok 10</small>
          </span>
        </div>
        <nav className="side-nav">
          <a className={activeSection === 'overview' ? 'active' : ''} href="#overview">
            Ikhtisar
          </a>
          <a className={activeSection === 'explore' ? 'active' : ''} href="#explore">
            Jelajahi data
          </a>
          <a className={activeSection === 'charts' ? 'active' : ''} href="#charts">
            Bacaan visual
          </a>
          <a className={activeSection === 'reports' ? 'active' : ''} href="#reports">
            Rincian
          </a>
        </nav>
        <div className="side-foot">Modul 10 · 2026</div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-title">Analitik Vaksin</div>
          <label className="topbar-search">
            <span className="sr-only">Cari data</span>
            <input
              type="search"
              placeholder="Cari negara, rumah sakit, vaksin, atau gejala"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </label>
          <div className="topbar-actions">
            <span className="chip chip-info">Data sintetis</span>
            <span className="avatar" aria-label="Profil Kelompok 10">K10</span>
          </div>
        </header>

        <main className="shell">
          <header className="hero">
            <div>
              <p className="eyebrow">Big Data · Modul 10 · Kelompok 10</p>
              <h1>Uji Klinis Vaksin</h1>
              <p className="subtitle">
                Kualitas data, efektivitas vaksin, dan hasil kueri dalam satu tampilan. Diperbarui{' '}
                {new Date(summary.generatedAtUtc).toLocaleString('id-ID')}.
              </p>
            </div>
            <div className="hero-badges">
              <span className="badge">Data sintetis</span>
              <span className="badge muted">
                {idNumber.format(summary.contract.sampledRecords)} sampel · tanpa identitas pasien
              </span>
            </div>
          </header>

          <section id="overview" className="dashboard-section">
        <SectionHead
          kicker="Ikhtisar"
          title="Angka utama"
          description="Gambaran dari pipeline lengkap. Angka di sini tidak berubah saat sampel di bawah disaring."
        />
        <div className="status-strip">
          <span>
            <strong>{idNumber.format(summary.contract.sampledRecords)}</strong> baris sampel siap dijelajahi
          </span>
          <span>
            <strong>{summary.contract.outputFields.length}</strong> kolom terpilih
          </span>
          <span>
            <strong>{summary.contract.excludedColumns.length}</strong> kolom identitas dibuang
          </span>
        </div>
        <div className="kpis">
          <Card tone="teal" label="Baris mentah" value={idNumber.format(volume.raw_rows)} detail="dari CSV sumber" trend="data penuh" />
          <Card tone="blue" label="Baris bersih" value={idNumber.format(volume.clean_rows)} detail={`${idDecimal.format(veracity.rows_passed_percent)}% lolos pemeriksaan`} trend="layak olah" />
          <Card tone="violet" label="Skor kualitas" value={`${idDecimal.format(veracity.quality_score_percent)}%`} detail="setelah pembersihan" trend="stabil" />
          <Card tone="amber" label="VE VAX-A" value={`${idDecimal.format(summary.vaccineEfficacy[0].ve_percent)}%`} detail={`IK95 ${idDecimal.format(summary.vaccineEfficacy[0].ci95_low_percent)}–${idDecimal.format(summary.vaccineEfficacy[0].ci95_high_percent)}%`} trend="estimasi" />
          <Card tone="pink" label="VE VAX-B" value={`${idDecimal.format(summary.vaccineEfficacy[1].ve_percent)}%`} detail={`IK95 ${idDecimal.format(summary.vaccineEfficacy[1].ci95_low_percent)}–${idDecimal.format(summary.vaccineEfficacy[1].ci95_high_percent)}%`} trend="estimasi" />
          <Card tone="slate" label="Penghematan ruang" value={`${idDecimal.format(volume.storage_saving_percent)}%`} detail="CSV ke Parquet" trend="lebih ringan" />
        </div>
      </section>

      <section id="explore" className="dashboard-section">
        <SectionHead
          kicker="Jelajahi data"
          title="Saring data sampel"
          description="Pilih bagian yang ingin dibaca. KPI, grafik, dan tabel di bawah mengikuti pilihan Anda."
        />

        <Panel
        title="Saring data"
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
            <input
              type="search"
              placeholder="Negara, rumah sakit, vaksin, atau gejala"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </label>
          <button type="button" className="reset" onClick={resetFilters}>
            Reset
          </button>
        </div>

        <div className="kpis filtered">
          <Card
            tone="blue"
            label="Baris terpilih"
            value={idNumber.format(filteredRows.length)}
            detail={`dari ${idNumber.format(records.length)} sampel`}
            trend="sesuai filter"
          />
          <Card
            tone="amber"
            label="Tingkat infeksi"
            value={`${idDecimal.format(infectedPercent)}%`}
            detail={`${idNumber.format(infected)} kasus`}
            trend="dari sampel"
          />
          <Card
            tone="pink"
            label="Severity berat"
            value={idDecimal.format(severePercent)}
            detail={`${idNumber.format(severe)} kejadian`}
            trend="perlu perhatian"
          />
        </div>
      </Panel>

      <Panel
        title="Data sampel terfilter"
        subtitle={`Menampilkan ${idNumber.format(pageRows.length)} baris dari halaman ${currentPage} / ${pageCount}.`}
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
      </section>

      <section id="charts" className="dashboard-section">
        <SectionHead
          kicker="Bacaan visual"
          title="Gambaran yang lebih mudah dibaca"
          description="Tiga grafik pertama mengikuti filter; sisanya ringkasan dari pipeline lengkap."
        />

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
          <Panel title="Gejala berat tertinggi" subtitle="Tiga rumah sakit dengan rasio terbesar.">
            <ChartBundle name="HospitalBar" hospitals={summary.hospitals} />
          </Panel>
          <Panel title="Efektivitas vaksin" subtitle="Perkiraan dari pipeline lengkap.">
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
          <Panel title="Waktu tiap kueri" subtitle="Lima kueri yang dijalankan pipeline.">
            <ChartBundle name="QueryTimeLine" querySeconds={summary.velocity.query_seconds} />
          </Panel>
          <Panel title="Temuan anomali" subtitle="Data bermasalah yang berhasil ditandai.">
            <ChartBundle name="AnomalyBar" anomalies={summary.veracity.anomalies_detected} />
          </Panel>
        </div>
        </Suspense>
      </section>

      <section id="reports" className="dashboard-section">
        <SectionHead
          kicker="Rincian"
          title="Laporan 5V"
          description="Jumlah, kecepatan, keragaman, kualitas, dan nilai dari pipeline lengkap."
        />

        <div className="grid">
        <Panel title="Jumlah data">
          <FactList
            facts={[
              ['Baris mentah', idNumber.format(volume.raw_rows)],
              ['Baris bersih', idNumber.format(volume.clean_rows)],
              ['Ukuran CSV', `${(volume.csv_bytes / 1024 / 1024).toFixed(1)} MB`],
              ['Ukuran Parquet', `${(volume.parquet_bytes / 1024 / 1024).toFixed(1)} MB`],
              ['Partisi / berkas', `${volume.partitions} / ${volume.parquet_files}`],
            ]}
          />
        </Panel>

        <Panel title="Kecepatan proses">
          <FactList
            facts={[
              ['Pembacaan data', `${velocity.ingest_seconds} dtk`],
              ['Pembersihan data', `${velocity.transform_seconds} dtk`],
              ['Penulisan Parquet', `${velocity.parquet_write_seconds} dtk`],
              ['Total waktu', `${velocity.total_pipeline_seconds} dtk`],
              ['Laju pemrosesan', `${idNumber.format(velocity.throughput_rows_per_second)} baris/dtk`],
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
              ['Tingkat gejala di luar daftar', idNumber.format(veracity.anomalies_detected.nonstandard_severity)],
              ['Kolom identitas dihapus', summary.quality.actions.pii_column_removed],
            ]}
          />
        </Panel>
      </div>

      <Panel title="Rumah sakit dengan gejala berat tertinggi" subtitle="Tiga besar berdasarkan rasio dari pipeline lengkap.">
        <DataTable rows={summary.hospitals} />
      </Panel>

      <Panel title="Hasil kueri" subtitle="Lima kueri yang dijalankan pada data akhir.">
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
      </Panel>
          </section>

          <footer className="footer">{summary.disclaimer}</footer>
        </main>
      </div>
    </div>
  )
}
