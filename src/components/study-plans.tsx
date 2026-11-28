import type { ReactNode } from "react";
import { plans, type Plan, type PlanId } from "@/lib/study";

export function StudyPlans({ options = plans, current, action }: {
  options?: Plan[];
  current?: PlanId;
  action?: (plan: Plan) => ReactNode;
}) {
  return <div className="study-plan-grid">{options.map((plan) => <article key={plan.id} className="panel study-plan-card">
    <div className="section-heading"><h3>{plan.title}</h3>{plan.id === current && <span className="status-pill">Current</span>}</div>
    <p className="study-plan-price"><strong>${plan.monthlyPrice}</strong> <small>USD / month</small></p>
    <p>{plan.description}</p>
    <ul className="clean-list"><li>{plan.tutor} tutor replies per month</li><li>{plan.uploads} document uploads per month</li><li>{plan.generation} quiz and study-set generations per month</li></ul>
    {action?.(plan)}
  </article>)}</div>;
}
