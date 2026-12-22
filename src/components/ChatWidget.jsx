import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { askChatbot, getChatbotCredits } from "../services/api";
import "../styles/chatwidget.css";

/* ============================================================
   FAB icon (animated robot) — unchanged
   ============================================================ */
const botCss = `
.chat-fab:has(.hr-bot) { width:72px; height:72px; padding:0; border:0; background:transparent; box-shadow:none; overflow:visible; }
.hr-bot { overflow:visible; filter:drop-shadow(0 8px 14px rgba(76,29,149,.45)); transition:transform .25s cubic-bezier(.3,1.8,.5,1); }
.hr-bot * { transform-box:fill-box; transform-origin:center; }
.hr-ring { animation:hr-spin 4s linear infinite; }
.hr-float { animation:hr-float 3s ease-in-out infinite; }
.hr-antenna { transform-origin:bottom; animation:hr-wiggle 3s ease-in-out infinite; }
.hr-eye { animation:hr-blink 4s infinite; }
.hr-happy, .hr-hello { opacity:0; transition:opacity .15s; }
.hr-hello { transform:translateX(8px); transition:.25s; }
.chat-fab:hover .hr-bot, .chat-fab:focus-visible .hr-bot { transform:scale(1.12) rotate(-6deg); }
.chat-fab:hover .hr-happy, .chat-fab:focus-visible .hr-happy,
.chat-fab:hover .hr-hello, .chat-fab:focus-visible .hr-hello { opacity:1; transform:none; }
.chat-fab:hover .hr-open, .chat-fab:focus-visible .hr-open { opacity:0; }
.chat-fab:active .hr-bot { transform:scale(.9); }
@keyframes hr-spin { to { transform:rotate(360deg); } }
@keyframes hr-float { 50% { transform:translateY(-2.5px); } }
@keyframes hr-wiggle { 0%,70%,100% { transform:rotate(0); } 76% { transform:rotate(18deg); } 84% { transform:rotate(-14deg); } 92% { transform:rotate(7deg); } }
@keyframes hr-blink { 0%,92%,100% { transform:scaleY(1); } 95% { transform:scaleY(.1); } }
@media (prefers-reduced-motion:reduce) { .hr-bot, .hr-bot * { animation:none !important; transition:none !important; } }
`;

function ChatIcon() {
    const svgRef = useRef(null);
    const pupilsRef = useRef(null);

    useEffect(() => {
        const look = (e) => {
            if (!svgRef.current || !pupilsRef.current) return;
            const box = svgRef.current.getBoundingClientRect();
            const dx = e.clientX - (box.left + box.width / 2);
            const dy = e.clientY - (box.top + box.height / 2);
            const dist = Math.hypot(dx, dy) || 1;
            const reach = Math.min(dist / 60, 1) * 2.5;
            pupilsRef.current.setAttribute(
                "transform",
                `translate(${(dx / dist) * reach} ${(dy / dist) * reach})`
            );
        };
        window.addEventListener("pointermove", look);
        return () => window.removeEventListener("pointermove", look);
    }, []);

    return (
        <>
            <style>{botCss}</style>
            <svg ref={svgRef} className="hr-bot" viewBox="0 0 80 80" width="72" height="72" aria-hidden="true">
                <defs>
                    <linearGradient id="hrShell" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#22d3ee" />
                        <stop offset=".5" stopColor="#6366f1" />
                        <stop offset="1" stopColor="#d946ef" />
                    </linearGradient>
                </defs>
                <circle className="hr-ring" cx="40" cy="40" r="38" fill="none" stroke="url(#hrShell)"
                        strokeWidth="3" strokeLinecap="round" strokeDasharray="70 49" />
                <circle cx="40" cy="40" r="33" fill="url(#hrShell)" />
                <g className="hr-float">
                    <g className="hr-antenna">
                        <path d="M40 25V15" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
                        <circle cx="40" cy="13" r="4" fill="#fde047" />
                    </g>
                    <rect x="12" y="36" width="8" height="16" rx="4" fill="#e0e7ff" />
                    <rect x="60" y="36" width="8" height="16" rx="4" fill="#e0e7ff" />
                    <rect x="17" y="24" width="46" height="40" rx="18" fill="#fff" />
                    <rect x="22" y="31" width="36" height="26" rx="12" fill="#1e1b4b" />
                    <g className="hr-open">
                        <g ref={pupilsRef}>
                            <rect className="hr-eye" x="29" y="37" width="7" height="10" rx="3.5" fill="#67e8f9" />
                            <rect className="hr-eye" x="44" y="37" width="7" height="10" rx="3.5" fill="#67e8f9" />
                        </g>
                        <path d="M36 51q4 3 8 0" fill="none" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round" />
                    </g>
                    <g className="hr-happy" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round">
                        <path d="M28 43q4.5-7 9 0M43 43q4.5-7 9 0" />
                        <path d="M34 49q6 7 12 0" />
                    </g>
                </g>
                <g className="hr-hello">
                    <path d="M-30 20h26a10 10 0 0 1 10 10 10 10 0 0 1-10 10h-26a10 10 0 0 1 0-20z" fill="#1e1b4b" />
                    <text x="-17" y="34.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Hi! 👋</text>
                </g>
            </svg>
        </>
    );
}

