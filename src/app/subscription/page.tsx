"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { StudyPlans } from "@/components/study-plans";
import { PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { dateLabel, type PlanId } from "@/lib/study";

export default function SubscriptionPage() {
  const { workspace, update, planOptions, today, user } = useWorkspace();
  const [pending, setPending] = useState<PlanId | null>(null);
  const [notice, setNotice] = useState("");
  const activePlan = user?.demo ? workspace.subscription.plan : "free";
  const current = planOptions.find((plan) => plan.id === activePlan);
  const choice = user?.demo && planOptions.find((plan) => plan.id === pending);
  const period = today.slice(0, 7);
  const totalUsed = (feature: string) => Object.entries(workspace.usage).filter(([key]) => key.startsWith(period + "/" + feature + "/")).reduce((total, [, value]) => total + value, 0);
  return <><PageHeading title="Subscription" description="Compare monthly allowances shared across all six subjects." />
    <section className="panel subscription-current"><span className="feature-icon"><Wallet size={22}/></span><div><h2>{current?.title ?? "Free"}</h2><p>{user?.demo && workspace.subscription.start ? "Active since " + dateLabel(workspace.subscription.start) : "Active"}</p></div>
      <div className="usage-line" aria-label="Usage recorded on this device"><span>{totalUsed("tutor")} tutor replies</span><span>{totalUsed("uploads")} uploads</span><span>{totalUsed("generation")} sets</span></div></section>
    <p className="notice">{user?.demo ? "Try changing a plan in the demo workspace. No charges apply." : "Paid packages are a preview. Your account uses the current service limits during testing."}</p>
    {notice && <p className="notice success" role="status">{notice}</p>}
    {choice && <section className="panel decision"><h2>Switch to {choice.title}?</h2><p>This changes the simulated plan for this workspace.</p><div className="actions">
      <button className="button primary" onClick={() => {
        const now = new Date().toISOString();
        update((currentWorkspace) => ({
          ...currentWorkspace,
          subscription: { plan: choice.id, status: "active", start: now },
          subscriptionHistory: [{ ...currentWorkspace.subscription, status: "cancelled", end: now }, ...(currentWorkspace.subscriptionHistory ?? [])],
        }));
        setNotice(choice.title + " activated in simulation."); setPending(null);
      }}>Confirm simulated change</button><button className="button secondary" onClick={() => setPending(null)}>Cancel</button></div></section>}
    <StudyPlans options={planOptions} current={activePlan} action={user?.demo ? (plan) =>
      <button className="button secondary" disabled={plan.id === workspace.subscription.plan} onClick={() => { setPending(plan.id); setNotice(""); }}>{plan.id === workspace.subscription.plan ? "Active" : "Try " + plan.title}</button>
      : undefined} />
    {user?.demo && !!workspace.subscriptionHistory?.length && <section className="panel spaced"><h2>Simulated plan history</h2><ul className="history-list">
      {workspace.subscriptionHistory.map((entry, index) => <li key={index}><strong>{planOptions.find((plan) => plan.id === entry.plan)?.title}</strong><span>{entry.start && dateLabel(entry.start)}{entry.end && " – " + dateLabel(entry.end)}</span></li>)}
    </ul></section>}
  </>;
}
