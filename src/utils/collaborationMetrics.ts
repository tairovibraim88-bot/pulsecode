export type TimeframeKey = '7d' | '30d' | '90d';
export type SquadKey = 'all' | 'platform' | 'core-api' | 'web-app';

export interface ProductivityMetric {
  id: string;
  label: string;
  value: string;
  delta: string;
  previousValue: string;
}

export interface DailyVelocityPoint {
  day: string;
  deploys: number;
  medianReviewMins: number;
}

export interface SquadCollaborationSummary {
  squad: string;
  prThroughput: number;
  medianReviewTime: string;
  deployFrequency: string;
  ciPassRate: string;
}

export interface CollaborationSnapshot {
  metrics: ProductivityMetric[];
  velocitySeries: DailyVelocityPoint[];
  squadRows: SquadCollaborationSummary[];
}

export type SquadSortKey =
  | 'squad'
  | 'prThroughput'
  | 'medianReviewTime'
  | 'deployFrequency'
  | 'ciPassRate';

export type SortDirection = 'asc' | 'desc';

export function parseSquadMetricValue(value: string): number {
  const match = value.match(/[\d.]+/);
  return match ? Number(match[0]) : 0;
}

export function sortSquadRows(
  rows: SquadCollaborationSummary[],
  sortKey: SquadSortKey,
  direction: SortDirection
): SquadCollaborationSummary[] {
  const multiplier = direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (sortKey === 'squad') {
      return a.squad.localeCompare(b.squad) * multiplier;
    }
    if (sortKey === 'prThroughput') {
      return (a.prThroughput - b.prThroughput) * multiplier;
    }
    const aNum = parseSquadMetricValue(a[sortKey]);
    const bNum = parseSquadMetricValue(b[sortKey]);
    return (aNum - bNum) * multiplier;
  });
}

