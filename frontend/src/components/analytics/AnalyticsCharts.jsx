import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

import {
  ChartNoAxesCombined,
  Inbox,
} from "lucide-react";

const PRIMARY = "#C27043";
const MUTED = "#78716C";
const BORDER = "#E7E5E4";
const SUCCESS = "#16A34A";
const DANGER = "#DC2626";

const tooltipStyle = {
  borderRadius: "12px",
  border: `1px solid ${BORDER}`,
  fontSize: "12px",
  boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
};

function ChartCard({ title, description, children }) {
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-white p-5">

      <h2 className="font-semibold">{title}</h2>

      {description && (
        <p className="mt-1 text-xs text-muted">
          {description}
        </p>
      )}

      <div className="mt-5">
        {children}
      </div>

    </section>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-64 flex-col items-center justify-center text-center">

      <Inbox size={35} className="text-muted" />

      <p className="mt-3 text-sm font-medium">
        No Data Available
      </p>

      <p className="mt-1 text-xs text-muted">
        No records found for this period.
      </p>

    </div>
  );
}

// ==========================================
// PERFORMANCE TREND
// ==========================================

export function PerformanceTrend({ data = [] }) {
  const hasData = data.some(
    (item) => item.averageScore != null
  );

  return (
    <ChartCard
      title="Performance Trend"
      description="Monthly average evaluation score"
    >

      {!hasData ? (
        <EmptyChart />
      ) : (

        <div className="h-[300px] w-full">

          <ResponsiveContainer width="100%" height="100%">

            <AreaChart data={data}>

              <defs>
                <linearGradient
                  id="performanceGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={PRIMARY}
                    stopOpacity={0.25}
                  />

                  <stop
                    offset="100%"
                    stopColor={PRIMARY}
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke={BORDER}
                strokeDasharray="4 4"
                vertical={false}
              />

              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: MUTED }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: MUTED }}
                axisLine={false}
                tickLine={false}
                width={35}
              />

              <Tooltip contentStyle={tooltipStyle} />

              <Area
                type="monotone"
                dataKey="averageScore"
                name="Average Score"
                stroke={PRIMARY}
                strokeWidth={3}
                fill="url(#performanceGradient)"
                connectNulls={false}
                dot={{ r: 4, fill: PRIMARY }}
                activeDot={{ r: 6 }}
              />

            </AreaChart>

          </ResponsiveContainer>

        </div>

      )}

    </ChartCard>
  );
}

// ==========================================
// SKILL RADAR CHART
// ==========================================

export function SkillAnalysis({ data = [] }) {
  const hasData = data.some(
    (skill) => skill.percentage != null
  );

  const completeData = data.every(
    (skill) => skill.percentage != null
  );

  const chartData = data.map((skill) => ({
    ...skill,

    shortName: {
      communication: "Communication",
      confidence: "Confidence",
      topicKnowledge: "Knowledge",
      logicalReasoning: "Reasoning",
      listeningRebuttal: "Listening",
    }[skill.key] || skill.name,
  }));

  return (
    <ChartCard
      title="Skill Analysis"
      description="Performance across five evaluation skills"
    >

      {!hasData ? (
        <EmptyChart />
      ) : (

        <>

          {completeData && (

            <div className="h-[280px] w-full">

              <ResponsiveContainer width="100%" height="100%">

                <RadarChart
                  data={chartData}
                  outerRadius="65%"
                >

                  <PolarGrid stroke={BORDER} />

                  <PolarAngleAxis
                    dataKey="shortName"
                    tick={{ fontSize: 10, fill: MUTED }}
                  />

                  <PolarRadiusAxis
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />

                  <Radar
                    name="Skill Performance"
                    dataKey="percentage"
                    stroke={PRIMARY}
                    strokeWidth={2}
                    fill={PRIMARY}
                    fillOpacity={0.2}
                  />

                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => `${value}%`}
                  />

                </RadarChart>

              </ResponsiveContainer>

            </div>

          )}

          <div className="space-y-4">

            {data.map((skill) => (

              <div key={skill.key}>

                <div className="mb-2 flex justify-between gap-3 text-sm">

                  <span className="text-muted">
                    {skill.name}
                  </span>

                  <span className="font-semibold text-primary">

                    {skill.percentage == null
                      ? "—"
                      : `${skill.percentage}%`}

                  </span>

                </div>

                <div className="h-2 overflow-hidden rounded-full bg-background">

                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{
                      width: `${skill.percentage ?? 0}%`,
                    }}
                  />

                </div>

              </div>

            ))}

          </div>

        </>

      )}

    </ChartCard>
  );
}

