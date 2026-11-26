"use client";

import { useState } from "react";
import { BadgeCheck, Wallet } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { dateLabel, type PlanId } from "@/lib/study";

export default function SubscriptionPage() {
  const { workspace, update, planOptions, today } = useWorkspace();
  const [pending, setPending] = useState<PlanId | null>(null);
  const [notice, setNotice] = useState("");
  const current = planOptions.find((plan) => plan.id === workspace.subscription.plan);
  const choice = planOptions.find((plan) => plan.id === pending);
  const period = today.slice(0, 7);
  const totalUsed = (feature: string) => Object.entries(workspace.usage).filter(([key]) => key.startsWith(period + "/" + feature + "/")).reduce((total, [, value]) => total + value, 0);
  return <><PageHeading title="Subscription" description="Compare course access and study allowances." action={<span className="status-pill">Simulated plans</span>} />
    <section className="panel subscription-current"><span className="feature-icon"><Wallet size={22}/></span><div><h2>{current?.title ?? "Free"}</h2><p>{workspace.subscription.start ? "Active since " + dateLabel(workspace.subscription.start) : "Active"}</p></div>
      <div className="usage-line"><span>{totalUsed("tutor")} tutor replies</span><span>{totalUsed("uploads")} uploads</span><span>{totalUsed("generation")} sets</span></div></section>
    <p className="notice">Simulation only. Plan changes in this workspace incur no charges.</p>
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
    <div className="grid two">{planOptions.map((plan) => <article className="panel catalog-card" key={plan.id}>
      <div className="section-heading"><span className="feature-icon"><BadgeCheck size={23} /></span>{plan.id === workspace.subscription.plan && <span className="status-pill">Current plan</span>}</div>
      <h2>{plan.title}</h2><p>{plan.id === "free" ? "Standard Mathematics and English access." : plan.id === "all" ? "Higher allowances across both subjects." : "Higher allowances for " + (plan.id === "mathematics" ? "Mathematics." : "English.")}</p>
      <ul className="clean-list"><li>{plan.tutor} tutor replies per month</li><li>{plan.uploads} uploads per month</li><li>{plan.generation} generated sets per month</li></ul>
      <p>{plan.id === "free" ? "Limits apply per subject." : plan.id === "all" ? "Limits are shared across both subjects." : "The other subject keeps its Free limits."}</p>
      <button className="button secondary" disabled={plan.id === workspace.subscription.plan} onClick={() => { setPending(plan.id); setNotice(""); }}>{plan.id === workspace.subscription.plan ? "Active" : "Select " + plan.title}</button>
    </article>)}</div>
    {!!workspace.subscriptionHistory?.length && <section className="panel spaced"><h2>Simulated plan history</h2><ul className="history-list">
      {workspace.subscriptionHistory.map((entry, index) => <li key={index}><strong>{planOptions.find((plan) => plan.id === entry.plan)?.title}</strong><span>{entry.start && dateLabel(entry.start)}{entry.end && " – " + dateLabel(entry.end)}</span></li>)}
    </ul></section>}
  </>;
}
