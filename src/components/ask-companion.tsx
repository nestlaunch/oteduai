"use client";

import { ArrowUp, BookOpenCheck, Check, CircleAlert, FileText, LoaderCircle, MessageCircle, Plus, ShieldAlert, Sparkles, Sprout } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { personalityLabel, readWorkspaceProfile } from "@/lib/profile";
import { scanIdentifiers } from "@/lib/privacy-scan";
import {
  ACTIVE_CONVERSATION_STORAGE_KEY,
  constellationNodes,
  createConversation,
  personalKnowledgeContext,
  processedStudentMemory,
  readConversations,
  readStudentRecords,
  writeConversations,
  writeStudentRecords,
  type Conversation,
  type ConversationMessage,
  type StudentRecord,
} from "@/lib/student-workspace";

const conversationStarters = [
  "How were your cases today?",
  "How did supervision go?",
  "I have a session plan to think through.",
  "Point me to an IMH resource for something I am working on.",
  "Use one of my uploaded resources to help me reason this through.",
];

type CompanionResult = {
  answer: string;
  inferredContext?: ConversationMessage["inferredContext"];
  learningFunction?: ConversationMessage["learningFunction"];
  memoryCandidate?: { title: string; body: string; state: "reflected" | "connected" | "applied"; nodeIds: string[]; sourceIds?: string[] } | null;
};