function HeaderIcon() {
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none"
             stroke="currentColor" strokeWidth="2"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            <line x1="8" y1="10" x2="8" y2="10" />
            <line x1="12" y1="10" x2="12" y2="10" />
            <line x1="16" y1="10" x2="16" y2="10" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none"
             stroke="currentColor" strokeWidth="2"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    );
}

function SendIcon() {
    return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none"
             stroke="currentColor" strokeWidth="2"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
    );
}

/* ---- Link rendering for bot messages: [text](/path) ---- */
const MD_LINK_RE = /\[([^\]]+)\]\(\s*(\/[^)\s]+)\s*\)/g;

function normalizePath(rawPath) {
    let path = rawPath;
    if (/^https?:\/\//i.test(path)) {
        try {
            path = new URL(path).pathname;
        } catch {
            // keep as-is
        }
    }
    return path;
}

function renderMessage(text, onNavigate) {
    if (!text || typeof text !== "string") return text;

    const parts = [];
    let lastIndex = 0;
    let match;
    MD_LINK_RE.lastIndex = 0;

    while ((match = MD_LINK_RE.exec(text)) !== null) {
        if (match.index > lastIndex) {
            parts.push(text.slice(lastIndex, match.index));
        }

        const label = match[1];
        const path = normalizePath(match[2]);

        parts.push(
            <a
                key={`link-${match.index}`}
                href={path}
                className="chat-link"
                onClick={(e) => {
                    e.preventDefault();
                    onNavigate(path);
                }}
            >
                {label}
            </a>
        );

        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
}

const MAX_HISTORY = 10;
const MAX_QUESTION_LENGTH = 1000;

const getOrgName = () => {
    try {
        return (localStorage.getItem("orgName") || "").trim();
    } catch {
        return "";
    }
};

const buildGreeting = () => {
    const orgName = getOrgName();
    return orgName
        ? `Hi! I'm the HRStack Assistant for ${orgName}. Ask me about attendance, salary, invitations, or other HRStack features.`
        : "Hi! I'm the HRStack Assistant. Ask me about attendance, salary, invitations, or other HRStack features.";
};

const getErrorMessage = (error, fallback) => {
    const data = error?.response?.data;
    return (
        data?.error ||
        data?.message ||
        (typeof data === "string" ? data : null) ||
        fallback
    );
};

const formatCountdown = (totalSeconds) => {
    if (totalSeconds <= 0) return "00:00";
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

const formatResetTime = (resetsAt) => {
    if (!resetsAt) return "";
    try {
        return new Date(resetsAt).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit"
        });
    } catch {
        return "";
    }
};

