import { getSession } from "@/lib/auth";
import { teamLabel } from "@/lib/format";
import { getPairById, setStepAck } from "@/lib/pairs";
import { canAckStep } from "@/lib/permissions";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string; order: string }> };

// 点亮 / 熄灭某一步的「已知悉」👍。两个方向的权限与校验完全一致，
// 差别只在写入 NULL 还是时刻，故共用一个处理函数。
async function handle(
  request: NextRequest,
  context: RouteContext,
  acked: boolean
) {
  try {
    const { id, order } = await context.params;
    const session = getSession(request);

    if (session.role === "guest") {
      return NextResponse.json({ error: "请先登录后再操作" }, { status: 401 });
    }

    const pair = getPairById(Number(id));
    if (!pair) {
      return NextResponse.json({ error: "Pair 不存在" }, { status: 404 });
    }
    const step = pair.steps.find((s) => s.step_order === Number(order));
    if (!step) {
      return NextResponse.json({ error: "步骤不存在" }, { status: 404 });
    }

    // 只有步骤的归属方本人能点：别人代点的「我知道了」不代表任何人真看到了。
    // 前端按钮同规则置灰，这里才是真正的强制。
    if (!canAckStep(session.role, step.team)) {
      return NextResponse.json(
        { error: `该步骤由 ${teamLabel(step.team)} 负责，只能由本人标记已知悉` },
        { status: 403 }
      );
    }

    const updated = setStepAck(Number(id), Number(order), acked);
    return NextResponse.json({ pair: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "操作失败" },
      { status: 400 }
    );
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handle(request, context, true);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handle(request, context, false);
}
