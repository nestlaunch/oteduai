"use client";

import { useEffect, useState } from "react";
import { ArrowRight, BookOpenCheck, BriefcaseBusiness, CalendarDays, ClipboardCheck, Download, ExternalLink, FileText, Presentation, Sparkles, UsersRound } from "lucide-react";

const assessmentPlanners = [
  { title: "F&B intake assessment", venue: "Kitchen Flat 2, Level 2", timing: "30-minute target · may continue to 60 minutes · standard time 45 minutes", tasks: ["Cook a bowl of Maggi mee soup", "Fry an onion omelette", "Make a cup of Milo using 20 g Milo and 2 g sugar", "Wash and dry a large pot"] },
  { title: "Retail intake assessment", venue: "OcTAVE Thrift Shop", timing: "45-minute target · may continue to 60 minutes", tasks: ["Display and merchandise books and clothing", "Pick and pack items from an order list", "Respond to three planned interruptions", "Complete a customer-service role-play"] },
  { title: "Receptionist intake assessment", venue: "Job Club office, Level 1", timing: "60-minute target · may continue to 90 minutes", tasks: ["Replicate and complete an Excel spreadsheet", "Answer calls and record telephone messages", "Present three messages in one Word document", "Retrieve and alphabetise 50 files", "Organise six memos in a schedule"] },
  { title: "Cleaning intake assessment", venue: "Common area and staircase leading to the Job Club office", timing: "30-minute target · may continue to 60 minutes · standard time 45 minutes", tasks: ["Wipe the coffee table, chairs and windows", "Sweep the staircase", "Sweep and mop the floor", "Wipe and return two yellow chairs"] },
];

const culinarySessions = [
  ["0", "Introduction to culinary sessions", "For new clients"], ["1", "Healthy Plate", "Old School Breakfast"],
  ["2", "Nutrition labels", "Pumpkin Soup"], ["3", "Basic knife skills: dicing and mincing", "Fried Rice"],
  ["4", "Basic knife skills: julienne", "Kimbap"], ["5", "Proper storage and thawing of food items", "Spaghetti Bolognaise"],
  ["6", "Baking equipment", "Chocolate Chip Cookie Sandwich"], ["7", "Baking measurements", "Egg Tarts"],
  ["8", "Meal planning for self, family or friends", "Steamed Wonton"],
];

const teamBuildingSessions = [
  { session: "01", title: "Non-verbal communication", focus: "Notice posture, facial expression, gestures and eye contact.", activities: ["Telephone charades", "Guess my emotion"], deck: { slug: "non-verbal-communication", slides: 20 } },
  { session: "02", title: "Reading the room", focus: "Use social cues and context to understand mood and group dynamics.", activities: ["TPO framework", "Case discussion"], deck: { slug: "reading-the-room", slides: 16 } },
  { session: "03", title: "Assertiveness", focus: "Express needs and boundaries clearly while respecting other perspectives.", activities: ["ABC statements", "Role-play"], deck: { slug: "assertiveness", slides: 42 } },
  { session: "04", title: "Starting a conversation", focus: "Use greetings, open questions and shared context to initiate interaction.", activities: ["Human Bingo", "FEELS and PALS"], deck: { slug: "starting-a-conversation", slides: 23 } },
  { session: "05", title: "Active listening", focus: "Listen, ask relevant questions and contribute personal viewpoints.", activities: ["Would you rather?", "15 questions"], sourceNote: "Word session plan supplied; no PowerPoint in the source pack." },
  { session: "06", title: "Maintaining and ending a conversation", focus: "Sustain a reciprocal exchange and close it appropriately.", activities: ["Follow-up questions", "Closing role-play"], deck: { slug: "maintaining-and-ending-a-conversation", slides: 30 } },
  { session: "07", title: "Teamwork skills", focus: "Collaborate, delegate and solve problems toward a shared goal.", activities: ["Stable bridge", "Telephone game"], deck: { slug: "teamwork-skills", slides: 16 } },
  { session: "08", title: "Conflict resolution", focus: "Respond calmly, describe facts and work toward a shared solution.", activities: ["I statements", "Scenario role-play"], deck: { slug: "conflict-resolution", slides: 22 } },
] as const;

const resourceAreas = [
  { id: "empowerment", title: "Empowerment", icon: Sparkles },
  { id: "vocational", title: "VT", icon: ClipboardCheck },
  { id: "job-support", title: "Job Support", icon: BriefcaseBusiness },
  { id: "clinical-rehab", title: "Clinical Rehabilitation Programme", icon: UsersRound },
] as const;
type ResourceAreaId = (typeof resourceAreas)[number]["id"];

