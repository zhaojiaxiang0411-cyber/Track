import type { Role, Team } from "./types";

// 纯权限判断函数：不依赖 node:crypto / next-server，
// 可同时在服务端路由与客户端组件中安全引用。

// 能否完成（点击）某个步骤：
// - admin（cisco）：任意步骤
// - homison：仅 Team B（homison）步骤
// - guest（未登录）：不可
// Team C（esxi）没有独立账号，其步骤由 admin 代为点击：
// 这里 homison 的 team === "B" 判断已自然排除 C，勿改成 team !== "A"。
export function canCompleteStep(role: Role, team: Team): boolean {
  if (role === "admin") return true;
  if (role === "homison") return team === "B";
  return false;
}

// 能否撤回已完成的步骤：仅 admin（cisco）
// 刻意不复用 canCompleteStep —— 那个函数对 homison 的 Team B 步骤返回 true，
// 复用会把撤回权一并给到 homison。撤回是纠错动作，只归 cisco。
export function canRevertStep(role: Role): boolean {
  return role === "admin";
}

// 能否新建 / 删除 pipeline：仅 admin（cisco）
export function canManagePairs(role: Role): boolean {
  return role === "admin";
}

// 能否修改 Info 字段：admin（cisco）与 homison 均可
// （admin 可改全部信息；homison 仅限 Info）
export function canEditInfo(role: Role): boolean {
  return role === "admin" || role === "homison";
}

// 是否参与协作：登录用户（guest 只读，不点亮「已知悉」）。
export function isCollaborator(role: Role): boolean {
  return role === "admin" || role === "homison";
}

// 执行某个 Team 步骤的账号：Team C（esxi）没有独立账号，由 admin（cisco）代为点击，
// 故 A 与 C 都归到 admin。canCompleteStep 不能替代它——admin 有权点任意步骤，
// 用那个函数判断「这步是谁的活」会把 Team B 也算成 admin 的。
export function teamOwnerRole(team: Team): Role {
  return team === "B" ? "homison" : "admin";
}

// 能否点亮某个步骤的「已知悉」👍：只有该步骤的归属方自己。
// 刻意不复用 canCompleteStep —— 那个函数对 admin 的任意 team 都返回 true，
// 复用会让 cisco 替 homison 点亮「我知道了」，这个标记也就不代表任何人真看到了。
// Team C（esxi）没有独立账号、由 cisco 代点，teamOwnerRole 已把它归到 admin。
export function canAckStep(role: Role, team: Team): boolean {
  return isCollaborator(role) && role === teamOwnerRole(team);
}