export function AskCompanion() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [personality, setPersonality] = useState("Gentle Gardener");
  const [question, setQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [memoryCandidate, setMemoryCandidate] = useState<CompanionResult["memoryCandidate"]>(null);
  const conversationEndRef = useRef<HTMLDivElement>(null);
  const scan = useMemo(() => scanIdentifiers(question), [question]);
  const active = conversations.find((conversation) => conversation.id === activeId) ?? null;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readConversations();
      const initial = stored.length ? stored : [createConversation()];
      const savedActive = window.localStorage.getItem(ACTIVE_CONVERSATION_STORAGE_KEY);
      const nextActive = initial.some((item) => item.id === savedActive) ? savedActive! : initial[0].id;
      setConversations(initial); setActiveId(nextActive); setRecords(readStudentRecords());
      setPersonality(personalityLabel(readWorkspaceProfile()?.companionPersonality));
      writeConversations(initial);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => { conversationEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [active?.messages.length, isSubmitting]);

  function persist(next: Conversation[]) { setConversations(next); writeConversations(next); }

  function newConversation() {
    const created = createConversation();
    persist([created, ...conversations]); setActiveId(created.id); setQuestion(""); setMemoryCandidate(null); setError("");
    window.localStorage.setItem(ACTIVE_CONVERSATION_STORAGE_KEY, created.id);
  }

  function selectConversation(id: string) {
    setActiveId(id); setMemoryCandidate(null); setError("");
    window.localStorage.setItem(ACTIVE_CONVERSATION_STORAGE_KEY, id);
  }

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const clean = question.trim();
    if (!active || clean.length < 2 || isSubmitting || scan.highestRisk === "high") return;
    const now = new Date().toISOString();
    const studentMessage: ConversationMessage = { id: crypto.randomUUID(), role: "student", text: clean, createdAt: now };
    const updatedActive: Conversation = { ...active, title: active.messages.length ? active.title : clean.slice(0, 54), messages: [...active.messages, studentMessage], updatedAt: now };
    const beforeRequest = conversations.map((item) => item.id === active.id ? updatedActive : item);
    persist(beforeRequest); setQuestion(""); setError(""); setIsSubmitting(true); setMemoryCandidate(null);

    try {
      const sourceContext = await personalKnowledgeContext(records, clean);
      const response = await fetch("/api/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: clean,
          personality,
          messages: updatedActive.messages.slice(-12).map(({ role, text }) => ({ role, text })),
          studentMemory: processedStudentMemory(records),
          folderIndex: sourceContext,
        }),
      });
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) throw new Error("The companion API is not available in this preview. Run the combined Pages development server.");
      const result = await response.json() as CompanionResult & { error?: string };
      if (!response.ok || !result.answer) throw new Error(result.error || "The companion could not reply right now.");
      const companionMessage: ConversationMessage = {
        id: crypto.randomUUID(), role: "companion", text: result.answer, createdAt: new Date().toISOString(),
        inferredContext: result.inferredContext, learningFunction: result.learningFunction,
      };
      const final = beforeRequest.map((item) => item.id === active.id ? { ...updatedActive, messages: [...updatedActive.messages, companionMessage], updatedAt: companionMessage.createdAt } : item);
      persist(final); setMemoryCandidate(result.memoryCandidate ?? null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The companion could not reply right now.");
    } finally { setIsSubmitting(false); }
  }

  function rememberCandidate() {
    if (!memoryCandidate || !active) return;
    const now = new Date().toISOString();
    const record: StudentRecord = {
      id: crypto.randomUUID(), kind: "reflection", title: memoryCandidate.title, body: memoryCandidate.body,
      state: memoryCandidate.state, createdAt: now, updatedAt: now, sourceConversationId: active.id,
      nodeIds: memoryCandidate.nodeIds.filter((id) => constellationNodes.some((node) => node.id === id)),
      sourceIds: (memoryCandidate.sourceIds ?? []).filter((id) => records.some((item) => item.id === id && item.fileName)),
    };
    const next = [...records, record]; setRecords(next); writeStudentRecords(next); setMemoryCandidate(null);
  }

  return (
    <div className="natural-chat-page">
      <aside className="chat-history-panel">
        <div className="chat-history-heading"><span><MessageCircle size={17} />Conversations</span><button type="button" onClick={newConversation} aria-label="New conversation"><Plus size={16} /></button></div>
        <div className="chat-history-list">
          {conversations.map((conversation) => <button className={conversation.id === activeId ? "active" : ""} type="button" key={conversation.id} onClick={() => selectConversation(conversation.id)}><strong>{conversation.title}</strong><small>{conversation.messages.length ? `${conversation.messages.length} messages` : "Start here"}</small></button>)}
        </div>
        <div className="chat-privacy-note"><ShieldAlert size={14} /><span>Keep all patient details de-identified.</span></div>
      </aside>

      <section className="natural-chat-main">
        <header className="natural-chat-heading"><div className="companion-avatar"><Sprout size={22} /></div><div><h1>{personality}</h1><p>Practical reasoning help using approved IMH and your uploaded resources.</p></div><button className="secondary-button" type="button" onClick={newConversation}><Plus size={15} />New chat</button></header>

        <div className="natural-conversation" aria-live="polite">
          {!active?.messages.length ? <div className="chat-welcome"><span><Sparkles size={24} /></span><h2>What would help right now?</h2><p>Bring a case, a plan, supervision feedback, or a learning question. I can help structure it and point you to relevant resources.</p><Link className="foundation-chat-link" href="/learn/foundations"><BookOpenCheck size={16} />Start or revisit your applied reasoning entry</Link><div>{conversationStarters.map((starter) => <button type="button" key={starter} onClick={() => setQuestion(starter)}>{starter}</button>)}</div></div> : null}
          {active?.messages.map((message) => <div className={`natural-message ${message.role}`} key={message.id}>{message.role === "companion" ? <span><Sprout size={14} /></span> : null}<p>{message.text}</p></div>)}
          {isSubmitting ? <div className="natural-message companion thinking"><span><LoaderCircle className="spin" size={14} /></span><p>Thinking with what you have shared…</p></div> : null}
          {active && active.messages.length >= 2 && !memoryCandidate && !isSubmitting ? <div className="mindmap-checkpoint"><Sparkles size={14} /><span><strong>Still exploring</strong><small>Your Mindmap changes after you explain what you think this means and confirm the companion&apos;s note.</small></span></div> : null}
          {memoryCandidate ? <div className="remember-card"><div><FileText size={17} /><span><strong>Did this capture what you learned?</strong><small>{memoryCandidate.state === "reflected" ? "This records reflected understanding, not application." : memoryCandidate.state === "connected" ? "This records a connection you explained, not application." : "This records evidence of application."}</small></span></div><h3>{memoryCandidate.title}</h3><p>{memoryCandidate.body}</p><div>{memoryCandidate.nodeIds.map((id) => <span key={id}>{constellationNodes.find((node) => node.id === id)?.title ?? id}</span>)}</div><button className="primary-button" type="button" onClick={rememberCandidate}><Check size={15} />Yes, add to my Mindmap</button><button className="text-button" type="button" onClick={() => setMemoryCandidate(null)}>Not yet</button></div> : null}
          <div ref={conversationEndRef} />
        </div>

        {error ? <div className="chat-inline-error"><CircleAlert size={15} /><span>{error}</span></div> : null}
        <form className="natural-chat-form" onSubmit={send}>
          {scan.highestRisk === "high" ? <div className="chat-identifier-warning"><ShieldAlert size={15} />Remove likely identifying details before sending.</div> : null}
          <div><textarea rows={2} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Message your companion…" maxLength={4500} disabled={isSubmitting} /><button type="submit" disabled={!question.trim() || isSubmitting || scan.highestRisk === "high"} aria-label="Send"><ArrowUp size={19} /></button></div>
          <small>The companion supports reflection and organisation. Clinical decisions stay with you and your supervisor.</small>
        </form>
      </section>
    </div>
  );
}
