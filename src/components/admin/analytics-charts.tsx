'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMoney } from '@/lib/format';
import type { CurrencyConfig } from '@/lib/format';

const GOLD = '#d9a441';
const FIRE = '#c1392b';
const PALETTE = ['#d9a441', '#c1392b', '#8b6b2f', '#6c7a89', '#a8742f', '#4d5b63'];

export function SalesTrendChart({
  data,
  currency,
}: {
  data: { day: string; orders: number; revenue: number }[];
  currency?: CurrencyConfig;
}) {
  return (
    <div className="h-64 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={GOLD} stopOpacity={0.35} />
              <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#ffffff14" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: '#8d8d8d', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: string) => value.slice(5)}
            minTickGap={18}
          />
          <YAxis tick={{ fill: '#8d8d8d', fontSize: 10 }} tickLine={false} axisLine={false} width={44} />
          <Tooltip
            contentStyle={{ background: '#161616', border: '1px solid #ffffff1a', borderRadius: 6, fontSize: 12 }}
            labelStyle={{ color: '#e8e2d6' }}
            formatter={(value: number, name: string) =>
              name === 'revenue' ? [formatMoney(value, 'ar', currency), 'الإيرادات'] : [value, 'الطلبات']
            }
          />
          <Area type="monotone" dataKey="revenue" stroke={GOLD} strokeWidth={2} fill="url(#revenueFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function OrdersTrendChart({ data }: { data: { day: string; orders: number }[] }) {
  return (
    <div className="h-48 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="#ffffff14" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: '#8d8d8d', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: string) => value.slice(5)}
            minTickGap={18}
          />
          <YAxis tick={{ fill: '#8d8d8d', fontSize: 10 }} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
          <Tooltip
            contentStyle={{ background: '#161616', border: '1px solid #ffffff1a', borderRadius: 6, fontSize: 12 }}
            formatter={(value: number) => [value, 'الطلبات']}
          />
          <Bar dataKey="orders" fill={FIRE} radius={[3, 3, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributionChart({ data }: { data: { name: string; units: number }[] }) {
  return (
    <div className="h-52 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="units" nameKey="name" innerRadius={44} outerRadius={74} paddingAngle={2}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} stroke="#0d0d0d" />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ background: '#161616', border: '1px solid #ffffff1a', borderRadius: 6, fontSize: 12 }}
            formatter={(value: number, name: string) => [value, name]}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