const manuals = [
  { area: "empowerment", title: "Culinary programme manual", detail: "Full session sequence and activity material", href: "/manuals/culinary-programme-manual.pdf" },
  { area: "vocational", title: "F&B assessment manual", detail: "Therapist instructions for the food and beverage work sample", href: "/manuals/food-beverage-assessment-manual.pdf" },
  { area: "vocational", title: "Retail assessment manual", detail: "Therapist instructions for the retail vocational assessment", href: "/manuals/retail-assessment-manual.pdf" },
  { area: "vocational", title: "Receptionist assessment manual", detail: "Therapist instructions for the receptionist vocational assessment", href: "/manuals/receptionist-assessment-manual.pdf" },
  { area: "vocational", title: "Cleaning assessment manual", detail: "Therapist instructions for the cleaning vocational assessment", href: "/manuals/cleaning-assessment-manual.pdf" },
] as const;

function SourceGap({ children }: { children: React.ReactNode }) { return <p className="resource-source-gap">{children}</p>; }

function ManualLibrary({ area }: { area: ResourceAreaId }) {
  const selected = manuals.filter((manual) => manual.area === area);
  if (!selected.length) return null;
  return <section className="manual-library embedded" aria-label="Source manuals for this programme">
    <div className="manual-library-heading"><div><p className="eyebrow">Source manuals</p><h2>Browse the original resources</h2></div><p>Opening a manual does not add it to your Mindmap or companion memory.</p></div>
    <div className="manual-card-grid">{selected.map((manual) => <a href={manual.href} target="_blank" rel="noreferrer" key={manual.href}><span><FileText size={18} /></span><div><strong>{manual.title}</strong><small>{manual.detail}</small></div><ExternalLink size={14} /></a>)}</div>
  </section>;
}

function ProgrammeHeading({ icon: Icon, eyebrow, title }: { icon: typeof Sparkles; eyebrow: string; title: string }) {
  return <div className="resource-area-heading"><span><Icon size={20} /></span><div><p>{eyebrow}</p><h2>{title}</h2></div></div>;
}