function ChatWidget() {
    const location = useLocation();
    const navigate = useNavigate();

    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: "model", content: buildGreeting() }
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [credits, setCredits] = useState(null);
    const [resetsAt, setResetsAt] = useState(0);
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [maxCredits, setMaxCredits] = useState(5);
    const [copiedIndex, setCopiedIndex] = useState(-1);
    const [supportMode, setSupportMode] = useState(false);

    const listRef = useRef(null);
    const inputRef = useRef(null);

    // Read the supportIntent flag from localStorage (set by the Support page
    // "Open form in new tab" button). Persists until the user turns it off.
    useEffect(() => {
        const update = () => {
            try {
                setSupportMode(localStorage.getItem("supportIntent") === "true");
            } catch {
                setSupportMode(false);
            }
        };
        update();
        window.addEventListener("storage", update);
        return () => window.removeEventListener("storage", update);
    }, [open]);

    useEffect(() => {
        let active = true;
        getChatbotCredits()
            .then(({ data }) => {
                if (!active) return;
                if (typeof data?.remainingCredits === "number") setCredits(data.remainingCredits);
                if (typeof data?.resetsAt === "number") setResetsAt(data.resetsAt);
                if (typeof data?.maxCredits === "number") setMaxCredits(data.maxCredits);
            })
            .catch(() => {});
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (credits !== 0 || !resetsAt) {
            setSecondsLeft(0);
            return;
        }

        const tick = () => {
            const remaining = Math.max(0, Math.round((resetsAt - Date.now()) / 1000));
            setSecondsLeft(remaining);

            if (remaining === 0) {
                getChatbotCredits()
                    .then(({ data }) => {
                        if (typeof data?.remainingCredits === "number") setCredits(data.remainingCredits);
                        if (typeof data?.resetsAt === "number") setResetsAt(data.resetsAt);
                    })
                    .catch(() => {});
                setError("");
            }
        };

        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [credits, resetsAt]);

    useEffect(() => {
        if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight;
        }
    }, [messages, open, loading]);

    useEffect(() => {
        if (open && inputRef.current) {
            inputRef.current.focus();
        }
    }, [open]);

    const handleLinkClick = (path) => {
        setOpen(false);
        navigate(path);
    };

    const handleCopyTemplate = (template, index) => {
        if (!template) return;
        const done = () => {
            setCopiedIndex(index);
            setTimeout(() => setCopiedIndex(-1), 2000);
        };
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(template).then(done).catch(done);
        } else {
            const ta = document.createElement("textarea");
            ta.value = template;
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand("copy"); } catch { /* ignore */ }
            document.body.removeChild(ta);
            done();
        }
    };

    const turnOffSupportMode = () => {
        try { localStorage.removeItem("supportIntent"); } catch { /* ignore */ }
        setSupportMode(false);
    };

    const creditsExhausted = credits === 0;

    const send = async () => {
        const question = input.trim();
        if (!question || loading || creditsExhausted) return;

        setError("");
        setInput("");

        const history = messages
            .slice(1)
            .slice(-MAX_HISTORY)
            .map((m) => ({ role: m.role, content: m.content }));

        // TASK 086 — read support intent flag set by the Support page.
        // The flag is NOT cleared after each message — it stays on until the
        // user clicks "Turn off" on the banner. This lets the user draft
        // multiple ticket templates in one session.
        const supportIntent = localStorage.getItem("supportIntent") === "true";

        setMessages((prev) => [...prev, { role: "user", content: question }]);
        setLoading(true);

        try {
            const { data } = await askChatbot(
                question,
                history,
                location.pathname,
                supportIntent
            );

            if (typeof data?.remainingCredits === "number") setCredits(data.remainingCredits);
            if (typeof data?.resetsAt === "number") setResetsAt(data.resetsAt);

            setMessages((prev) => [
                ...prev,
                {
                    role: "model",
                    content: data.answer,
                    relevant: data.relevant,
                    template: data.template || null
                }
            ]);
        } catch (err) {
            console.error("Chatbot error:", err);
            const status = err?.response?.status;
            if (status === 400) {
                setCredits(0);
                getChatbotCredits()
                    .then(({ data }) => {
                        if (typeof data?.resetsAt === "number") setResetsAt(data.resetsAt);
                    })
                    .catch(() => {});
            }
            setError(getErrorMessage(err, "Unable to reach the assistant. Please try again."));
        } finally {
            setLoading(false);
        }
    };

    const onKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
        }
    };

    const token = localStorage.getItem("token");
    if (!token) return null;

    const countdown = formatCountdown(secondsLeft);
    const resetTimeLabel = formatResetTime(resetsAt);

    const placeholder = creditsExhausted
        ? `No credits left — resets in ${countdown}`
        : supportMode
            ? "Describe your issue — I'll draft a ticket..."
            : "Ask a question about HRStack...";

    const creditsTooltip = creditsExhausted && resetTimeLabel
        ? `${maxCredits} messages per hour. Resets at ${resetTimeLabel}.`
        : `${maxCredits} messages per hour.`;

    return (
        <div className="chat-widget">
            {open && (
                <section className="chat-panel" role="dialog" aria-label="HRStack assistant">
                    <header className="chat-panel-header">
                        <div className="chat-panel-title">
                            <span className="chat-panel-title-icon"><HeaderIcon /></span>
                            <div>
                                <strong>HRStack Assistant</strong>
                                <span className="chat-panel-subtitle">Ask about HRStack features</span>
                            </div>
                        </div>
                        <div className="chat-panel-header-right">
                            {credits !== null && (
                                <span
                                    className={`chat-credits ${credits === 0 ? "chat-credits-empty" : ""}`}
                                    title={creditsTooltip}
                                >
                                    {credits === 0
                                        ? `0 credits · ${countdown}`
                                        : `${credits} ${credits === 1 ? "credit" : "credits"}`}
                                </span>
                            )}
                            <button
                                type="button"
                                className="chat-icon-btn"
                                onClick={() => setOpen(false)}
                                aria-label="Close chat"
                            >
                                <CloseIcon />
                            </button>
                        </div>
                    </header>

                    {supportMode && (
                        <div className="chat-support-banner" role="status">
                            <span className="chat-support-banner-text">
                                Support mode ON — your messages will be drafted as ticket templates.
                            </span>
                            <button
                                type="button"
                                className="chat-support-banner-off"
                                onClick={turnOffSupportMode}
                            >
                                Turn off
                            </button>
                        </div>
                    )}

                    <div className="chat-messages" ref={listRef}>
                        {messages.map((m, i) => (
                            <div key={i} className="chat-message-block">
                                <div
                                    className={`chat-bubble chat-bubble-${m.role === "user" ? "user" : "bot"}`}
                                >
                                    {m.role === "model"
                                        ? renderMessage(m.content, handleLinkClick)
                                        : m.content}
                                </div>

                                {m.template && (
                                    <div className="chat-template">
                                        <pre className="chat-template-pre">{m.template}</pre>
                                        <button
                                            type="button"
                                            className="chat-copy-btn"
                                            onClick={() => handleCopyTemplate(m.template, i)}
                                        >
                                            {copiedIndex === i ? "Copied!" : "Copy"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && (
                            <div className="chat-bubble chat-bubble-bot chat-typing" aria-live="polite">
                                <span></span><span></span><span></span>
                            </div>
                        )}

                        {error && (
                            <div className="chat-error" role="alert">
                                {error}
                            </div>
                        )}
                    </div>

                    <form
                        className="chat-input-row"
                        onSubmit={(e) => { e.preventDefault(); send(); }}
                    >
                        <input
                            ref={inputRef}
                            type="text"
                            className="chat-input"
                            placeholder={placeholder}
                            value={input}
                            maxLength={MAX_QUESTION_LENGTH}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={onKeyDown}
                            disabled={loading || creditsExhausted}
                            aria-label="Chat question"
                        />
                        <button
                            type="submit"
                            className="chat-send-btn"
                            disabled={loading || !input.trim() || creditsExhausted}
                            aria-label="Send question"
                        >
                            <SendIcon />
                        </button>
                    </form>
                </section>
            )}

            <button
                type="button"
                className="chat-fab"
                onClick={() => setOpen((v) => !v)}
                aria-label={open ? "Close assistant" : "Open assistant"}
                aria-expanded={open}
            >
                {open ? <CloseIcon /> : <ChatIcon />}
            </button>
        </div>
    );
}

export default ChatWidget;