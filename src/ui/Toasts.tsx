"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { content } from "@/content";
import type { GameState, Toast } from "@/core/types";
import type { GameApi } from "./useGame";
import { Mascot, MascotHead } from "./Mascot";

/** inline — награда за заказ показывается прямо в ответе ТАКТ AI, а не поверх экрана. */
type Batch = { key: number; items: Toast[]; ms: number; inline: boolean };

const SLOT_EVENT = "arise:reward-slot";

/** Место для карточки награды внутри ответа ТАКТ AI: там она ничего не закрывает. */
export function RewardSlot() {
  useEffect(() => {
    window.dispatchEvent(new Event(SLOT_EVENT));
    return () => {
      window.setTimeout(() => window.dispatchEvent(new Event(SLOT_EVENT)), 0);
    };
  }, []);
  return <div id="reward-slot" />;
}
let counter = 0;

export function Toasts({ game, state, hold = false, onBusy }: { game: GameApi; state: GameState; hold?: boolean; onBusy?: (busy: boolean) => void }) {
  const { t, dispatch } = game;
  const [batches, setBatches] = useState<Batch[]>([]);
  const [milestone, setMilestone] = useState<string | null>(null);
  const close = (key: number) => setBatches((b) => b.filter((x) => x.key !== key));

  useEffect(() => {
    if (state.toasts.length === 0) return;
    const incoming = state.toasts;
    dispatch({ type: "clearToasts" });
    const m = incoming.find((x) => x.kind === "milestone");
    if (m && m.kind === "milestone") setMilestone(m.textKey);
    const items = incoming.filter((x) => x.kind !== "milestone");
    if (items.length === 0) return;
    // Большая награда висит 10 секунд, одиночная мелочь — 6. Карточки показываются по очереди, не стопкой.
    const inline = Boolean(document.querySelector("[data-reward-anchor]"));
    const batch = { key: ++counter, items, ms: items.length > 2 ? 10000 : 6000, inline };
    setBatches((b) => [...b, batch]);
  }, [state.toasts, dispatch]);

  const current = batches[0];
  // Слот в ответе появляется, когда ТАКТ AI допечатал; пропадает по «Дальше» — тогда и карточка уходит.
  const [, rerender] = useState(0);
  useEffect(() => {
    const on = () => rerender((n) => n + 1);
    window.addEventListener(SLOT_EVENT, on);
    return () => window.removeEventListener(SLOT_EVENT, on);
  }, []);
  const slot = current?.inline ? document.getElementById("reward-slot") : null;
  const anchored = current?.inline ? Boolean(document.querySelector("[data-reward-anchor]")) : false;
  useEffect(() => {
    if (!current?.inline) return;
    // Слот появляется и пропадает, пока ТАКТ AI печатает; карточка уходит, только когда ответ закрыт «Дальше».
    if (!anchored) close(current.key);
  });
  useEffect(() => onBusy?.(Boolean(current && !current.inline)), [current, onBusy]);
  const timer = usePausableTimer(current && !current.inline ? current.key : null, current?.ms ?? 0, () => current && close(current.key));

  return (
    <>
      {/* Вне заказа награда — узкая полоса поверх верхней панели: игровой экран под ней не закрывается. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-2" aria-live="polite">
        {current && !current.inline && <RewardStrip key={current.key} batch={current} t={t} onClose={() => close(current.key)} pause={timer.pause} resume={timer.resume} />}
      </div>
      {current && slot && createPortal(<RewardStrip key={current.key} batch={current} t={t} onClose={() => close(current.key)} pause={() => {}} resume={() => {}} />, slot)}
      {milestone === "milestone.actEnd" && !hold && <ActEnd game={game} state={state} onClose={() => setMilestone(null)} />}
      {milestone && milestone !== "milestone.actEnd" && !hold && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-bg/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="milestone">
          <div className="anim-rise w-full max-w-md rounded-2xl border border-ai/40 bg-surface p-7 text-center shadow-2xl shadow-ai/20">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-ok">AI RISE</p>
            <h2 id="milestone" className="mt-3 text-2xl font-bold leading-snug">{t(milestone)}</h2>
            <button autoFocus onClick={() => setMilestone(null)} className="mt-6 rounded-xl bg-ai px-6 py-3 font-semibold text-white hover:brightness-110">
              {t("ui.neira.next")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

type T = GameApi["t"];

/** Таймер, который можно приостановить: пока мышь над уведомлением, оно не исчезает. */
export function usePausableTimer(key: number | null, ms: number, onDone: () => void) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  const left = useRef(ms);
  const started = useRef(0);
  const id = useRef<number | undefined>(undefined);
  const resume = useCallback(() => {
    window.clearTimeout(id.current);
    started.current = Date.now();
    id.current = window.setTimeout(() => done.current(), left.current);
  }, []);
  const pause = useCallback(() => {
    window.clearTimeout(id.current);
    left.current = Math.max(1500, left.current - (Date.now() - started.current));
  }, []);
  useEffect(() => {
    if (key === null) return;
    left.current = ms;
    resume();
    return () => window.clearTimeout(id.current);
  }, [key, ms, resume]);
  return { pause, resume };
}

/** Компактная награда в одну-две строки: опыт, кредиты, достижение, открытые приложения. */
function RewardStrip({ batch, t, onClose, pause, resume }: { batch: Batch; t: T; onClose: () => void; pause: () => void; resume: () => void }) {
  const money = batch.items.reduce((n, x) => n + (x.kind === "money" ? x.amount : 0), 0);
  const xp = batch.items.reduce((n, x) => n + (x.kind === "xp" ? x.amount : 0), 0);
  const apps = batch.items.flatMap((x) => (x.kind === "unlock" ? [t(`app.${x.app}`)] : []));
  const parts: { text: string; tone: string }[] = [];
  const res = batch.items.find((x) => x.kind === "result");
  if (res && res.kind === "result") {
    parts.push({ text: "★".repeat(res.stars) + "☆".repeat(3 - res.stars), tone: "border-gold/50 bg-gold/10 text-gold tracking-widest" });
    if (res.rush) parts.push({ text: t("ui.rush.toast"), tone: "border-bad/50 bg-bad/10 text-bad" });
    if (res.streak >= 2 && res.streakBonus > 0) parts.push({ text: `${t("ui.streak.toast", { n: res.streak })} · ${t("ui.streak.bonus", { p: Math.round(res.streakBonus * 100) })}`, tone: "border-gold/50 bg-gold/15 text-gold" });
    else if (res.streak >= 1) parts.push({ text: t("ui.streak.toast", { n: res.streak }), tone: "border-gold/40 bg-gold/5 text-gold" });
    else if (res.prevStreak >= 2) parts.push({ text: t("ui.streak.lost", { n: res.prevStreak }), tone: "border-line bg-surface-2 text-muted" });
  }
  if (money > 0) parts.push({ text: t("ui.toast.money", { n: money }), tone: "border-gold/40 bg-gold/10 text-gold font-mono" });
  if (xp > 0) parts.push({ text: t("ui.toast.xp", { n: xp }), tone: "border-ai/40 bg-ai/10 text-ai font-mono" });
  for (const x of batch.items) {
    if (x.kind === "achievement") parts.push({ text: `★ ${t(`ach.${x.id}`)}`, tone: "border-gold/40 bg-gold/10 text-gold" });
    if (x.kind === "skill") parts.push({ text: `▲ ${t("ui.toast.skillValue", { name: t(content.skills.find((s) => s.id === x.skill)?.nameKey ?? x.skill), level: x.level })}`, tone: "border-ai/40 bg-ai/10 text-ai" });
  }
  if (apps.length) parts.push({ text: `▣ ${t(apps.length > 1 ? "ui.toast.unlockMany" : "ui.toast.unlockLabel")}: ${apps.join(" · ")}`, tone: "border-ok/40 bg-ok/10 text-ok" });
  return (
    <div role="status" onMouseEnter={pause} onMouseLeave={resume} className={`toast-card pointer-events-auto relative w-full overflow-hidden ${batch.inline ? "" : "max-w-2xl"} rounded-2xl border border-ai/35 bg-surface/95 shadow-2xl shadow-ai/20 backdrop-blur`}>
      <div className="flex items-start gap-3 px-3 py-2">
        <MascotHead mood="happy" className="mt-0.5 h-7 w-7 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.25em] text-muted">{t("ui.toast.title")}</span>
          {parts.map((p, i) => (
            <span key={i} className={`toast-row border px-2.5 py-0.5 text-sm font-semibold ${p.text.length > 24 ? "rounded-xl" : "rounded-full"} ${p.tone}`} style={{ animationDelay: `${80 + i * 90}ms` }}>{p.text}</span>
          ))}
        </div>
        <button onClick={onClose} aria-label={t("ui.toast.close")} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted hover:bg-line/60 hover:text-ink">✕</button>
      </div>
      {!batch.inline && (
        <div className="h-0.5 bg-line/50">
          <div className="toast-timer h-full bg-gradient-to-r from-ai to-ok" style={{ animationDuration: `${batch.ms}ms` }} />
        </div>
      )}
    </div>
  );
}

/** Итог первого акта: что заработано, какие решения приняты и что ждёт дальше. */
function ActEnd({ game, state, onClose }: { game: GameApi; state: GameState; onClose: () => void }) {
  const { t } = game;
  const earned = state.ledger.filter((e) => e.delta > 0).reduce((n, e) => n + e.delta, 0);
  const done = Object.values(state.quests).filter((q) => q.status === "done").length;
  const has = (f: string) => state.flags.includes(f);
  const choices = [
    has("declinedVolna") ? "ui.act.choiceAnna" : has("tookBoth") ? "ui.act.choiceBoth" : has("tookVolna") ? "ui.act.choiceVolna" : null,
    has("leakedData") ? "ui.act.choiceLeak" : has("careful") ? "ui.act.choiceCareful" : null,
  ].filter(Boolean) as string[];
  const stats = [
    { label: t("ui.act.earned"), value: `${earned} ₵`, tone: "text-gold" },
    { label: t("ui.act.quests"), value: String(done), tone: "text-ai" },
    { label: t("ui.act.rep"), value: String(state.rep), tone: "text-ok" },
    { label: "XP", value: String(state.xp), tone: "text-ai" },
  ];
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-bg/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="act-end">
      <div className="act-card anim-rise relative w-full max-w-lg overflow-hidden rounded-3xl border border-ai/40 bg-surface p-6 shadow-2xl shadow-ai/25 sm:p-8">
        <div className="act-glow pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative">
          {/* Робот стоит рядом с заголовком, а не поверх текста. */}
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs uppercase leading-relaxed tracking-[0.2em] text-ok">{t("ui.act.kicker")}</p>
              <h2 id="act-end" className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{t("ui.act.title")}</h2>
            </div>
            <Mascot pose="cheer" mood="happy" className="pointer-events-none h-20 shrink-0 opacity-95 sm:h-28" />
          </div>
          <p className="mt-2 text-muted">{t("milestone.actEnd")}</p>
          <dl className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {stats.map((s, i) => (
              <div key={s.label} className="anim-rise rounded-xl border border-line bg-bg/50 p-3 text-center" style={{ animationDelay: `${150 + i * 90}ms` }}>
                <dt className="text-[11px] uppercase tracking-wide text-muted">{s.label}</dt>
                <dd className={`mt-1 font-mono text-xl font-bold ${s.tone}`}>{s.value}</dd>
              </div>
            ))}
          </dl>
          {choices.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-muted">{t("ui.act.choices")}</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {choices.map((c) => <li key={c} className="flex gap-2"><span className="text-ai">◆</span>{t(c)}</li>)}
              </ul>
            </div>
          )}
          {state.achievements.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-muted">{t("ui.journal.achievements")}</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {state.achievements.map((a) => <li key={a} className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-1 text-xs font-semibold text-gold">★ {t(`ach.${a}`)}</li>)}
              </ul>
            </div>
          )}
          <p className="mt-5 rounded-xl border border-line bg-bg/40 p-3 text-sm leading-snug text-muted">{t("ui.act.next")}</p>
          <button onClick={onClose} className="mt-6 w-full rounded-xl bg-ai py-3 font-semibold text-white shadow-lg shadow-ai/30 hover:brightness-110">
            {t("ui.act.stay")}
          </button>
        </div>
      </div>
    </div>
  );
}
