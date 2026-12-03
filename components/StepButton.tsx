"use client";

import { formatDateTime, formatDuration, teamLabel } from "@/lib/format";
import {
  isExcludedFromTiming,
  resolveStepLabel,
  resolveStepPhase,
} from "@/lib/pipeline";
import { teamStyle } from "@/lib/teamStyles";
import type { StepInstance } from "@/lib/types";
import { LiveDuration } from "./LiveDuration";

type StepButtonProps = {
  step: StepInstance;
  switch1: string;
  switch2: string;
  isCurrent: boolean;
  canComplete: boolean;
  onComplete: (stepOrder: number) => Promise<void>;
  completing: number | null;
  /** 当前用户是否就是该步骤的归属方（能点亮「已知悉」👍 的只有他本人） */
  canAck: boolean;
  onAck: (stepOrder: number, acked: boolean) => Promise<void>;
  acking: number | null;
  id?: string;
};

// 返回交换机名而非 phase 字面量：现场靠这一行确认在动哪台设备，需要单独加强样式
function resolvePhaseTarget(
  actionKey: string,
  switch1: string,
  switch2: string
): { switchName: string | null; phase: string } {
  const phase = resolveStepPhase(actionKey);
  if (phase === "SW1") return { switchName: switch1, phase };
  if (phase === "SW2") return { switchName: switch2, phase };
  return { switchName: null, phase };
}

export function StepButton({
  step,
  switch1,
  switch2,
  isCurrent,
  canComplete,
  onComplete,
  completing,
  canAck,
  onAck,
  acking,
  id,
}: StepButtonProps) {
  const isDone = Boolean(step.completed_at);
  const style = teamStyle(step.team);
  const isBusy = completing === step.step_order;
  const displayLabel = resolveStepLabel(step.action_key, step.label);
  const phaseTarget = resolvePhaseTarget(step.action_key, switch1, switch2);
  // 当前步骤但无权操作（如 homison 看到 cisco 的步骤、或未登录）
  const isCurrentLocked = isCurrent && !isDone && !canComplete;
  const isActionable = isCurrent && !isDone && canComplete;
  const excludedFromTiming = isExcludedFromTiming(step.action_key);
  // 正在进行中的步骤显示实时耗时（排除 Pipeline Start / Snapshot，与总耗时口径一致）
  const showLiveDuration =
    isCurrent && !isDone && !excludedFromTiming && Boolean(step.started_at);

  let className =
    "relative flex min-w-[7.5rem] flex-1 flex-col rounded-lg border px-2 py-2 text-left text-xs transition-all ";

  if (isDone) {
    className += style.buttonDone;
  } else if (isActionable) {
    className += style.buttonActionable;
  } else if (isCurrentLocked) {
    className += style.buttonLocked;
  } else {
    className += "border-slate-200 bg-slate-50 text-slate-400";
  }

  const isAcked = Boolean(step.acked_at);
  // 进行中才出可点的 👍；已点亮的完成后收到时间旁边，不再占角落。
  const showAck = isCurrent && !isDone;
  const ackEnabled = canAck && showAck && acking !== step.step_order;
  // 右上角要给 👍 留空，否则会盖住「#N · team」
  if (showAck) className += " pr-9";

  const handleClick = async () => {
    if (!isActionable || isBusy) return;
    const confirmed = window.confirm(
      `确认完成步骤 #${step.step_order}：${displayLabel}？`
    );
    if (!confirmed) return;
    await onComplete(step.step_order);
  };

  const handleAck = async () => {
    if (!ackEnabled) return;
    await onAck(step.step_order, !isAcked);
  };

  const ackTitle = isAcked
    ? `${teamLabel(step.team)} 已知悉 ${formatDateTime(step.acked_at)}${
        ackEnabled ? "（再点取消）" : ""
      }`
    : ackEnabled
      ? "点亮表示你已经知道轮到自己了"
      : `等 ${teamLabel(step.team)} 确认已知悉`;

  return (
    <div className="relative flex min-w-[7.5rem]">
      <button
        type="button"
        id={id}
        onClick={handleClick}
        disabled={!isActionable || isBusy}
        className={className}
        title={
          isActionable
            ? `点击完成（${teamLabel(step.team)}）`
            : isCurrentLocked
              ? `无权操作：该步骤需 ${teamLabel(step.team)} 账号`
              : isDone
                ? `已完成 ${formatDateTime(step.completed_at)}`
                : "等待前序步骤"
        }
      >
        <span className="mb-0.5 font-mono text-[10px] opacity-80">
          #{step.step_order} · {teamLabel(step.team)}
        </span>
        <span className="font-medium leading-tight">{displayLabel}</span>
        {phaseTarget.switchName ? (
          <span className="mt-0.5 font-mono text-[12px] font-bold leading-tight tracking-tight">
            <span className="font-normal opacity-60">SW </span>
            {phaseTarget.switchName}
          </span>
        ) : (
          <span className="mt-0.5 text-[10px] opacity-75">
            {phaseTarget.phase}
          </span>
        )}
        {isDone && (
          <span className="mt-1 text-[10px] opacity-90">
            ✓ {formatDateTime(step.completed_at)}
            {!excludedFromTiming && step.duration_sec !== null && (
              <span className="ml-1">({formatDuration(step.duration_sec)})</span>
            )}
            {isAcked && (
              <span title={ackTitle} className="ml-0.5" aria-label={ackTitle}>
                👍
              </span>
            )}
          </span>
        )}
        {showLiveDuration && !isBusy && (
          <span className="mt-1 text-[10px] font-medium opacity-90">
            ⏱ 已进行 <LiveDuration startedAt={step.started_at!} />
          </span>
        )}
        {isBusy && (
          <span className="mt-1 text-[10px] italic opacity-80">提交中…</span>
        )}
        {isCurrentLocked && (
          <span className="mt-1 text-[10px] opacity-90">
            🔒 需 {teamLabel(step.team)}
          </span>
        )}
      </button>
      {showAck && (
        // 与步骤按钮是兄弟节点：button 套 button 是非法 HTML。
        // 外圈 44px 热区、内圈 32px 圆点：点起来够大，看起来不像第二条 CTA。
        <button
          type="button"
          onClick={handleAck}
          disabled={!ackEnabled}
          title={ackTitle}
          aria-label={ackTitle}
          aria-pressed={isAcked}
          className={`absolute right-0 top-0 z-10 flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-100 ${
            ackEnabled ? "cursor-pointer" : "cursor-default"
          }`}
        >
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full text-[16px] leading-none transition duration-150 ${
              isAcked
                ? "bg-white shadow-md ring-1 ring-black/10"
                : "bg-white/55 ring-1 ring-black/10"
            } ${
              ackEnabled
                ? "hover:scale-110 hover:bg-white hover:shadow-md"
                : ""
            }`}
          >
            <span className={isAcked ? "" : "opacity-40"} aria-hidden>
              {acking === step.step_order ? "…" : "👍"}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
