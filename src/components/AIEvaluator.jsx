import React, { useState, useEffect, useMemo } from 'react';
import { 
    Shield, Sparkles, X, Award, AlertCircle, CheckCircle2, 
    XCircle, AlertTriangle, HelpCircle, Loader2, History, 
    RefreshCw, Code, BookOpen, Clock, FileText, ChevronRight
} from 'lucide-react';
import { ai, db } from '../lib/firebase';
import { getGenerativeModel } from 'firebase/ai';
import { ref, push, set, onValue } from 'firebase/database';
import { useAuth } from '../context/AuthContext';

const AIEvaluator = ({ code: initialCode, onClose }) => {
    const { user } = useAuth();
    const [code, setCode] = useState(initialCode || '');
    const [evaluation, setEvaluation] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [history, setHistory] = useState([]);
    const [selectedHistoryId, setSelectedHistoryId] = useState(null);

    // Sync from editor if code changes initial values
    useEffect(() => {
        if (initialCode && !code) {
            setCode(initialCode);
        }
    }, [initialCode]);

    // Load History from Firebase
    useEffect(() => {
        if (!user) return;

        const historyRef = ref(db, `users/${user.uid}/ai_evaluations`);
        const unsubscribe = onValue(historyRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const list = Object.keys(data).map(key => ({
                    id: key,
                    ...data[key]
                })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                setHistory(list);
            } else {
                setHistory([]);
            }
        });

        return () => unsubscribe();
    }, [user]);

    const handleSyncFromEditor = () => {
        setCode(initialCode || '');
        alert("Synced code successfully from main editor!");
    };

    const evaluateCode = async () => {
        if (!code || !code.trim()) {
            setError("Please write or paste some Python code in the panel before auditing.");
            return;
        }

        setIsLoading(true);
        setError(null);
        setEvaluation(null);
        setSelectedHistoryId(null);

        try {
            let rawText = "";
            const modelsToTry = ["gemini-3-flash-preview", "gemini-2.0-flash", "gemini-2.0-pro-exp-02-05", "gemini-1.5-flash", "gemini-1.5-pro"];

            const prompt = `
You are an expert CBSE Class 12 Computer Science Board Examiner evaluating a student's Python code submission.
Evaluate the code against standard CBSE marking guidelines and return a RAW JSON OBJECT ONLY (no markdown backticks, no wrap text, just the raw JSON structure). 

The JSON object must have this exact structure:
{
  "score": 4.5,
  "summary": "A brief overview summary of the student's submission.",
  "rubrics": {
    "syntax": { "status": "Pass/Partial/Fail", "details": "Feedback on syntax correctness." },
    "naming": { "status": "Pass/Partial/Fail", "details": "Feedback on variable/function naming consistency." },
    "comments": { "status": "Pass/Partial/Fail", "details": "Feedback on inline comments and code documentation (very important for CBSE!)." },
    "resilience": { "status": "Pass/Partial/Fail", "details": "Feedback on edge cases, structures, or error handling (e.g. try-except in file operations)." }
  },
  "suggestions": [
    "Detailed recommendation 1 for CBSE board exam perfection.",
    "Detailed recommendation 2...",
    "Detailed recommendation 3..."
  ]
}

Student Code:
\`\`\`python
${code}
\`\`\`
`;

            try {
                // Try Firebase AI SDK first
                let result = null;
                let lastError = null;

                for (const modelName of modelsToTry) {
                    try {
                        const model = getGenerativeModel(ai, { model: modelName });
                        result = await model.generateContent(prompt);
                        if (result) break;
                    } catch (e) {
                        lastError = e;
                        console.warn(`Model ${modelName} failed inside Firebase AI, trying next...`, e);
                    }
                }

                if (result) {
                    rawText = result.response.text().trim();
                } else {
                    throw lastError || new Error("All Firebase AI SDK models failed.");
                }
            } catch (sdkError) {
                console.warn("Firebase Vertex AI SDK failed. Falling back to direct Gemini API call...", sdkError);
                
                // Direct fetch fallback using the firebase config api key
                const apiKey = "AIzaSyAj_B_QgC_ZRs7hbRMfVWVYKGJKF_rNtaI";
                const directModels = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.0-flash"];
                let directSuccess = false;
                let lastFetchError = null;

                for (const modelName of directModels) {
                    try {
                        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
                        const response = await fetch(url, {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                contents: [
                                    {
                                        parts: [
                                            {
                                                text: prompt
                                            }
                                        ]
                                    }
                                ]
                            })
                        });

                        if (!response.ok) {
                            const errData = await response.json().catch(() => ({}));
                            throw new Error(errData?.error?.message || `HTTP error ${response.status}`);
                        }

                        const data = await response.json();
                        rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
                        if (rawText) {
                            directSuccess = true;
                            break;
                        }
                    } catch (fetchErr) {
                        lastFetchError = fetchErr;
                        console.warn(`Direct fetch for model ${modelName} failed:`, fetchErr);
                    }
                }

                if (!directSuccess) {
                    throw new Error(`AI initialization failed. Firebase Vertex AI API is not enabled in your project, and fallback direct API call failed with: ${lastFetchError?.message || 'Unknown network error'}`);
                }
            }
            
            // Bulletproof JSON block cleaner & extractor
            let cleanJson = rawText;
            const jsonBlockRegex = /```json\s*([\s\S]*?)\s*```/;
            const match = rawText.match(jsonBlockRegex);
            if (match) {
                cleanJson = match[1].trim();
            } else if (cleanJson.startsWith("```")) {
                cleanJson = cleanJson.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
            } else {
                // Find outer boundaries of json object
                const firstBrace = rawText.indexOf('{');
                const lastBrace = rawText.lastIndexOf('}');
                if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
                    cleanJson = rawText.slice(firstBrace, lastBrace + 1).trim();
                }
            }

            const parsed = JSON.parse(cleanJson);
            
            if (!parsed || typeof parsed !== 'object') {
                throw new Error("Invalid response format received from AI.");
            }
            
            // Schema normalization & fallbacks to prevent runtime crashes
            parsed.score = typeof parsed.score === 'number' ? parsed.score : 0;
            parsed.summary = parsed.summary || "Evaluation completed.";
            parsed.rubrics = parsed.rubrics || {};
            parsed.rubrics.syntax = parsed.rubrics.syntax || { status: "N/A", details: "No details provided." };
            parsed.rubrics.naming = parsed.rubrics.naming || { status: "N/A", details: "No details provided." };
            parsed.rubrics.comments = parsed.rubrics.comments || { status: "N/A", details: "No details provided." };
            parsed.rubrics.resilience = parsed.rubrics.resilience || { status: "N/A", details: "No details provided." };
            parsed.suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];

            setEvaluation(parsed);

            // Save to Firebase RTDB History if user is logged in
            if (user) {
                const evaluationsRef = ref(db, `users/${user.uid}/ai_evaluations`);
                const newEvalRef = push(evaluationsRef);
                await set(newEvalRef, {
                    code: code,
                    score: Number(parsed.score) || 0,
                    summary: parsed.summary,
                    rubrics: parsed.rubrics,
                    suggestions: parsed.suggestions,
                    timestamp: new Date().toISOString()
                });
            }
        } catch (err) {
            console.error("AI Evaluation failed:", err);
            setError(`AI Evaluation failed: ${err.message || err.toString()}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSelectHistory = (item) => {
        setSelectedHistoryId(item.id);
        setCode(item.code || '');
        setEvaluation({
            score: item.score,
            summary: item.summary,
            rubrics: item.rubrics,
            suggestions: item.suggestions
        });
        setError(null);
    };

    const getStatusIcon = (status) => {
        switch (status?.toLowerCase()) {
            case 'pass':
                return <CheckCircle2 size={16} color="#10b981" />;
            case 'partial':
                return <AlertTriangle size={16} color="#f59e0b" />;
            case 'fail':
                return <XCircle size={16} color="#f43f5e" />;
            default:
                return <HelpCircle size={16} color="var(--text-muted)" />;
        }
    };

    const getScoreColor = (score) => {
        if (score >= 4.5) return '#10b981';
        if (score >= 3.5) return '#fbbf24';
        return '#f43f5e';
    };

    return (
        <div style={styles.container} className="fadeIn">
            <style>{`
                .glass-panel {
                    background: var(--bg-secondary);
                    border: 1px solid var(--border-color);
                    border-radius: 16px;
                }
                .history-item {
                    transition: all 0.2s ease;
                }
                .history-item:hover {
                    background: var(--bg-hover) !important;
                    border-color: var(--color-primary) !important;
                }
                .history-item.active {
                    background: rgba(59, 130, 246, 0.08) !important;
                    border-color: var(--color-primary) !important;
                }
                .code-textarea {
                    width: 100%;
                    height: 100%;
                    background: #09090b;
                    border: 1px solid var(--border-color);
                    border-radius: 12px;
                    color: #fbbf24;
                    font-family: var(--font-mono);
                    font-size: 13.5px;
                    padding: 16px;
                    resize: none;
                    outline: none;
                    line-height: 1.5;
                    transition: border-color 0.2s;
                }
                .code-textarea:focus {
                    border-color: var(--color-primary);
                }
                .audit-btn {
                    background: var(--color-primary);
                    color: white;
                    border: none;
                    border-radius: 10px;
                    padding: 10px 20px;
                    font-size: 13.5px;
                    font-weight: 700;
                    cursor: pointer;
                    display: flex;
                    alignItems: center;
                    gap: 8px;
                    transition: all 0.2s;
                    box-shadow: 0 4px 12px var(--color-primary-glow);
                }
                .audit-btn:hover:not(:disabled) {
                    transform: translateY(-1px);
                    box-shadow: 0 6px 16px var(--color-primary-glow);
                }
                .audit-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
                .animate-spin {
                    animation: spin 1s linear infinite;
                }
            `}</style>

            {/* Header Banner */}
            <div style={styles.header}>
                <div style={styles.headerLeft}>
                    <div style={styles.titleIcon}>
                        <Shield size={20} color="var(--color-primary)" />
                    </div>
                    <div>
                        <h1 style={styles.title}>AI CBSE Board Evaluator</h1>
                        <p style={styles.subtitle}>Audit Python submissions against board marking rubrics</p>
                    </div>
                </div>
                <div style={styles.headerRight}>
                    <button style={styles.syncBtn} onClick={handleSyncFromEditor} title="Sync code from editor">
                        <RefreshCw size={14} /> Sync Code
                    </button>
                    <button style={styles.closeBtn} onClick={onClose}><ChevronRight size={24} /></button>
                </div>
            </div>

            <div style={styles.workspace}>
                {/* Left Side: Audit History List */}
                <div style={styles.sidebar}>
                    <div style={styles.sidebarHeader}>
                        <History size={16} color="var(--text-muted)" />
                        <h3 style={styles.sidebarTitle}>Past Evaluations</h3>
                    </div>
                    <div style={styles.historyList}>
                        {history.map(item => (
                            <div
                                key={item.id}
                                className={`history-item ${selectedHistoryId === item.id ? 'active' : ''}`}
                                style={{
                                    ...styles.historyCard,
                                    borderLeft: `3px solid ${getScoreColor(item.score)}`
                                }}
                                onClick={() => handleSelectHistory(item)}
                            >
                                <div style={styles.historyCardTop}>
                                    <span style={{ ...styles.historyScore, color: getScoreColor(item.score) }}>
                                        {item.score.toFixed(1)} / 5.0
                                    </span>
                                    <span style={styles.historyDate}>
                                        {new Date(item.timestamp).toLocaleDateString()}
                                    </span>
                                </div>
                                <p style={styles.historySummary}>
                                    {item.summary?.length > 70 ? `${item.summary.slice(0, 70)}...` : item.summary}
                                </p>
                            </div>
                        ))}
                        {history.length === 0 && (
                            <div style={styles.emptyHistory}>
                                <Clock size={28} style={{ opacity: 0.15, marginBottom: '8px' }} />
                                <p style={{ margin: 0 }}>No past audits yet.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Center Panel: Code Workspace */}
                <div style={styles.editorPanel}>
                    <div style={styles.panelHeader}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Code size={16} color="var(--color-primary)" />
                            <h3 style={styles.panelTitle}>Evaluate Python Code</h3>
                        </div>
                        <span style={styles.langLabel}>PYTHON (CBSE 12th)</span>
                    </div>
                    <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
                        <textarea
                            className="code-textarea"
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            placeholder="# Write or paste your Python code here, then click 'CBSE AI Audit'..."
                        />
                    </div>
                    <div style={styles.editorFooter}>
                        <button
                            className="audit-btn"
                            onClick={evaluateCode}
                            disabled={isLoading || !code.trim()}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    Auditing Rubrics...
                                </>
                            ) : (
                                <>
                                    <Sparkles size={16} />
                                    Run CBSE AI Audit
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Right Panel: Audit Report Dashboard */}
                <div style={styles.reportPanel}>
                    <div style={styles.panelHeader}>
                        <FileText size={16} color="var(--color-primary)" />
                        <h3 style={styles.panelTitle}>Examiner Report</h3>
                    </div>

                    <div style={styles.reportScroll}>
                        {isLoading ? (
                            <div style={styles.loaderState}>
                                <Loader2 size={48} className="animate-spin" color="var(--color-primary)" />
                                <h3 style={{ marginTop: '20px', fontSize: '16px' }}>Auditing Code Rubrics...</h3>
                                <p style={styles.loaderDetail}>
                                    Analyzing syntax checks, parameter ranges, naming conventions, docstrings, and boundary exceptions against CBSE standards.
                                </p>
                            </div>
                        ) : error ? (
                            <div style={styles.errorState}>
                                <AlertCircle size={40} color="#f43f5e" />
                                <h4 style={{ margin: '16px 0 8px 0', color: '#fff' }}>Audit Failed</h4>
                                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>{error}</p>
                            </div>
                        ) : evaluation ? (
                            <div style={styles.reportContent}>
                                {/* Score Badge Dashboard */}
                                <div style={styles.scoreBanner}>
                                    <div style={styles.scoreGauge}>
                                        <div style={{ ...styles.scoreGaugeCircle, borderColor: getScoreColor(evaluation.score) }}>
                                            <span style={{ fontSize: '32px', fontWeight: '900', color: getScoreColor(evaluation.score) }}>
                                                {evaluation.score}
                                            </span>
                                            <span style={{ fontSize: '12px', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', marginTop: '2px', paddingTop: '2px' }}>
                                                / 5.0
                                            </span>
                                        </div>
                                        <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: getScoreColor(evaluation.score), marginTop: '8px' }}>
                                            Score Grade
                                        </span>
                                    </div>
                                    <div style={styles.summaryBox}>
                                        <h4 style={styles.summaryTitle}>
                                            <Sparkles size={16} color="#fbbf24" /> Evaluation Summary
                                        </h4>
                                        <p style={styles.summaryText}>{evaluation.summary}</p>
                                    </div>
                                </div>

                                {/* Rubrics Breakdown Grid */}
                                <h4 style={styles.sectionTitle}>CBSE Marking Criteria</h4>
                                <div style={styles.rubricsGrid}>
                                    <div style={styles.rubricCard}>
                                        <div style={styles.rubricHeader}>
                                            <span style={styles.rubricLabel}>Syntax Accuracy</span>
                                            <div style={styles.statusBadge}>
                                                {getStatusIcon(evaluation.rubrics?.syntax?.status)}
                                                <span style={{ fontSize: '11px', fontWeight: '700' }}>{evaluation.rubrics?.syntax?.status}</span>
                                            </div>
                                        </div>
                                        <p style={styles.rubricDetail}>{evaluation.rubrics?.syntax?.details}</p>
                                    </div>

                                    <div style={styles.rubricCard}>
                                        <div style={styles.rubricHeader}>
                                            <span style={styles.rubricLabel}>Naming Conventions</span>
                                            <div style={styles.statusBadge}>
                                                {getStatusIcon(evaluation.rubrics?.naming?.status)}
                                                <span style={{ fontSize: '11px', fontWeight: '700' }}>{evaluation.rubrics?.naming?.status}</span>
                                            </div>
                                        </div>
                                        <p style={styles.rubricDetail}>{evaluation.rubrics?.naming?.details}</p>
                                    </div>

                                    <div style={styles.rubricCard}>
                                        <div style={styles.rubricHeader}>
                                            <span style={styles.rubricLabel}>Comments & Docs</span>
                                            <div style={styles.statusBadge}>
                                                {getStatusIcon(evaluation.rubrics?.comments?.status)}
                                                <span style={{ fontSize: '11px', fontWeight: '700' }}>{evaluation.rubrics?.comments?.status}</span>
                                            </div>
                                        </div>
                                        <p style={styles.rubricDetail}>{evaluation.rubrics?.comments?.details}</p>
                                    </div>

                                    <div style={styles.rubricCard}>
                                        <div style={styles.rubricHeader}>
                                            <span style={styles.rubricLabel}>Edge Resilience</span>
                                            <div style={styles.statusBadge}>
                                                {getStatusIcon(evaluation.rubrics?.resilience?.status)}
                                                <span style={{ fontSize: '11px', fontWeight: '700' }}>{evaluation.rubrics?.resilience?.status}</span>
                                            </div>
                                        </div>
                                        <p style={styles.rubricDetail}>{evaluation.rubrics?.resilience?.details}</p>
                                    </div>
                                </div>

                                {/* Examiner Tips Checklist */}
                                {evaluation.suggestions && evaluation.suggestions.length > 0 && (
                                    <div style={styles.suggestionsBox}>
                                        <h4 style={{ ...styles.sectionTitle, color: '#fbbf24', marginBottom: '12px' }}>
                                            🎯 Tips to secure full marks (CBSE board)
                                        </h4>
                                        <ul style={styles.suggestionsList}>
                                            {evaluation.suggestions.map((tip, idx) => (
                                                <li key={idx} style={styles.suggestionLi}>
                                                    <div style={styles.bulletDot} />
                                                    <span>{tip}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div style={styles.emptyState}>
                                <Award size={48} style={{ opacity: 0.15, marginBottom: '16px' }} />
                                <h3>Ready for CBSE Audit</h3>
                                <p style={{ margin: 0 }}>
                                    Write code in the center panel and click **Run CBSE AI Audit** to generate your board report card.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const styles = {
    container: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        overflow: 'hidden'
    },
    header: {
        padding: '16px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        flexShrink: 0
    },
    headerLeft: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
    },
    titleIcon: {
        width: '36px',
        height: '36px',
        borderRadius: '10px',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '1px solid var(--border-color)'
    },
    title: {
        margin: 0,
        fontSize: '18px',
        fontWeight: '700'
    },
    subtitle: {
        margin: '2px 0 0 0',
        fontSize: '12px',
        color: 'var(--text-muted)'
    },
    headerRight: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
    },
    syncBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        borderRadius: '8px',
        padding: '6px 12px',
        color: 'var(--text-secondary)',
        fontSize: '12px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.2s'
    },
    closeBtn: {
        background: 'none',
        border: 'none',
        color: 'var(--text-muted)',
        cursor: 'pointer',
        padding: '4px',
        display: 'flex'
    },
    workspace: {
        flex: 1,
        display: 'flex',
        overflow: 'hidden',
        minHeight: 0
    },
    sidebar: {
        width: '260px',
        borderRight: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-secondary)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0
    },
    sidebarHeader: {
        padding: '16px 20px',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    },
    sidebarTitle: {
        margin: 0,
        fontSize: '13px',
        fontWeight: '700',
        color: 'var(--text-primary)',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
    },
    historyList: {
        flex: 1,
        overflowY: 'auto',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
    },
    historyCard: {
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        borderRadius: '10px',
        padding: '12px',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
    },
    historyCardTop: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    historyScore: {
        fontSize: '12px',
        fontWeight: '800'
    },
    historyDate: {
        fontSize: '10px',
        color: 'var(--text-muted)'
    },
    historySummary: {
        margin: 0,
        fontSize: '11px',
        color: 'var(--text-secondary)',
        lineHeight: 1.4
    },
    emptyHistory: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
        fontSize: '12px',
        padding: '40px 0'
    },
    editorPanel: {
        flex: 1,
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-primary)',
        padding: '20px',
        gap: '12px',
        minWidth: 0
    },
    panelHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: '8px',
        borderBottom: '1px solid var(--border-color)',
        flexShrink: 0
    },
    panelTitle: {
        margin: 0,
        fontSize: '14px',
        fontWeight: '700',
        color: '#fff'
    },
    langLabel: {
        fontSize: '10px',
        fontWeight: '800',
        color: 'var(--color-primary)',
        letterSpacing: '0.5px'
    },
    editorFooter: {
        display: 'flex',
        justifyContent: 'flex-end',
        flexShrink: 0
    },
    reportPanel: {
        width: '450px',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-secondary)',
        padding: '20px',
        gap: '12px',
        flexShrink: 0
    },
    reportScroll: {
        flex: 1,
        overflowY: 'auto',
        minHeight: 0
    },
    loaderState: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '40px 20px',
        color: '#fff'
    },
    loaderDetail: {
        fontSize: '12px',
        color: 'var(--text-muted)',
        marginTop: '8px',
        maxWidth: '300px',
        lineHeight: 1.5
    },
    errorState: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
        textAlign: 'center'
    },
    emptyState: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
        textAlign: 'center',
        fontSize: '13px',
        padding: '40px 20px',
        lineHeight: 1.5
    },
    reportContent: {
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
    },
    scoreBanner: {
        display: 'flex',
        gap: '16px',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        borderRadius: '14px',
        padding: '16px',
        alignItems: 'center'
    },
    scoreGauge: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        minWidth: '80px'
    },
    scoreGaugeCircle: {
        width: '70px',
        height: '70px',
        borderRadius: '50%',
        border: '3px solid',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.15)'
    },
    summaryBox: {
        flex: 1
    },
    summaryTitle: {
        margin: '0 0 4px 0',
        fontSize: '13px',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        gap: '6px'
    },
    summaryText: {
        margin: 0,
        fontSize: '12px',
        lineHeight: 1.5,
        color: 'var(--text-secondary)'
    },
    sectionTitle: {
        margin: 0,
        fontSize: '12px',
        fontWeight: '800',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        color: 'var(--text-muted)'
    },
    rubricsGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '12px'
    },
    rubricCard: {
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        borderRadius: '10px',
        padding: '12px'
    },
    rubricHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '6px'
    },
    rubricLabel: {
        fontSize: '13px',
        fontWeight: '700',
        color: '#fff'
    },
    statusBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '4px'
    },
    rubricDetail: {
        margin: 0,
        fontSize: '11.5px',
        color: 'var(--text-secondary)',
        lineHeight: 1.4
    },
    suggestionsBox: {
        backgroundColor: 'rgba(251, 191, 36, 0.04)',
        border: '1px solid rgba(251, 191, 36, 0.15)',
        borderRadius: '14px',
        padding: '16px'
    },
    suggestionsList: {
        margin: 0,
        padding: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        listStyle: 'none'
    },
    suggestionLi: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '8px',
        fontSize: '12.5px',
        lineHeight: 1.4,
        color: 'var(--text-primary)'
    },
    bulletDot: {
        width: '5px',
        height: '5px',
        borderRadius: '50%',
        backgroundColor: '#fbbf24',
        marginTop: '6px',
        flexShrink: 0
    }
};

export default AIEvaluator;
