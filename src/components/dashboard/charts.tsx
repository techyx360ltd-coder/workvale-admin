"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { inviteFunnel, orgStatusMix } from "@/lib/demo-dashboard";
import type { OrgGrowthPoint } from "@/lib/org-growth-series";

function GrowthTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number | null }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const value = payload[0]?.value;
  const isFuture = value == null;

  return (
    <div className="rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-[0_8px_24px_rgba(5,28,61,0.08)]">
      <p className="font-semibold text-navy">{label}</p>
      <p className={isFuture ? "text-muted" : "text-primary"}>
        {isFuture ? "No data yet" : `Organisations : ${value}`}
      </p>
    </div>
  );
}

function EdgeDot(props: {
  cx?: number;
  cy?: number;
  payload?: OrgGrowthPoint;
}) {
  const { cx, cy, payload } = props;
  if (
    cx == null ||
    cy == null ||
    !payload?.isEdge ||
    payload.orgs == null
  ) {
    return null;
  }

  return (
    <circle
      cx={cx}
      cy={cy}
      r={5}
      fill="#08BB1E"
      stroke="#ffffff"
      strokeWidth={2}
    />
  );
}

export function OrgsGrowthChart({
  data,
}: {
  data: OrgGrowthPoint[];
}) {
  const chartData =
    data.length > 0 ? data : [{ label: "—", orgs: 0 as number | null }];

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
        >
          <defs>
            <linearGradient id="orgsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08BB1E" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#08BB1E" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#E6E7EE"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={18}
            tick={{ fill: "#8C8EA4", fontSize: 12 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#8C8EA4", fontSize: 12 }}
          />
          <Tooltip content={<GrowthTooltip />} />
          <Area
            type="monotone"
            dataKey="orgs"
            stroke="#08BB1E"
            strokeWidth={2.5}
            fill="url(#orgsFill)"
            name="Organisations"
            connectNulls={false}
            dot={<EdgeDot />}
            activeDot={(props: {
              cx?: number;
              cy?: number;
              payload?: OrgGrowthPoint;
            }) => {
              const { cx, cy, payload } = props;
              if (cx == null || cy == null || payload?.orgs == null) {
                return null;
              }
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={5}
                  fill="#08BB1E"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              );
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonut({
  data = orgStatusMix,
}: {
  data?: { name: string; value: number; color: string }[];
}) {
  const chartData = data.some((item) => item.value > 0)
    ? data
    : [{ name: "None", value: 1, color: "#E6E7EE" }];
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="relative mx-auto h-[180px] w-[180px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            innerRadius={58}
            outerRadius={78}
            startAngle={90}
            endAngle={-270}
            paddingAngle={2}
            stroke="none"
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-xs text-muted">Total</p>
        <p className="text-2xl font-bold text-navy">{total}</p>
      </div>
    </div>
  );
}

export function InviteFunnelBars({
  data = inviteFunnel,
}: {
  data?: { name: string; value: number; color: string }[];
}) {
  const max = Math.max(1, ...data.map((item) => item.value));

  return (
    <div className="space-y-4">
      {data.map((item) => (
        <div key={item.name}>
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-medium text-navy">{item.name}</span>
            <span className="text-muted">{item.value}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${(item.value / max) * 100}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
