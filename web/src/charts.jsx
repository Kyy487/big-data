import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const COLORS = ['#0ea5e9', '#075985', '#16A34A', '#D97706', '#DC2626', '#bae6fd']
const SEVERITY_ORDER = ['none', 'mild', 'moderate', 'severe', 'other']

const tooltipStyle = {
  background: '#ffffff',
  border: '1px solid #bae6fd',
  borderRadius: 8,
  color: '#082f49',
  boxShadow: '0 8px 24px #0759851a',
}

function countBy(rows, key, order) {
  const counts = new Map()
  rows.forEach((row) => {
    const name = row[key] || 'unknown'
    counts.set(name, (counts.get(name) || 0) + 1)
  })
  const data = [...counts].map(([name, value]) => ({ name, value }))
  if (order) data.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))
  else data.sort((a, b) => b.value - a.value)
  return data
}

function EmptyChart() {
  return <div className="chart-empty">Tidak ada data untuk filter ini.</div>
}

function Donut({ data, total, label }) {
  if (!data.length) return <EmptyChart />
  return (
    <div className="donut-wrap">
      <ResponsiveContainer width="100%" height={230}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: '#082f49' }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-center">
        <strong>{total.toLocaleString('id-ID')}</strong>
        <span>{label}</span>
      </div>
    </div>
  )
}

export function VaccineDonut({ rows }) {
  return <Donut data={countBy(rows, 'vaccineType')} total={rows.length} label="sampel" />
}

export function SeverityDonut({ rows }) {
  return (
    <Donut
      data={countBy(rows, 'severity', SEVERITY_ORDER)}
      total={rows.length}
      label="kejadian"
    />
  )
}

export function CountryBar({ rows }) {
  if (!rows.length) return <EmptyChart />
  const grouped = new Map()
  rows.forEach((row) => {
    const name = row.country || 'Unknown'
    if (!grouped.has(name)) grouped.set(name, { name, infected: 0, severe: 0 })
    const entry = grouped.get(name)
    entry.infected += row.infected === 1 ? 1 : 0
    entry.severe += row.severity === 'severe' ? 1 : 0
  })
  const data = [...grouped.values()].sort((a, b) => b.infected - a.infected)

  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#bae6fd" vertical={false} />
        <XAxis dataKey="name" tick={{ fill: '#075985', fontSize: 11 }} />
        <YAxis tick={{ fill: '#075985', fontSize: 11 }} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#e0f2fe' }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: '#082f49' }} />
        <Bar dataKey="infected" name="Infeksi" fill="#DC2626" radius={[4, 4, 0, 0]} />
        <Bar dataKey="severe" name="Severe" fill="#D97706" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function HospitalBar({ hospitals }) {
  const data = hospitals.map((item) => ({
    name: item.hospital_id,
    value: Number((item.severe_ratio * 100).toFixed(2)),
  }))

  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 28, left: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#bae6fd" horizontal={false} />
        <XAxis type="number" tick={{ fill: '#075985', fontSize: 11 }} unit="%" />
        <YAxis type="category" dataKey="name" tick={{ fill: '#075985', fontSize: 11 }} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#e0f2fe' }} />
        <Bar dataKey="value" name="Rasio severe" fill="#0ea5e9" radius={[0, 4, 4, 0]}>
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={COLORS[(index + 1) % COLORS.length]} />
          ))}
          <LabelList dataKey="value" position="right" formatter={(value) => `${value}%`} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function VeBar({ efficacy }) {
  const data = efficacy.map((item) => ({ name: item.arm, value: item.ve_percent }))

  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={data} margin={{ top: 24, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#bae6fd" vertical={false} />
        <XAxis dataKey="name" tick={{ fill: '#075985', fontSize: 11 }} />
        <YAxis domain={[0, 100]} tick={{ fill: '#075985', fontSize: 11 }} unit="%" />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#e0f2fe' }} />
        <Bar dataKey="value" name="VE" radius={[6, 6, 0, 0]}>
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
          ))}
          <LabelList dataKey="value" position="top" formatter={(value) => `${value}%`} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function QueryTimeLine({ querySeconds }) {
  const data = Object.entries(querySeconds).map(([name, seconds]) => ({ name, seconds }))

  return (
    <ResponsiveContainer width="100%" height={230}>
      <LineChart data={data} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#bae6fd" vertical={false} />
        <XAxis dataKey="name" tick={{ fill: '#075985', fontSize: 11 }} />
        <YAxis tick={{ fill: '#075985', fontSize: 11 }} unit=" dtk" />
        <Tooltip contentStyle={tooltipStyle} />
        <Line
          type="monotone"
          dataKey="seconds"
          name="Waktu"
          stroke="#0ea5e9"
          strokeWidth={3}
          dot={{ r: 4, fill: '#0ea5e9' }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function AnomalyBar({ anomalies }) {
  const data = Object.entries(anomalies)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({ name: name.replaceAll('_', ' '), value }))
    .sort((a, b) => b.value - a.value)

  if (!data.length) return <EmptyChart />

  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, left: 12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#bae6fd" horizontal={false} />
        <XAxis type="number" tick={{ fill: '#075985', fontSize: 11 }} />
        <YAxis type="category" dataKey="name" width={120} tick={{ fill: '#075985', fontSize: 11 }} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#e0f2fe' }} />
        <Bar dataKey="value" name="Jumlah" fill="#075985" radius={[0, 4, 4, 0]}>
          <LabelList dataKey="value" position="right" />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

const CHARTS = {
  VaccineDonut,
  SeverityDonut,
  CountryBar,
  HospitalBar,
  VeBar,
  QueryTimeLine,
  AnomalyBar,
}

export default function ChartBundle({ name, ...props }) {
  const Component = CHARTS[name]
  return Component ? <Component {...props} /> : null
}
