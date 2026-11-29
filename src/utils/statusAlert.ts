export type StatusAlertKind = 'running' | 'success' | 'failure';

export interface InlineStatusAlertState {
  id: number;
  visible: boolean;
  kind: StatusAlertKind;
  title: string;
  detail: string;
  autoDismissMs: number | null;
}

export const DEFAULT_STATUS_AUTO_DISMISS_MS = 3500;

export function createRunningStatusAlert(
  branch: string,
  id = Date.now()
): InlineStatusAlertState {
  return {
    id,
    visible: true,
    kind: 'running',
    title: `Running pipeline · ${branch}`,
    detail: 'Provisioning ARM64 runner and hydrating edge cache…',
    autoDismissMs: null,
  };
}

export function createCompletedStatusAlert(
  outcome: 'success' | 'failure',
  branch: string,
  duration: string,
  id = Date.now()
): InlineStatusAlertState {
  if (outcome === 'success') {
    return {
      id,
      visible: true,
      kind: 'success',
      title: `Deploy Succeeded · ${branch} (${duration})`,
      detail: 'All stages verified and preview URL updated.',
      autoDismissMs: DEFAULT_STATUS_AUTO_DISMISS_MS,
    };
  }

  return {
    id,
    visible: true,
    kind: 'failure',
    title: `Deploy Failed · ${branch} (${duration})`,
    detail: 'Check error logs in Runner Console Output before merging.',
    autoDismissMs: DEFAULT_STATUS_AUTO_DISMISS_MS,
  };
}

export function createSyncStatusAlert(
  slug: string,
  branch: string,
  id = Date.now()
): InlineStatusAlertState {
  return {
    id,
    visible: true,
    kind: 'success',
    title: `Synced ${slug} · ${branch}`,
    detail: 'Branch stages and 30-day trend refreshed.',
    autoDismissMs: DEFAULT_STATUS_AUTO_DISMISS_MS,
  };
}

export function dismissStatusAlert(
  current: InlineStatusAlertState | null
): InlineStatusAlertState | null {
  if (!current) return null;
  return {
    ...current,
    visible: false,
  };
}
