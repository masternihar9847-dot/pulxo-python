import React, { useState, useEffect, useRef } from 'react';
import {
    BookOpen, ShieldAlert, Sparkles, Copy, Play, Check, 
    RefreshCw, Database, Layers, ArrowRight, HelpCircle, 
    Award, CheckCircle2, AlertCircle, Info, ChevronRight, X
} from 'lucide-react';
import { db } from '../lib/firebase';
import { ref, set, get, update } from 'firebase/database';
import { useAuth } from '../context/AuthContext';
import sqlEngine from '../lib/sqlEngine';

// Predefined Mock Data for Cheat Sheets
const TEMPLATES = [
    {
        id: 'txt_read',
        category: 'File Handling (Text)',
        title: 'Read & Count Words in Text File',
        desc: 'Standard CBSE Board question to read lines, split words, and count occurrences of a specific word.',
        code: `def count_words(filename, target_word):
    count = 0
    try:
        with open(filename, 'r') as file:
            for line in file:
                words = line.split()
                for word in words:
                    # Clean punctuation and check case-insensitive match
                    cleaned = word.strip(".,!?;:()\\"'")
                    if cleaned.lower() == target_word.lower():
                        count += 1
    except FileNotFoundError:
        print("File not found.")
    return count

# Example Usage
# word_count = count_words("notes.txt", "computer")
# print("Occurrences:", word_count)
`
    },
    {
        id: 'bin_pickle',
        category: 'File Handling (Binary)',
        title: 'Binary File CRUD using Pickle',
        desc: 'Insert and search records (e.g., student details) using pickle serialize/deserialize. Highly tested in Section C.',
        code: `import pickle

def write_student_record(filename, roll, name, marks):
    record = {"roll_no": roll, "name": name, "marks": marks}
    with open(filename, "ab") as file:
        pickle.dump(record, file)
    print("Record written successfully!")

def search_student_record(filename, target_roll):
    try:
        with open(filename, "rb") as file:
            while True:
                try:
                    record = pickle.load(file)
                    if record["roll_no"] == target_roll:
                        return record
                except EOFError:
                    break
    except FileNotFoundError:
        print("File not found.")
    return None
`
    },
    {
        id: 'csv_handling',
        category: 'File Handling (CSV)',
        title: 'Read & Write to CSV File',
        desc: 'Standard CSV template using the built-in csv module to read records and filter criteria.',
        code: `import csv

def write_users_csv(filename, users):
    # users is list of lists, e.g. [[1, "Raj", 88], [2, "Simran", 95]]
    with open(filename, 'w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(["User ID", "Name", "Score"]) # Header
        writer.writerows(users)

def filter_users_csv(filename, min_score):
    try:
        with open(filename, 'r') as file:
            reader = csv.reader(file)
            header = next(reader) # Read header
            for row in reader:
                if int(row[2]) >= min_score:
                    print(f"Match: ID {row[0]}, Name: {row[1]}, Score: {row[2]}")
    except FileNotFoundError:
        print("File not found.")
`
    },
    {
        id: 'stack_lifo',
        category: 'Data Structures',
        title: 'CBSE Stack Implementation',
        desc: 'Stack LIFO operations using lists (Push & Pop). Always asked as a 3-mark program.',
        code: `def push_element(stack, item):
    stack.append(item)
    print(f"Pushed {item} to stack.")

def pop_element(stack):
    if len(stack) == 0:
        return "Underflow"
    popped = stack.pop()
    return popped

# Example Usage
my_stack = []
push_element(my_stack, 10)
push_element(my_stack, 20)
print("Popped:", pop_element(my_stack))
print("Stack State:", my_stack)
`
    },
    {
        id: 'db_conn',
        category: 'Database Connectivity',
        title: 'Python MySQL Connection',
        desc: 'Establish database connections, execute queries, and fetch results using mysql.connector.',
        code: `import mysql.connector

def fetch_top_students():
    try:
        # Establish connection
        conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="password",
            database="school_db"
        )
        cursor = conn.cursor()
        
        # Execute query
        cursor.execute("SELECT * FROM student WHERE marks >= 90")
        records = cursor.fetchall()
        
        for row in records:
            print("Roll:", row[0], "Name:", row[1], "Marks:", row[2])
            
        cursor.close()
        conn.close()
    except mysql.connector.Error as err:
        print("SQL Error:", err)
`
    }
];

