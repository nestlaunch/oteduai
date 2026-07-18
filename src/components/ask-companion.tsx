"use client";

import { ArrowUp, CircleAlert, LoaderCircle, MessageCircle, ShieldAlert, Sparkles } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";

const suggested = ["Planning", "Problem statement", "Documentation", "Reflection"];

type Source = { title: string; path: string };
type Message = { role: "student" | "companion"; text: string; sources?: Source[] };

export function AskCompanion() {
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get("topic") ?? "";
  const [question, setQuestion] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const placeholder = useMemo(() => initialTopic ? `Ask about ${initialTopic.replace("-", " ")}...` : "Ask one training question...", [initialTopic]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = question.trim();
    if (!clean || !confirmed || isSubmitting) return;

    const previousMessages = messages;
    setError("");
    setIsSubmitting(true);
    setMessages([...previousMessages, { role: "student", text: clean }]);
    setQuestion("");

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: clean,
          confirmedNoPatientInfo: true,
          messages: previousMessages.map(({ role, text }) => ({ role, text })),
        }),
      });
      const result = await response.json() as { answer?: string; error?: string; sources?: Source[] };
      if (!response.ok || !result.answer) {
        throw new Error(result.error || "The companion could not answer right now.");
      }

      setMessages((items) => [...items, {
        role: "companion",
        text: result.answer as string,
        sources: result.sources,
      }]);
      setConfirmed(false);
    } catch (requestError) {
      setMessages(previousMessages);
      setQuestion(clean);
      setError(requestError instanceof Error ? requestError.message : "The companion could not answer right now.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="ask-layout">
      <header className="ask-heading">
        <span className="ask-symbol"><MessageCircle size={24} aria-hidden="true" /></span>
        <p className="eyebrow">Ask</p>
        <h1>What are you thinking through?</h1>
      </header>

      <div className="safety-banner">
        <ShieldAlert size={17} aria-hidden="true" />
        <span>Training topics only. Never enter patient information.</span>
      </div>

      {messages.length === 0 ? (
        <div className="suggestion-row">
          {suggested.map((topic) => (
            <button type="button" key={topic} onClick={() => setQuestion(`Help me think through my ${topic.toLowerCase()}.`)}>{topic}</button>
          ))}
        </div>
      ) : (
        <div className="conversation" aria-live="polite">
          {messages.map((message, index) => (
            <div className={`message ${message.role}`} key={`${message.role}-${index}`}>
              {message.role === "companion" ? <Sparkles size={16} aria-hidden="true" /> : null}
              <div className="message-copy">
                <p>{message.text}</p>
                {message.sources?.length ? (
                  <div className="message-sources" aria-label="Approved sources used">
                    {message.sources.map((source) => (
                      <span title={source.path} key={source.path}>{source.title}</span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
          {isSubmitting ? (
            <div className="message companion loading-message">
              <LoaderCircle size={16} aria-hidden="true" />
              <p>Thinking with the approved notes...</p>
            </div>
          ) : null}
        </div>
      )}

      {error ? (
        <div className="ask-error" role="alert">
          <CircleAlert size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form className="ask-form" onSubmit={submit}>
        <label htmlFor="question">Training question</label>
        <div className="ask-input-wrap">
          <textarea
            id="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={placeholder}
            rows={3}
            maxLength={700}
            disabled={isSubmitting}
          />
          <button type="submit" aria-label="Send question" disabled={!question.trim() || !confirmed || isSubmitting}>
            {isSubmitting ? <LoaderCircle className="spin" size={19} aria-hidden="true" /> : <ArrowUp size={19} aria-hidden="true" />}
          </button>
        </div>
        <label className="privacy-confirmation">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            disabled={isSubmitting}
          />
          <span>I confirm this question contains no patient information.</span>
        </label>
      </form>
    </div>
  );
}
