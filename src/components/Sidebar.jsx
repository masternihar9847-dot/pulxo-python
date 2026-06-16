import { useState, useEffect } from 'react';
import { Tag, FileCode2, FilePlus, Terminal, GraduationCap, Archive, MoreHorizontal, BarChart2, Database, Trophy, Sparkles } from 'lucide-react';
import { db } from '../lib/firebase';
import { ref, onValue, limitToLast, query } from 'firebase/database';
import { useAuth } from '../context/AuthContext';
import DatabaseSchema from './DatabaseSchema';

const Sidebar = ({ onNotesToggle, onPracticeToggle, onGamifiedToggle, onBoostersToggle, activeTab, onSavedProgramsToggle, onFileSelect, onDashboardToggle, language = 'Python' }) => {
    const { user } = useAuth();
    const [recentPrograms, setRecentPrograms] = useState([]);

    useEffect(() => {
        if (!user) return;
        const programsRef = ref(db, `users/${user.uid}/saved_programs`);
        const recentQuery = query(programsRef, limitToLast(5));

        return onValue(recentQuery, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const programsArray = Object.keys(data).map(key => ({
                    id: key,
                    ...data[key]
                })).reverse();
                setRecentPrograms(programsArray);
            } else {
                setRecentPrograms([]);
            }
        });
    }, [user]);

    return (
        <div style={styles.sidebar} className="sidebar-main">
            <div style={styles.section} className="sidebar-section">
                <div style={styles.sectionHeader} className="sidebar-section-header">
                    <span className="heading-sm sidebar-label">Explorer</span>
                    <button className="btn-icon btn sidebar-btn" style={{ padding: '4px' }}>
                        <FilePlus size={16} />
                    </button>
                </div>

                <div style={styles.fileList} className="sidebar-file-list">
                    <div
                        className={`sidebar-file-item ${activeTab === 'Editor' ? 'active' : ''}`}
                        style={Object.assign({}, styles.fileItem, activeTab === 'Editor' ? styles.activeFileItem : {})}
                        onClick={() => onFileSelect && onFileSelect(language === 'SQL' ? 'query.sql' : 'main.py')}
                    >
                        {language === 'SQL' ? (
                            <Database size={16} color="var(--color-primary)" />
                        ) : (
                            <FileCode2 size={16} color="#3b82f6" />
                        )}
                        <span className="sidebar-label">{language === 'SQL' ? 'query.sql' : 'main.py'}</span>
                    </div>
                    {language !== 'SQL' && (
                        <div
                            className={`sidebar-file-item ${activeTab === 'Practice' ? 'active' : ''}`}
                            style={Object.assign({}, styles.fileItem, activeTab === 'Practice' ? styles.activeFileItem : {})}
                            onClick={onPracticeToggle}
                        >
                            <GraduationCap size={16} color="var(--text-secondary)" />
                            <span className="sidebar-label">Practice</span>
                        </div>
                    )}
                    {language !== 'SQL' && (
                        <div
                            className={`sidebar-file-item ${activeTab === 'Gamified' ? 'active' : ''}`}
                            style={Object.assign({}, styles.fileItem, activeTab === 'Gamified' ? styles.activeFileItem : {})}
                            onClick={onGamifiedToggle}
                        >
                            <Trophy size={16} color="var(--text-secondary)" />
                            <span className="sidebar-label">Gamified Learning</span>
                        </div>
                    )}
                    {language !== 'SQL' && (
                        <div
                            className={`sidebar-file-item ${activeTab === 'Boosters' ? 'active' : ''}`}
                            style={Object.assign({}, styles.fileItem, activeTab === 'Boosters' ? styles.activeFileItem : {})}
                            onClick={onBoostersToggle}
                        >
                            <Sparkles size={16} color="var(--text-secondary)" />
                            <span className="sidebar-label">Exam Boosters</span>
                        </div>
                    )}
                    {language === 'SQL' ? (
                        <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }} className="sidebar-schema-wrapper">
                            <DatabaseSchema />
                        </div>
                    ) : (
                        <>
                            <div
                                className={`sidebar-file-item ${activeTab === 'Dashboard' ? 'active' : ''}`}
                                style={Object.assign({}, styles.fileItem, activeTab === 'Dashboard' ? styles.activeFileItem : {})}
                                onClick={() => onDashboardToggle && onDashboardToggle()}
                            >
                                <BarChart2 size={16} color="var(--text-secondary)" />
                                <span className="sidebar-label">Progress</span>
                            </div>
                            <div
                                className={`sidebar-file-item ${activeTab === 'Library' ? 'active' : ''}`}
                                style={Object.assign({}, styles.fileItem, activeTab === 'Library' ? styles.activeFileItem : {})}
                                onClick={() => onSavedProgramsToggle()}
                            >
                                <Archive size={16} color="var(--text-secondary)" />
                                <span className="sidebar-label">Cloud Library</span>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div style={styles.divider} className="sidebar-divider"></div>

            <div style={styles.section} className="sidebar-section sidebar-activity-section">
                <div style={styles.sectionHeader} className="sidebar-section-header">
                    <span className="heading-sm sidebar-label">Recent Activity</span>
                </div>
                <div style={styles.savedList} className="sidebar-saved-list">
                    {recentPrograms.length === 0 ? (
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', padding: '10px' }} className="sidebar-label">
                            No programs saved yet.
                        </div>
                    ) : (
                        recentPrograms.map(p => (
                            <div key={p.id} style={styles.savedItem} className="sidebar-saved-item" onClick={() => onSavedProgramsToggle()}>
                                <Terminal size={12} color="var(--text-muted)" />
                                <span className="sidebar-label" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {p.title}
                                </span>
                            </div>
                        ))
                    )}
                    {recentPrograms.length > 0 && (
                        <button style={styles.showAllBtn} className="sidebar-show-all-btn" onClick={onSavedProgramsToggle}>
                            <MoreHorizontal size={14} /> <span className="sidebar-label">View All Dashboard</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

const styles = {
    sidebar: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        padding: '16px 0',
    },
    section: {
        display: 'flex',
        flexDirection: 'column',
        padding: '0 16px',
    },
    sectionHeader: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '12px',
    },
    divider: {
        height: '1px',
        backgroundColor: 'var(--border-color)',
        margin: '16px 0',
    },
    fileList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },
    fileItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 8px',
        borderRadius: 'var(--radius-sm)',
        cursor: 'pointer',
        color: 'var(--text-secondary)',
        fontSize: '14px',
        transition: 'all 0.1s ease',
    },
    activeFileItem: {
        backgroundColor: 'var(--bg-hover)',
        color: 'var(--color-primary)',
        fontWeight: '500',
    },
    savedList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
    },
    savedItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 12px',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        cursor: 'pointer',
        fontSize: '13px',
        color: 'var(--text-primary)',
        transition: 'all 0.2s ease',
    },
    showAllBtn: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        padding: '6px',
        marginTop: '4px',
        backgroundColor: 'transparent',
        border: '1px dashed var(--border-color)',
        borderRadius: 'var(--radius-sm)',
        color: 'var(--text-muted)',
        fontSize: '11px',
        cursor: 'pointer',
        transition: 'all 0.2s'
    }
};

export default Sidebar;