// ==========================================
// ATTENDANCE DONUT CHART
// ==========================================

export function AttendanceChart({ data }) {
  const total = data?.total || 0;

  const chartData = [
    {
      name: "Present",
      value: data?.present || 0,
      color: SUCCESS,
    },
    {
      name: "Absent",
      value: data?.absent || 0,
      color: DANGER,
    },
  ];

  return (
    <ChartCard
      title="Attendance Overview"
      description="Present and absent attendance records"
    >

      {!total ? (
        <EmptyChart />
      ) : (

        <>

          <div className="relative h-[260px]">

            <ResponsiveContainer width="100%" height="100%">

              <PieChart>

                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={75}
                  outerRadius={100}
                  paddingAngle={2}
                  stroke="none"
                >

                  {chartData.map((item) => (

                    <Cell
                      key={item.name}
                      fill={item.color}
                    />

                  ))}

                </Pie>

                <Tooltip contentStyle={tooltipStyle} />

              </PieChart>

            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

              <p className="text-3xl font-bold">
                {data.attendanceRate}%
              </p>

              <p className="mt-1 text-xs text-muted">
                Attendance Rate
              </p>

            </div>

          </div>

          <div className="space-y-3">

            {chartData.map((item) => (

              <div
                key={item.name}
                className="flex items-center gap-3 rounded-xl bg-background p-3"
              >

                <span
                  className="h-3 w-3 rounded-full"
                  style={{ background: item.color }}
                />

                <span className="flex-1 text-sm">
                  {item.name}
                </span>

                <span className="font-semibold">
                  {item.value}
                </span>

              </div>

            ))}

          </div>

        </>

      )}

    </ChartCard>
  );
}

// ==========================================
// STUDENT COMPARISON CHART
// ==========================================

export function StudentComparison({ data = [] }) {
  return (
    <ChartCard
      title="Top Student Performance"
      description="Highest average evaluation scores"
    >

      {data.length === 0 ? (
        <EmptyChart />
      ) : (

        <div
          style={{
            height: Math.max(250, data.length * 55),
          }}
        >

          <ResponsiveContainer width="100%" height="100%">

            <BarChart
              data={data}
              layout="vertical"
              margin={{ right: 15 }}
            >

              <CartesianGrid
                stroke={BORDER}
                strokeDasharray="4 4"
                horizontal={false}
              />

              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: MUTED }}
              />

              <YAxis
                type="category"
                dataKey="name"
                width={100}
                tick={{ fontSize: 11, fill: MUTED }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip contentStyle={tooltipStyle} />

              <Bar
                dataKey="averageScore"
                name="Average Score"
                fill={PRIMARY}
                radius={[0, 6, 6, 0]}
                barSize={24}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      )}

    </ChartCard>
  );
}

// ==========================================
// INDIVIDUAL DEBATE SCORE CHART
// ==========================================

export function DebateScoreTrend({ data = [] }) {
  const chartData = data.map((item, index) => ({
    ...item,
    label: `Debate ${index + 1}`,
  }));

  return (
    <ChartCard
      title="Individual Score Progress"
      description="Score achieved in each evaluated debate"
    >

      {chartData.length === 0 ? (
        <EmptyChart />
      ) : (

        <div className="h-[300px]">

          <ResponsiveContainer width="100%" height="100%">

            <AreaChart data={chartData}>

              <CartesianGrid
                stroke={BORDER}
                strokeDasharray="4 4"
                vertical={false}
              />

              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: MUTED }}
              />

              <YAxis
                domain={[0, 100]}
                width={35}
                tick={{ fontSize: 11, fill: MUTED }}
              />

              <Tooltip
                contentStyle={tooltipStyle}
                labelFormatter={(label, payload) =>
                  payload?.[0]?.payload?.topic || label
                }
              />

              <Area
                type="linear"
                dataKey="totalScore"
                name="Score"
                stroke={PRIMARY}
                fill="#F8EEE7"
                strokeWidth={3}
                dot={{ r: 4, fill: PRIMARY }}
              />

            </AreaChart>

          </ResponsiveContainer>

        </div>

      )}

    </ChartCard>
  );
}