// Predefined Bug Hunter Challenges
const BUG_CHALLENGES = [
    {
        id: 'bug_1',
        title: 'Pickle Loading Mode Error',
        difficulty: 'Easy',
        desc: 'The student wants to read and display binary records using pickle. However, running the code causes an error because the file is opened with the wrong mode. Fix it to read correctly!',
        buggyCode: `import pickle

def load_data(filename):
    # BUG: File is opened in normal read mode ('r'), which fails for binary pickle content
    with open(filename, 'r') as file:
        data = pickle.load(file)
        return data
`,
        solutionKeywords: ["'rb'", '"rb"'],
        help: "Remember, pickle files store binary data. Normal text read mode ('r') will throw a UnicodeDecodeError. Change it to binary read mode."
    },
    {
        id: 'bug_2',
        title: 'Stack Pop Underflow crash',
        difficulty: 'Medium',
        desc: 'The code pops an item from the stack list. But if the stack list is empty, popping it throws an IndexError crash! Fix the function to return "Underflow" if empty.',
        buggyCode: `def pop_stack(stack_list):
    # BUG: Directly calling pop() on empty list crashes!
    val = stack_list.pop()
    return val
`,
        solutionKeywords: ['len(stack_list) == 0', 'not stack_list', 'Underflow'],
        help: "Check if the length of the list is 0 first. If it is 0, return the string 'Underflow'. Otherwise pop and return the value."
    },
    {
        id: 'bug_3',
        title: 'Scope Reference Error',
        difficulty: 'Medium',
        desc: 'We want to increment the total_marks variable inside update_marks function. Running it throws UnboundLocalError. Add the proper keyword to reference the global scope.',
        buggyCode: `total_marks = 80

def update_marks(bonus):
    # BUG: Modifying total_marks without referencing its outer global scope
    total_marks = total_marks + bonus
    return total_marks
`,
        solutionKeywords: ['global total_marks'],
        help: "Use the 'global' statement at the start of the function body to declare that total_marks refers to the global namespace variable."
    }
];

// Flashcards Questions
const FLASHCARDS = [
    {
        question: 'What is the output of the following slicing operation?\n\ns = "CBSE_XII_CS"\nprint(s[::3] + s[-2:])',
        answer: 'C_ICCS',
        trace: `Step-by-step breakdown:
1. s = "CBSE_XII_CS"
2. Indexing starts at 0: C(0), B(1), S(2), E(3), _(4), X(5), I(6), I(7), _(8), C(9), S(10)
3. s[::3] extracts elements with step 3:
   Index 0 -> 'C'
   Index 3 -> 'E' (Wait, index 3 is E, let's step: 0+3=3, 3+3=6, 6+3=9)
   Index 6 -> 'I'
   Index 9 -> 'C'
   So s[::3] gives "CEIC".
4. s[-2:] slices the last 2 characters of the string: "CS".
5. Concatenation: "CEIC" + "CS" = "CEICCS".`
    },
    {
        question: 'Trace the output of this Python code:\n\ndef check_val(x):\n    if x % 2 == 0:\n        return x * 2\n    return x + 5\n\nval = 3\nval = check_val(val)\nprint(check_val(val))',
        answer: '16',
        trace: `Step-by-step trace:
1. Initialize val = 3.
2. Call check_val(3): 3 % 2 is 1 (odd), so it returns 3 + 5 = 8.
3. Now, val holds the returned value: 8.
4. Second call check_val(8): 8 % 2 is 0 (even), so it returns 8 * 2 = 16.
5. Print output: 16.`
    },
    {
        question: 'Identify the output of this list mutation code:\n\ndef modify_list(lst):\n    lst[1] = 99\n    lst = [10, 20, 30]\n    lst[0] = 500\n\nnums = [1, 2, 3]\nmodify_list(nums)\nprint(nums)',
        answer: '[1, 99, 3]',
        trace: `Step-by-step trace:
1. nums points to list [1, 2, 3] in memory.
2. In modify_list(lst), lst points to the same list [1, 2, 3].
3. lst[1] = 99 changes the shared list to [1, 99, 3].
4. lst = [10, 20, 30] binds local variable 'lst' to a completely NEW list. It no longer affects 'nums'.
5. lst[0] = 500 changes the local list to [500, 20, 30].
6. When the function returns, nums remains [1, 99, 3].`
    }
];