const DATA_BY_TIMEFRAME: Record<TimeframeKey, Record<SquadKey, CollaborationSnapshot>> = {
  '7d': {
    all: {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '18m', delta: '-64%', previousValue: '50m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '14.2 / day', delta: '+3.4x', previousValue: '4.1 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '26m', delta: '-58%', previousValue: '62m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '0.8%', delta: '-71%', previousValue: '2.8% baseline' },
      ],
      velocitySeries: [
        { day: 'Mon', deploys: 12, medianReviewMins: 21 },
        { day: 'Tue', deploys: 16, medianReviewMins: 18 },
        { day: 'Wed', deploys: 15, medianReviewMins: 17 },
        { day: 'Thu', deploys: 19, medianReviewMins: 15 },
        { day: 'Fri', deploys: 14, medianReviewMins: 19 },
        { day: 'Sat', deploys: 6, medianReviewMins: 14 },
        { day: 'Sun', deploys: 8, medianReviewMins: 16 },
      ],
      squadRows: [
        { squad: 'Platform Infra', prThroughput: 64, medianReviewTime: '14m', deployFrequency: '5.4 / day', ciPassRate: '99.4%' },
        { squad: 'Core API', prThroughput: 82, medianReviewTime: '19m', deployFrequency: '4.8 / day', ciPassRate: '98.9%' },
        { squad: 'Web Application', prThroughput: 97, medianReviewTime: '21m', deployFrequency: '4.0 / day', ciPassRate: '99.1%' },
      ],
    },
    platform: {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '14m', delta: '-68%', previousValue: '44m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '5.4 / day', delta: '+3.1x', previousValue: '1.7 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '22m', delta: '-61%', previousValue: '56m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '0.5%', delta: '-76%', previousValue: '2.1% baseline' },
      ],
      velocitySeries: [
        { day: 'Mon', deploys: 5, medianReviewMins: 16 },
        { day: 'Tue', deploys: 6, medianReviewMins: 14 },
        { day: 'Wed', deploys: 5, medianReviewMins: 13 },
        { day: 'Thu', deploys: 7, medianReviewMins: 12 },
        { day: 'Fri', deploys: 6, medianReviewMins: 15 },
        { day: 'Sat', deploys: 3, medianReviewMins: 11 },
        { day: 'Sun', deploys: 4, medianReviewMins: 13 },
      ],
      squadRows: [
        { squad: 'Platform Infra', prThroughput: 64, medianReviewTime: '14m', deployFrequency: '5.4 / day', ciPassRate: '99.4%' },
      ],
    },
    'core-api': {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '19m', delta: '-62%', previousValue: '50m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '4.8 / day', delta: '+3.6x', previousValue: '1.3 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '27m', delta: '-55%', previousValue: '60m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '0.9%', delta: '-69%', previousValue: '2.9% baseline' },
      ],
      velocitySeries: [
        { day: 'Mon', deploys: 4, medianReviewMins: 22 },
        { day: 'Tue', deploys: 5, medianReviewMins: 19 },
        { day: 'Wed', deploys: 6, medianReviewMins: 18 },
        { day: 'Thu', deploys: 6, medianReviewMins: 16 },
        { day: 'Fri', deploys: 4, medianReviewMins: 20 },
        { day: 'Sat', deploys: 2, medianReviewMins: 15 },
        { day: 'Sun', deploys: 2, medianReviewMins: 17 },
      ],
      squadRows: [
        { squad: 'Core API', prThroughput: 82, medianReviewTime: '19m', deployFrequency: '4.8 / day', ciPassRate: '98.9%' },
      ],
    },
    'web-app': {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '21m', delta: '-60%', previousValue: '53m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '4.0 / day', delta: '+3.2x', previousValue: '1.2 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '29m', delta: '-57%', previousValue: '67m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '1.0%', delta: '-67%', previousValue: '3.0% baseline' },
      ],
      velocitySeries: [
        { day: 'Mon', deploys: 3, medianReviewMins: 24 },
        { day: 'Tue', deploys: 5, medianReviewMins: 21 },
        { day: 'Wed', deploys: 4, medianReviewMins: 20 },
        { day: 'Thu', deploys: 6, medianReviewMins: 18 },
        { day: 'Fri', deploys: 4, medianReviewMins: 22 },
        { day: 'Sat', deploys: 1, medianReviewMins: 16 },
        { day: 'Sun', deploys: 2, medianReviewMins: 18 },
      ],
      squadRows: [
        { squad: 'Web Application', prThroughput: 97, medianReviewTime: '21m', deployFrequency: '4.0 / day', ciPassRate: '99.1%' },
      ],
    },
  },
  '30d': {
    all: {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '20m', delta: '-61%', previousValue: '51m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '13.6 / day', delta: '+3.2x', previousValue: '4.2 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '28m', delta: '-56%', previousValue: '64m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '0.9%', delta: '-69%', previousValue: '2.9% baseline' },
      ],
      velocitySeries: [
        { day: 'W1', deploys: 84, medianReviewMins: 23 },
        { day: 'W2', deploys: 91, medianReviewMins: 21 },
        { day: 'W3', deploys: 98, medianReviewMins: 19 },
        { day: 'W4', deploys: 108, medianReviewMins: 18 },
      ],
      squadRows: [
        { squad: 'Platform Infra', prThroughput: 248, medianReviewTime: '16m', deployFrequency: '5.1 / day', ciPassRate: '99.3%' },
        { squad: 'Core API', prThroughput: 312, medianReviewTime: '21m', deployFrequency: '4.6 / day', ciPassRate: '98.8%' },
        { squad: 'Web Application', prThroughput: 374, medianReviewTime: '22m', deployFrequency: '3.9 / day', ciPassRate: '99.0%' },
      ],
    },
    platform: {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '16m', delta: '-64%', previousValue: '45m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '5.1 / day', delta: '+2.9x', previousValue: '1.7 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '24m', delta: '-58%', previousValue: '57m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '0.6%', delta: '-72%', previousValue: '2.1% baseline' },
      ],
      velocitySeries: [
        { day: 'W1', deploys: 31, medianReviewMins: 18 },
        { day: 'W2', deploys: 34, medianReviewMins: 17 },
        { day: 'W3', deploys: 37, medianReviewMins: 15 },
        { day: 'W4', deploys: 41, medianReviewMins: 14 },
      ],
      squadRows: [
        { squad: 'Platform Infra', prThroughput: 248, medianReviewTime: '16m', deployFrequency: '5.1 / day', ciPassRate: '99.3%' },
      ],
    },
    'core-api': {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '21m', delta: '-59%', previousValue: '51m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '4.6 / day', delta: '+3.4x', previousValue: '1.3 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '29m', delta: '-53%', previousValue: '62m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '1.0%', delta: '-66%', previousValue: '2.9% baseline' },
      ],
      velocitySeries: [
        { day: 'W1', deploys: 28, medianReviewMins: 24 },
        { day: 'W2', deploys: 31, medianReviewMins: 22 },
        { day: 'W3', deploys: 33, medianReviewMins: 20 },
        { day: 'W4', deploys: 36, medianReviewMins: 19 },
      ],
      squadRows: [
        { squad: 'Core API', prThroughput: 312, medianReviewTime: '21m', deployFrequency: '4.6 / day', ciPassRate: '98.8%' },
      ],
    },
    'web-app': {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '22m', delta: '-58%', previousValue: '53m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '3.9 / day', delta: '+3.1x', previousValue: '1.2 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '31m', delta: '-54%', previousValue: '68m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '1.1%', delta: '-64%', previousValue: '3.1% baseline' },
      ],
      velocitySeries: [
        { day: 'W1', deploys: 25, medianReviewMins: 26 },
        { day: 'W2', deploys: 26, medianReviewMins: 24 },
        { day: 'W3', deploys: 28, medianReviewMins: 21 },
        { day: 'W4', deploys: 31, medianReviewMins: 20 },
      ],
      squadRows: [
        { squad: 'Web Application', prThroughput: 374, medianReviewTime: '22m', deployFrequency: '3.9 / day', ciPassRate: '99.0%' },
      ],
    },
  },
  '90d': {
    all: {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '22m', delta: '-57%', previousValue: '52m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '12.9 / day', delta: '+3.0x', previousValue: '4.3 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '31m', delta: '-52%', previousValue: '65m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '1.0%', delta: '-67%', previousValue: '3.0% baseline' },
      ],
      velocitySeries: [
        { day: 'Sep', deploys: 318, medianReviewMins: 26 },
        { day: 'Oct', deploys: 374, medianReviewMins: 22 },
        { day: 'Nov', deploys: 412, medianReviewMins: 18 },
      ],
      squadRows: [
        { squad: 'Platform Infra', prThroughput: 742, medianReviewTime: '17m', deployFrequency: '4.9 / day', ciPassRate: '99.2%' },
        { squad: 'Core API', prThroughput: 918, medianReviewTime: '22m', deployFrequency: '4.4 / day', ciPassRate: '98.7%' },
        { squad: 'Web Application', prThroughput: 1086, medianReviewTime: '24m', deployFrequency: '3.6 / day', ciPassRate: '98.9%' },
      ],
    },
    platform: {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '17m', delta: '-62%', previousValue: '45m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '4.9 / day', delta: '+2.8x', previousValue: '1.7 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '25m', delta: '-56%', previousValue: '57m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '0.7%', delta: '-70%', previousValue: '2.3% baseline' },
      ],
      velocitySeries: [
        { day: 'Sep', deploys: 118, medianReviewMins: 20 },
        { day: 'Oct', deploys: 142, medianReviewMins: 17 },
        { day: 'Nov', deploys: 158, medianReviewMins: 14 },
      ],
      squadRows: [
        { squad: 'Platform Infra', prThroughput: 742, medianReviewTime: '17m', deployFrequency: '4.9 / day', ciPassRate: '99.2%' },
      ],
    },
    'core-api': {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '22m', delta: '-57%', previousValue: '51m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '4.4 / day', delta: '+3.2x', previousValue: '1.4 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '32m', delta: '-50%', previousValue: '64m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '1.1%', delta: '-64%', previousValue: '3.1% baseline' },
      ],
      velocitySeries: [
        { day: 'Sep', deploys: 104, medianReviewMins: 27 },
        { day: 'Oct', deploys: 121, medianReviewMins: 22 },
        { day: 'Nov', deploys: 136, medianReviewMins: 19 },
      ],
      squadRows: [
        { squad: 'Core API', prThroughput: 918, medianReviewTime: '22m', deployFrequency: '4.4 / day', ciPassRate: '98.7%' },
      ],
    },
    'web-app': {
      metrics: [
        { id: 'review', label: 'Median PR Review Time', value: '24m', delta: '-55%', previousValue: '54m baseline' },
        { id: 'deploys', label: 'Deployment Frequency', value: '3.6 / day', delta: '+3.0x', previousValue: '1.2 / day baseline' },
        { id: 'lead-time', label: 'Commit-to-Prod Lead Time', value: '34m', delta: '-51%', previousValue: '69m baseline' },
        { id: 'change-fail', label: 'Change Failure Rate', value: '1.2%', delta: '-62%', previousValue: '3.2% baseline' },
      ],
      velocitySeries: [
        { day: 'Sep', deploys: 96, medianReviewMins: 29 },
        { day: 'Oct', deploys: 111, medianReviewMins: 25 },
        { day: 'Nov', deploys: 118, medianReviewMins: 21 },
      ],
      squadRows: [
        { squad: 'Web Application', prThroughput: 1086, medianReviewTime: '24m', deployFrequency: '3.6 / day', ciPassRate: '98.9%' },
      ],
    },
  },
};

