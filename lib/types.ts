export type Team = "A" | "B" | "C";

export type PairStatus = "active" | "completed";

// 步骤模板定义（不含 order）：order 由 buildPipelineSteps 按实际布局连续编号，
// 步骤身份一律以 actionKey 为准。
export interface StepTemplateDef {
  actionKey: string;
  label: string;
  team: Team;
  phase: string;
}

export interface PipelineStepTemplate extends StepTemplateDef {
  order: number;
}

export interface Pair {
  id: number;
  switch1: string;
  switch2: string;
  rack: string | null;
  footprint: string | null;
  owner: string | null;
  status: PairStatus;
  /** 该 pipeline 是否包含 Esxi Check 步骤（创建时决定，之后不可改） */
  esxi_check: boolean;
  created_at: string;
}

export interface StepInstance {
  id: number;
  pair_id: number;
  step_order: number;
  action_key: string;
  team: Team;
  label: string;
  started_at: string | null;
  completed_at: string | null;
  duration_sec: number | null;
  /**
   * 「已知悉」的点亮时刻（业务时区墙钟字符串），NULL 表示未点亮。
   * 由该步骤的归属方在轮到自己时点亮，纯协作提示，不参与计时与导出。
   */
  acked_at: string | null;
}

export interface PairWithSteps extends Pair {
  steps: StepInstance[];
  current_step_order: number | null;
  waiting_team: Team | null;
  total_duration_sec: number | null;
}

export type PairFilter =
  | "all"
  | "waiting_a"
  | "waiting_b"
  | "waiting_c"
  | "completed";

// admin = cisco（全部权限）；homison = 仅 homison 步骤；guest = 未登录只读
export type Role = "admin" | "homison" | "guest";

export interface SessionUser {
  username: string;
  role: Role;
}