export default function ResourcesPage() {
  const [activeArea, setActiveArea] = useState<ResourceAreaId>("empowerment");
  useEffect(() => {
    function syncAreaFromHash() {
      const requestedArea = window.location.hash.slice(1) as ResourceAreaId;
      if (resourceAreas.some((area) => area.id === requestedArea)) setActiveArea(requestedArea);
    }
    const initialSync = window.setTimeout(syncAreaFromHash, 0);
    window.addEventListener("hashchange", syncAreaFromHash);
    return () => {
      window.clearTimeout(initialSync);
      window.removeEventListener("hashchange", syncAreaFromHash);
    };
  }, []);
  function selectArea(id: ResourceAreaId) {
    setActiveArea(id);
    window.history.replaceState(null, "", `#${id}`);
  }
  return <section className="octave-resources-page">
    <header className="resources-hero resources-hero-simple"><div><p className="eyebrow">OcTAVE programme reference</p><h1>IMH Resources</h1><p>Select one programme area to view its outline, planners and relevant manuals.</p></div></header>

    <nav className="resource-jump-nav resource-tabs" aria-label="Programme areas" role="tablist">
      {resourceAreas.map(({ id, title, icon: Icon }, index) => <button type="button" role="tab" aria-selected={activeArea === id} aria-controls={`resource-panel-${id}`} data-selected={activeArea === id ? "true" : "false"} className={activeArea === id ? "active" : ""} onClick={() => selectArea(id)} key={id}><span>{String(index + 1).padStart(2, "0")}</span><Icon size={19} /><strong>{title}</strong></button>)}
    </nav>

    <div className="resource-area-list tabbed">
      {activeArea === "empowerment" ? <article className="resource-area" id="resource-panel-empowerment" role="tabpanel">
        <div className="resource-area-number">01</div><div className="resource-area-content">
          <ProgrammeHeading icon={Sparkles} eyebrow="Programme outline" title="Empowerment" />
          <div className="programme-outline"><h3>Items named in the current source</h3><ul><li>Empowerment programme</li><li>Routine-building leisure activities</li></ul></div>
          <section className="resource-subsection"><div className="resource-subsection-heading"><CalendarDays size={18} /><div><h3>Culinary programme</h3><p>2024 edition · nine-session sequence including orientation</p></div></div>
            <div className="session-table-wrap"><table className="session-table"><thead><tr><th>Session</th><th>Topic</th><th>Recipe or activity</th></tr></thead><tbody>{culinarySessions.map(([session, topic, recipe]) => <tr key={session}><td>{session}</td><td>{topic}</td><td>{recipe}</td></tr>)}</tbody></table></div>
          </section>
          <ManualLibrary area="empowerment" />
        </div>
      </article> : null}

      {activeArea === "vocational" ? <article className="resource-area" id="resource-panel-vocational" role="tabpanel">
        <div className="resource-area-number">02</div><div className="resource-area-content">
          <ProgrammeHeading icon={ClipboardCheck} eyebrow="Assessment planners" title="Vocational training and assessment" />
          <section className="resource-subsection"><div className="resource-subsection-heading"><BookOpenCheck size={18} /><div><h3>Vocational intake assessments</h3><p>Therapist-administered work-sample planners</p></div></div>
            <div className="assessment-planner-grid">{assessmentPlanners.map((planner) => <article key={planner.title}><h4>{planner.title}</h4><p><strong>Venue</strong>{planner.venue}</p><p><strong>Timing</strong>{planner.timing}</p><h5>Task sequence</h5><ol>{planner.tasks.map((task) => <li key={task}>{task}</li>)}</ol></article>)}</div>
          </section>
          <ManualLibrary area="vocational" />
        </div>
      </article> : null}

      {activeArea === "job-support" ? <article className="resource-area" id="resource-panel-job-support" role="tabpanel">
        <div className="resource-area-number">03</div><div className="resource-area-content"><ProgrammeHeading icon={BriefcaseBusiness} eyebrow="Programme outline" title="Job Support" /><div className="programme-outline"><h3>Items named in the current source</h3><ol><li>Tiered vocational training</li><li>Job support</li><li>Job placement</li></ol></div><SourceGap>A job-support session planner, placement pathway and follow-up schedule were not included in the current source pack.</SourceGap></div>
      </article> : null}

      {activeArea === "clinical-rehab" ? <article className="resource-area" id="resource-panel-clinical-rehab" role="tabpanel">
        <div className="resource-area-number">04</div><div className="resource-area-content"><ProgrammeHeading icon={UsersRound} eyebrow="Programme outline" title="Clinical Rehabilitation Programme" />
          <section className="resource-subsection team-building-programme">
            <div className="resource-subsection-heading"><BookOpenCheck size={18} /><div><h3>Team Building Programme</h3><p>Eight-session sequence · communication, collaboration and conflict resolution</p></div></div>
            <div className="team-building-intro"><p>The programme moves from noticing social cues to starting, sustaining and ending conversations, then applies those skills in teamwork and conflict resolution.</p><span>Available to the learning companion as an approved IMH resource.</span></div>
            <div className="team-building-session-grid">{teamBuildingSessions.map((item) => <article key={item.session}>
              <div className="team-building-session-number">Session {item.session}</div><h4>{item.title}</h4><p>{item.focus}</p>
              <ul>{item.activities.map((activity) => <li key={activity}>{activity}</li>)}</ul>
              {"deck" in item ? <div className="team-building-deck">
                <details><summary><Presentation size={15} /><span>View presentation</span><small>{item.deck.slides} slides</small></summary>
                  <div className="team-building-deck-viewer"><iframe src={`/team-building/${item.deck.slug}.pdf#view=FitH&toolbar=1`} title={`${item.title} presentation preview`} loading="lazy" /><a href={`/team-building/${item.deck.slug}.pdf`} target="_blank" rel="noreferrer">Open preview in a new tab<ExternalLink size={13} /></a></div>
                </details>
                <a className="team-building-download" href={`/team-building/${item.deck.slug}.pptx`} download><Download size={14} />Download PowerPoint</a>
              </div> : <p className="team-building-source-note"><FileText size={13} />{item.sourceNote}</p>}
            </article>)}</div>
            <div className="team-building-flow" aria-label="Shared facilitation pattern"><strong>Shared facilitation pattern</strong><ol><li>Set objectives and ground rules</li><li>Warm-up or demonstration</li><li>Teach and model strategies</li><li>Practise through group activity or role-play</li><li>Reflect and plan the next attempt</li></ol></div>
          </section>
          <div className="clinical-programme-grid"><article><h3>Stress management group</h3><SourceGap>Detailed outline and session planner not available.</SourceGap></article><article><h3>Cognitive remediation training (CRT)</h3><p className="programme-list-label">Activities named in the current source</p><ul><li>Jessica&apos;s Cupcake</li><li>Diner Dash</li><li>HappyNeuron</li><li>Lumosity</li><li>Thinking Things</li><li>BrainHQ</li></ul><SourceGap>Detailed outline and session planner not available.</SourceGap></article></div>
        </div>
      </article> : null}
    </div>

    <footer className="resources-reflection"><div><strong>Finished reviewing the programme?</strong><p>Use the companion to reflect on what you understood and explain your reasoning.</p></div><a className="resource-ask-link" href="/companion">Reflect with the bot<ArrowRight size={15} /></a></footer>
  </section>;
}