export function getCollaborationSnapshot(
  timeframe: TimeframeKey,
  squad: SquadKey
): CollaborationSnapshot {
  return DATA_BY_TIMEFRAME[timeframe][squad];
}

export interface PaletteCommand {
  id: string;
  label: string;
  description: string;
  group: 'Navigate' | 'Actions';
  keywords: string[];
  shortcut?: string;
}

export function filterPaletteCommands(
  commands: PaletteCommand[],
  query: string
): PaletteCommand[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return commands;
  return commands.filter((cmd) => {
    const haystack = [cmd.label, cmd.description, cmd.group, ...cmd.keywords]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function escapeCsvCell(raw: string | number): string {
  const value = String(raw);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildSquadCsvFilename(
  timeframe: TimeframeKey,
  squad: SquadKey
): string {
  return `pulsecode-squad-productivity-${squad}-${timeframe}.csv`;
}

export function serializeSquadRowsToCsv(
  rows: SquadCollaborationSummary[],
  timeframe: TimeframeKey
): string {
  const headers = [
    'Engineering Squad',
    'Timeframe',
    'Merged PRs',
    'Review Time',
    'Deploy Freq',
    'CI Pass Rate',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const row of rows) {
    lines.push(
      [
        row.squad,
        timeframe,
        row.prThroughput,
        row.medianReviewTime,
        row.deployFrequency,
        row.ciPassRate,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return `${lines.join('\n')}\n`;
}