const ExamBoosters = ({ onClose, onLoadCode }) => {
    const { user } = useAuth();
    
    // Sub tabs: cheatsheet, bughunter, flashcards, sqlbuilder
    const [subTab, setSubTab] = useState('cheatsheet');
    
    // Global User XP and Stats
    const [xp, setXp] = useState(0);
    const [solvedBugs, setSolvedBugs] = useState({});
    
    // UI feedback / statuses
    const [copiedId, setCopiedId] = useState(null);
    
    // Bug Hunter state
    const [currentBugIdx, setCurrentBugIdx] = useState(0);
    const [bugCode, setBugCode] = useState('');
    const [bugFeedback, setBugFeedback] = useState(null);
    
    // Flashcard state
    const [currentCardIdx, setCurrentCardIdx] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    
    // SQL Builder state
    const [sqlTable, setSqlTable] = useState('student');
    const [sqlCols, setSqlCols] = useState(['id', 'name', 'marks']);
    const [sqlFilter, setSqlFilter] = useState('');
    const [sqlSort, setSqlSort] = useState('');
    const [generatedSql, setGeneratedSql] = useState('');
    const [sqlResult, setSqlResult] = useState(null);
    const [sqlError, setSqlError] = useState('');
    const [isSqlRunning, setIsSqlRunning] = useState(false);

    // Initial Load of XP and Sync
    useEffect(() => {
        if (!user) return;
        const progressRef = ref(db, `users/${user.uid}/gamified_progress`);
        get(progressRef).then((snapshot) => {
            if (snapshot.exists()) {
                const val = snapshot.val();
                setXp(val.xp || 0);
            }
        });

        const boosterRef = ref(db, `users/${user.uid}/boosters_progress`);
        get(boosterRef).then((snapshot) => {
            if (snapshot.exists()) {
                const val = snapshot.val();
                setSolvedBugs(val.solved_bugs || {});
            }
        });
        
        // Initialize SQLite sample tables
        sqlEngine.load().then(() => {
            sqlEngine.loadSampleDataset();
        });
    }, [user]);

    // Handle Bug Hunter code resets when changing questions
    useEffect(() => {
        setBugCode(BUG_CHALLENGES[currentBugIdx].buggyCode);
        setBugFeedback(null);
    }, [currentBugIdx]);

    // Live Generate SQL Query
    useEffect(() => {
        let q = `SELECT ${sqlCols.length > 0 ? sqlCols.join(', ') : '*'} FROM ${sqlTable}`;
        if (sqlFilter.trim()) {
            q += ` WHERE ${sqlFilter.trim()}`;
        }
        if (sqlSort.trim()) {
            q += ` ORDER BY ${sqlSort.trim()}`;
        }
        q += ';';
        setGeneratedSql(q);
    }, [sqlTable, sqlCols, sqlFilter, sqlSort]);

    // Action helpers
    const handleCopy = (codeText, id) => {
        navigator.clipboard.writeText(codeText);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1500);
    };

    const handleLoadInEditor = (codeText) => {
        if (onLoadCode) {
            onLoadCode(codeText);
        }
    };

    // Bug hunter verification
    const handleVerifyBug = async () => {
        setBugFeedback(null);
        const challenge = BUG_CHALLENGES[currentBugIdx];
        
        // Local Validation: Verify if user has removed buggy sections or added valid keywords
        let isCorrect = true;
        const lowercaseCode = bugCode.toLowerCase();
        
        for (const word of challenge.solutionKeywords) {
            if (!lowercaseCode.includes(word.toLowerCase())) {
                isCorrect = false;
                break;
            }
        }
        
        if (isCorrect) {
            setBugFeedback({ success: true, message: 'Excellent! Your bug fix is correct.' });
            
            // Sync XP & progress if not solved already
            if (!solvedBugs[challenge.id]) {
                const updatedSolved = { ...solvedBugs, [challenge.id]: true };
                setSolvedBugs(updatedSolved);
                const newXp = xp + 50;
                setXp(newXp);
                
                if (user) {
                    try {
                        await update(ref(db, `users/${user.uid}/gamified_progress`), { xp: newXp });
                        await set(ref(db, `users/${user.uid}/boosters_progress/solved_bugs/${challenge.id}`), true);
                    } catch (err) {
                        console.error("Firebase sync error:", err);
                    }
                }
            }
        } else {
            setBugFeedback({ success: false, message: 'Verification failed. Please check the solution logic keywords or check the hints.' });
        }
    };

    // SQL local executor
    const handleRunSQL = async () => {
        setIsSqlRunning(true);
        setSqlError('');
        setSqlResult(null);
        try {
            const res = await sqlEngine.run(generatedSql);
            if (res.success) {
                setSqlResult(res.results && res.results[0] ? res.results[0] : { success: true });
            } else {
                setSqlError(res.error || 'Syntax execution failed.');
            }
        } catch (err) {
            setSqlError(err.message || 'SQLite crash.');
        } finally {
            setIsSqlRunning(false);
        }
    };

    // Toggle sql table columns helper
    const handleColToggle = (col) => {
        if (sqlCols.includes(col)) {
            setSqlCols(sqlCols.filter(c => c !== col));
        } else {
            setSqlCols([...sqlCols, col]);
        }
    };

    return (
        <div style={styles.container}>
            {/* Header Area */}
            <div style={styles.header}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={styles.iconGlow}>
                        <Sparkles size={22} color="#10b981" />
                    </div>
                    <div>
                        <h2 style={styles.title}>CBSE Class 12 CS Exam Boosters</h2>
                        <p style={styles.subtitle}>Supercharge your board exam preparation with local-only interactive helpers</p>
                    </div>
                </div>
                
                <div style={styles.headerActions}>
                    <div style={styles.xpBadge}>
                        <Award size={16} />
                        <span>{xp} XP</span>
                    </div>
                    <button style={styles.closeBtn} onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* Sub-navigation Tabs */}
            <div style={styles.tabsWrapper}>
                {[
                    { id: 'cheatsheet', label: 'Python Cheat Sheet', icon: <BookOpen size={15} /> },
                    { id: 'bughunter', label: 'Bug Hunter Arena', icon: <ShieldAlert size={15} /> },
                    { id: 'flashcards', label: 'Output Predictor', icon: <Layers size={15} /> },
                    { id: 'sqlbuilder', label: 'MySQL Query Sandbox', icon: <Database size={15} /> }
                ].map(t => (
                    <button 
                        key={t.id} 
                        style={{
                            ...styles.tabBtn,
                            ...(subTab === t.id ? styles.activeTabBtn : {})
                        }}
                        onClick={() => {
                            setSubTab(t.id);
                            setIsFlipped(false);
                        }}
                    >
                        {t.icon}
                        <span>{t.label}</span>
                    </button>
                ))}
            </div>

            {/* Content Body */}
            <div style={styles.contentBody}>
                {/* 1. Cheat Sheet Panel */}
                {subTab === 'cheatsheet' && (
                    <div style={styles.scrollContainer}>
                        <div style={styles.alertBanner}>
                            <Info size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                            <span>Quickly test these patterns by loading them directly into your Editor to run them locally!</span>
                        </div>
                        <div style={styles.templateGrid}>
                            {TEMPLATES.map(t => (
                                <div key={t.id} style={styles.card}>
                                    <div style={styles.cardHeader}>
                                        <span style={styles.categoryBadge}>{t.category}</span>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button 
                                                style={styles.cardActionBtn} 
                                                onClick={() => handleCopy(t.code, t.id)}
                                                title="Copy to Clipboard"
                                            >
                                                {copiedId === t.id ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                                            </button>
                                            <button 
                                                style={{ ...styles.cardActionBtn, color: 'var(--color-primary)' }}
                                                onClick={() => handleLoadInEditor(t.code)}
                                                title="Load code in Editor"
                                            >
                                                <ArrowRight size={14} />
                                            </button>
                                        </div>
                                    </div>
                                    <h3 style={styles.cardTitle}>{t.title}</h3>
                                    <p style={styles.cardDesc}>{t.desc}</p>
                                    <pre style={styles.codeSnippet}>{t.code}</pre>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 2. Bug Hunter Arena */}
                {subTab === 'bughunter' && (
                    <div style={styles.dualPanel}>
                        {/* Left challenge selector */}
                        <div style={styles.leftPane}>
                            <h4 style={styles.panelHeader}>Arena Challenges</h4>
                            {BUG_CHALLENGES.map((bug, bIdx) => {
                                const isSolved = solvedBugs[bug.id];
                                return (
                                    <div 
                                        key={bug.id}
                                        style={{
                                            ...styles.challengeItem,
                                            ...(currentBugIdx === bIdx ? styles.activeChallengeItem : {})
                                        }}
                                        onClick={() => setCurrentBugIdx(bIdx)}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={styles.challengeTitle}>{bug.title}</span>
                                            {isSolved && <CheckCircle2 size={15} color="#10b981" />}
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                                            <span style={styles.diffBadge}>{bug.difficulty}</span>
                                            <span style={{ fontSize: '10px', color: '#a1a1aa' }}>+50 XP</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Right workspace */}
                        <div style={styles.rightPane}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}>
                                <div style={styles.challengeMeta}>
                                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'white' }}>
                                        {BUG_CHALLENGES[currentBugIdx].title}
                                    </h3>
                                    <p style={{ fontSize: '12px', color: '#a1a1aa', marginTop: '4px' }}>
                                        {BUG_CHALLENGES[currentBugIdx].desc}
                                    </p>
                                </div>

                                <div style={styles.editorBox}>
                                    <div style={styles.editorHead}>
                                        <span style={{ fontSize: '11px', color: '#71717a', fontFamily: 'monospace' }}>main.py</span>
                                        <button 
                                            style={styles.resetBtn} 
                                            onClick={() => setBugCode(BUG_CHALLENGES[currentBugIdx].buggyCode)}
                                        >
                                            <RefreshCw size={11} /> Reset
                                        </button>
                                    </div>
                                    <textarea 
                                        style={styles.bugTextArea}
                                        value={bugCode}
                                        onChange={(e) => setBugCode(e.target.value)}
                                        spellCheck="false"
                                    />
                                </div>

                                {/* Hints Accordion */}
                                <div style={styles.hintContainer}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fbbf24' }}>
                                        <HelpCircle size={14} />
                                        <span style={{ fontSize: '12px', fontWeight: 'bold' }}>CBSE Board Tips:</span>
                                    </div>
                                    <span style={{ fontSize: '11px', color: '#d4d4d8', marginTop: '4px', display: 'block' }}>
                                        {BUG_CHALLENGES[currentBugIdx].help}
                                    </span>
                                </div>

                                {bugFeedback && (
                                    <div style={{
                                        ...styles.feedbackAlert,
                                        backgroundColor: bugFeedback.success ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                                        borderColor: bugFeedback.success ? '#10b981' : '#ef4444'
                                    }}>
                                        {bugFeedback.success ? <CheckCircle2 size={16} color="#10b981" /> : <AlertCircle size={16} color="#ef4444" />}
                                        <span style={{ fontSize: '12px', color: 'white' }}>{bugFeedback.message}</span>
                                    </div>
                                )}

                                <button style={styles.verifyBtn} onClick={handleVerifyBug}>
                                    <Play size={14} fill="currentColor" /> Verify Fix
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. Output Predictor Flashcards */}
                {subTab === 'flashcards' && (
                    <div style={{ ...styles.scrollContainer, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '30px 0' }}>
                        <div style={styles.cardCounter}>
                            Card {currentCardIdx + 1} of {FLASHCARDS.length}
                        </div>

                        {/* Interactive Flip Card */}
                        <div 
                            style={styles.flipCardContainer} 
                            onClick={() => setIsFlipped(!isFlipped)}
                        >
                            <div style={{
                                ...styles.flipCardInner,
                                transform: isFlipped ? 'rotateY(180deg)' : 'none'
                            }}>
                                {/* Front Side */}
                                <div style={styles.flipCardFront}>
                                    <span style={styles.cardSideLabel}>QUESTION</span>
                                    <pre style={styles.cardQuestionCode}>
                                        {FLASHCARDS[currentCardIdx].question}
                                    </pre>
                                    <span style={styles.flipPrompt}>Click card to flip and check answer</span>
                                </div>

                                {/* Back Side */}
                                <div style={styles.flipCardBack}>
                                    <span style={styles.cardSideLabel}>CORRECT ANSWER</span>
                                    <div style={styles.cardAnswerBox}>
                                        {FLASHCARDS[currentCardIdx].answer}
                                    </div>
                                    <span style={styles.cardSideLabel}>STEP TRACE</span>
                                    <pre style={styles.cardTraceText}>
                                        {FLASHCARDS[currentCardIdx].trace}
                                    </pre>
                                    <span style={styles.flipPrompt}>Click card to return to question</span>
                                </div>
                            </div>
                        </div>

                        <div style={styles.cardControls}>
                            <button 
                                style={{ ...styles.cardControlBtn, opacity: currentCardIdx === 0 ? 0.4 : 1 }} 
                                disabled={currentCardIdx === 0}
                                onClick={() => {
                                    setIsFlipped(false);
                                    setCurrentCardIdx(c => c - 1);
                                }}
                            >
                                Previous
                            </button>
                            <button 
                                style={{ ...styles.cardControlBtn, opacity: currentCardIdx === FLASHCARDS.length - 1 ? 0.4 : 1 }}
                                disabled={currentCardIdx === FLASHCARDS.length - 1}
                                onClick={() => {
                                    setIsFlipped(false);
                                    setCurrentCardIdx(c => c + 1);
                                }}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {/* 4. MySQL Query Sandbox */}
                {subTab === 'sqlbuilder' && (
                    <div style={styles.dualPanel}>
                        {/* Query Config Panel */}
                        <div style={styles.leftPane}>
                            <h4 style={styles.panelHeader}>SQL Table Config</h4>
                            
                            <label style={styles.fieldLabel}>Select Table</label>
                            <select 
                                style={styles.fieldSelect} 
                                value={sqlTable}
                                onChange={(e) => {
                                    const tbl = e.target.value;
                                    setSqlTable(tbl);
                                    if (tbl === 'student') {
                                        setSqlCols(['id', 'name', 'marks']);
                                    } else {
                                        setSqlCols(['id', 'title', 'salary']);
                                    }
                                }}
                            >
                                <option value="student">student (Marks, Stream)</option>
                                <option value="teacher">teacher (Salary, Dept)</option>
                            </select>

                            <label style={styles.fieldLabel}>Columns to SELECT</label>
                            <div style={styles.colsCheckboxList}>
                                {sqlTable === 'student' ? (
                                    ['id', 'name', 'marks', 'stream'].map(col => (
                                        <label key={col} style={styles.checkLabel}>
                                            <input 
                                                type="checkbox" 
                                                checked={sqlCols.includes(col)}
                                                onChange={() => handleColToggle(col)}
                                            />
                                            <span style={{ fontSize: '12px' }}>{col}</span>
                                        </label>
                                    ))
                                ) : (
                                    ['id', 'title', 'salary', 'dept_id'].map(col => (
                                        <label key={col} style={styles.checkLabel}>
                                            <input 
                                                type="checkbox" 
                                                checked={sqlCols.includes(col)}
                                                onChange={() => handleColToggle(col)}
                                            />
                                            <span style={{ fontSize: '12px' }}>{col}</span>
                                        </label>
                                    ))
                                )}
                            </div>

                            <label style={styles.fieldLabel}>WHERE Condition (Filter)</label>
                            <input 
                                style={styles.fieldInput} 
                                placeholder="e.g. marks >= 80"
                                value={sqlFilter}
                                onChange={(e) => setSqlFilter(e.target.value)}
                            />

                            <label style={styles.fieldLabel}>ORDER BY (Sorting)</label>
                            <input 
                                style={styles.fieldInput} 
                                placeholder="e.g. name ASC"
                                value={sqlSort}
                                onChange={(e) => setSqlSort(e.target.value)}
                            />
                        </div>

                        {/* SQL Run & Result Panel */}
                        <div style={styles.rightPane}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%' }}>
                                <div style={styles.challengeMeta}>
                                    <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'white', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Database size={15} color="var(--color-primary)" /> Live SQL Editor
                                    </h3>
                                </div>

                                <div style={styles.sqlPreviewBox}>
                                    <pre style={styles.sqlPreviewText}>{generatedSql}</pre>
                                </div>

                                <button 
                                    style={styles.verifyBtn} 
                                    onClick={handleRunSQL}
                                    disabled={isSqlRunning}
                                >
                                    <Play size={14} fill="currentColor" /> {isSqlRunning ? 'Executing...' : 'Run query'}
                                </button>

                                {sqlError && (
                                    <div style={{ ...styles.feedbackAlert, backgroundColor: 'rgba(239, 68, 68, 0.08)', borderColor: '#ef4444' }}>
                                        <AlertCircle size={16} color="#ef4444" />
                                        <span style={{ fontSize: '11px', color: '#fca5a5', fontFamily: 'monospace' }}>{sqlError}</span>
                                    </div>
                                )}

                                {sqlResult && (
                                    <div style={styles.sqlResultArea}>
                                        <div style={styles.resultHeader}>Query Result</div>
                                        {sqlResult.values && sqlResult.values.length > 0 ? (
                                            <div style={styles.tableScroll}>
                                                <table style={styles.table}>
                                                    <thead>
                                                        <tr>
                                                            {sqlResult.columns.map(c => <th key={c} style={styles.th}>{c}</th>)}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {sqlResult.values.map((row, rIdx) => (
                                                            <tr key={rIdx}>
                                                                {row.map((val, vIdx) => <td key={vIdx} style={styles.td}>{val}</td>)}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <div style={{ fontSize: '12px', color: '#a1a1aa', padding: '10px' }}>
                                                Empty set or success statement output.
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const styles = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#09090b',
        color: '#e4e4e7',
        fontFamily: 'Inter, system-ui, sans-serif',
        overflow: 'hidden'
    },
    header: {
        height: '64px',
        borderBottom: '1px solid #27272a',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0
    },
    iconGlow: {
        width: '38px',
        height: '38px',
        borderRadius: '10px',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '1px solid rgba(16, 185, 129, 0.2)',
        boxShadow: '0 0 15px rgba(16, 185, 129, 0.15)'
    },
    title: {
        fontSize: '15px',
        fontWeight: '700',
        color: 'white',
        letterSpacing: '-0.3px'
    },
    subtitle: {
        fontSize: '11px',
        color: '#a1a1aa',
        marginTop: '2px'
    },
    headerActions: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
    },
    xpBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        backgroundColor: 'rgba(251, 191, 36, 0.1)',
        color: '#fbbf24',
        border: '1px solid rgba(251, 191, 36, 0.2)',
        padding: '6px 12px',
        borderRadius: '8px',
        fontSize: '12px',
        fontWeight: '700'
    },
    closeBtn: {
        background: 'none',
        border: 'none',
        color: '#a1a1aa',
        cursor: 'pointer',
        padding: '6px',
        borderRadius: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'all 0.2s',
        ':hover': {
            backgroundColor: '#27272a',
            color: 'white'
        }
    },
    tabsWrapper: {
        display: 'flex',
        gap: '4px',
        padding: '12px 24px',
        backgroundColor: '#18181b',
        borderBottom: '1px solid #27272a',
        flexShrink: 0
    },
    tabBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 16px',
        borderRadius: '8px',
        background: 'none',
        border: 'none',
        color: '#a1a1aa',
        fontSize: '13px',
        fontWeight: '500',
        cursor: 'pointer',
        transition: 'all 0.2s'
    },
    activeTabBtn: {
        backgroundColor: '#27272a',
        color: 'white',
        fontWeight: '600'
    },
    contentBody: {
        flex: 1,
        overflow: 'hidden',
        position: 'relative'
    },
    scrollContainer: {
        height: '100%',
        overflowY: 'auto',
        padding: '24px'
    },
    alertBanner: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        backgroundColor: 'rgba(59, 130, 246, 0.08)',
        border: '1px solid rgba(59, 130, 246, 0.2)',
        borderRadius: '8px',
        color: '#93c5fd',
        fontSize: '12px',
        marginBottom: '20px'
    },
    templateGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
        gap: '20px'
    },
    card: {
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        borderRadius: '12px',
        padding: '18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    categoryBadge: {
        fontSize: '10px',
        fontWeight: '700',
        textTransform: 'uppercase',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        color: '#10b981',
        padding: '4px 8px',
        borderRadius: '6px',
        letterSpacing: '0.5px'
    },
    cardActionBtn: {
        background: '#27272a',
        border: 'none',
        width: '28px',
        height: '28px',
        borderRadius: '6px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#a1a1aa',
        cursor: 'pointer',
        transition: 'all 0.2s',
        ':hover': {
            backgroundColor: '#3f3f46',
            color: 'white'
        }
    },
    cardTitle: {
        fontSize: '14px',
        fontWeight: '700',
        color: 'white'
    },
    cardDesc: {
        fontSize: '12px',
        color: '#a1a1aa',
        lineHeight: '1.4'
    },
    codeSnippet: {
        margin: 0,
        padding: '12px',
        backgroundColor: '#09090b',
        border: '1px solid #27272a',
        borderRadius: '8px',
        color: '#10b981',
        fontFamily: 'monospace',
        fontSize: '12px',
        overflowX: 'auto',
        whiteSpace: 'pre',
        maxHeight: '180px'
    },
    dualPanel: {
        display: 'flex',
        height: '100%'
    },
    leftPane: {
        width: '280px',
        borderRight: '1px solid #27272a',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px',
        backgroundColor: '#0c0c0e',
        flexShrink: 0,
        overflowY: 'auto'
    },
    panelHeader: {
        fontSize: '11px',
        fontWeight: '700',
        textTransform: 'uppercase',
        color: '#71717a',
        letterSpacing: '0.5px',
        marginBottom: '14px'
    },
    challengeItem: {
        padding: '12px',
        borderRadius: '8px',
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        cursor: 'pointer',
        transition: 'all 0.2s',
        marginBottom: '10px'
    },
    activeChallengeItem: {
        borderColor: 'var(--color-primary)',
        backgroundColor: 'rgba(59, 130, 246, 0.05)'
    },
    challengeTitle: {
        fontSize: '13px',
        fontWeight: '600',
        color: 'white'
    },
    diffBadge: {
        fontSize: '9px',
        fontWeight: '700',
        color: '#a855f7',
        backgroundColor: 'rgba(168, 85, 247, 0.1)',
        padding: '2px 6px',
        borderRadius: '4px'
    },
    rightPane: {
        flex: 1,
        padding: '24px',
        overflowY: 'auto',
        backgroundColor: '#09090b'
    },
    challengeMeta: {
        borderBottom: '1px solid #27272a',
        paddingBottom: '14px'
    },
    editorBox: {
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        borderRadius: '10px',
        overflow: 'hidden'
    },
    editorHead: {
        backgroundColor: '#0c0c0e',
        padding: '8px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid #27272a'
    },
    resetBtn: {
        background: 'none',
        border: 'none',
        color: '#71717a',
        fontSize: '10px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '4px'
    },
    bugTextArea: {
        height: '220px',
        backgroundColor: '#0c0c0e',
        border: 'none',
        outline: 'none',
        color: '#e4e4e7',
        fontFamily: 'monospace',
        fontSize: '13px',
        padding: '16px',
        resize: 'none',
        lineHeight: '1.6'
    },
    hintContainer: {
        padding: '12px 16px',
        backgroundColor: 'rgba(251, 191, 36, 0.04)',
        border: '1px solid rgba(251, 191, 36, 0.15)',
        borderRadius: '8px'
    },
    feedbackAlert: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        borderRadius: '8px',
        border: '1px solid'
    },
    verifyBtn: {
        backgroundColor: 'var(--color-primary)',
        color: 'white',
        fontWeight: '600',
        padding: '10px 20px',
        borderRadius: '8px',
        border: 'none',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        alignSelf: 'flex-start',
        fontSize: '13px'
    },
    cardCounter: {
        fontSize: '12px',
        color: '#71717a',
        marginBottom: '16px',
        fontWeight: '600'
    },
    flipCardContainer: {
        width: '420px',
        height: '280px',
        perspective: '1000px',
        cursor: 'pointer'
    },
    flipCardInner: {
        width: '100%',
        height: '100%',
        transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
        transformStyle: 'preserve-3d',
        position: 'relative'
    },
    flipCardFront: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        backfaceVisibility: 'hidden',
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 0 15px rgba(16, 185, 129, 0.05)',
        borderRadius: '16px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
    },
    flipCardBack: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        backfaceVisibility: 'hidden',
        backgroundColor: '#111827',
        border: '1px solid #374151',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)',
        borderRadius: '16px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transform: 'rotateY(180deg)'
    },
    cardSideLabel: {
        fontSize: '9px',
        fontWeight: '800',
        color: '#6b7280',
        letterSpacing: '1px',
        textTransform: 'uppercase'
    },
    cardQuestionCode: {
        fontSize: '13px',
        fontFamily: 'monospace',
        color: '#e5e7eb',
        lineHeight: '1.5',
        margin: 0,
        backgroundColor: '#030712',
        padding: '14px',
        borderRadius: '8px',
        overflow: 'auto',
        flex: 1,
        marginTop: '10px'
    },
    cardAnswerBox: {
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        color: '#10b981',
        border: '1px solid rgba(16, 185, 129, 0.2)',
        borderRadius: '8px',
        padding: '10px 14px',
        fontSize: '16px',
        fontWeight: '800',
        fontFamily: 'monospace',
        margin: '8px 0'
    },
    cardTraceText: {
        fontSize: '11px',
        color: '#9ca3af',
        margin: 0,
        backgroundColor: '#1f2937',
        padding: '10px',
        borderRadius: '6px',
        flex: 1,
        overflowY: 'auto'
    },
    flipPrompt: {
        fontSize: '10px',
        color: '#6b7280',
        textAlign: 'center',
        marginTop: '8px'
    },
    cardControls: {
        display: 'flex',
        gap: '12px',
        marginTop: '24px'
    },
    cardControlBtn: {
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        padding: '8px 20px',
        borderRadius: '8px',
        color: 'white',
        fontSize: '12px',
        fontWeight: '600',
        cursor: 'pointer'
    },
    fieldLabel: {
        fontSize: '11px',
        fontWeight: '700',
        color: '#a1a1aa',
        marginTop: '16px',
        marginBottom: '6px',
        display: 'block'
    },
    fieldSelect: {
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        borderRadius: '8px',
        color: 'white',
        padding: '8px 12px',
        fontSize: '12px',
        outline: 'none',
        cursor: 'pointer'
    },
    colsCheckboxList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        padding: '10px 12px',
        borderRadius: '8px'
    },
    checkLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        color: '#d4d4d8',
        cursor: 'pointer'
    },
    fieldInput: {
        backgroundColor: '#18181b',
        border: '1px solid #27272a',
        borderRadius: '8px',
        color: 'white',
        padding: '8px 12px',
        fontSize: '12px',
        outline: 'none'
    },
    sqlPreviewBox: {
        backgroundColor: '#0c0c0e',
        border: '1px solid #27272a',
        borderRadius: '8px',
        padding: '14px'
    },
    sqlPreviewText: {
        margin: 0,
        fontFamily: 'monospace',
        color: 'var(--color-primary)',
        fontSize: '13px',
        whiteSpace: 'pre-wrap'
    },
    sqlResultArea: {
        border: '1px solid #27272a',
        borderRadius: '10px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#18181b',
        flex: 1
    },
    resultHeader: {
        backgroundColor: '#0c0c0e',
        padding: '8px 16px',
        fontSize: '11px',
        fontWeight: '700',
        color: '#71717a',
        borderBottom: '1px solid #27272a'
    },
    tableScroll: {
        overflowX: 'auto',
        flex: 1
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: '12px'
    },
    th: {
        backgroundColor: '#0c0c0e',
        color: 'var(--color-primary)',
        padding: '8px 12px',
        textAlign: 'left',
        borderBottom: '1px solid #27272a',
        fontWeight: '700'
    },
    td: {
        padding: '6px 12px',
        borderBottom: '1px solid #27272a',
        color: '#d4d4d8'
    }
};

export default ExamBoosters;
