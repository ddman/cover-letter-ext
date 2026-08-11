import React, { useState } from 'react';
import {
  History, Search, Trash2, ExternalLink, Copy, Check,
  ChevronDown, ChevronUp, FileText, Calendar, Sparkles, AlertCircle
} from 'lucide-react';
import { SavedCoverLetter } from '../types';

interface TabHistoryProps {
  savedLetters: SavedCoverLetter[];
  onDelete: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
}

export const TabHistory: React.FC<TabHistoryProps> = ({
  savedLetters,
  onDelete,
  onClearAll,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const filteredLetters = savedLetters.filter(item => {
    const term = searchTerm.toLowerCase();
    const titleMatch = item.jobTitle?.toLowerCase().includes(term) ?? false;
    const urlMatch = item.url.toLowerCase().includes(term);
    const resumeMatch = item.resumeName?.toLowerCase().includes(term) ?? false;
    const contentMatch = item.result.cover_letter.content.toLowerCase().includes(term);
    return titleMatch || urlMatch || resumeMatch || contentMatch;
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch {
      return isoStr;
    }
  };

  const getHostname = (url: string) => {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  const getScoreColor = (score: number): string => {
    if (score >= 5) return 'var(--success)';
    if (score >= 4) return '#22d3ee';
    if (score >= 3) return 'var(--warning)';
    return 'var(--danger)';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Header & Search Toolbar */}
      <div className="card-panel" style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="card-title">
            <History size={16} style={{ color: 'var(--accent-primary)' }} />
            <span>推薦信歷史紀錄 ({savedLetters.length})</span>
          </div>
          {savedLetters.length > 0 && (
            <button
              type="button"
              className="btn-icon danger"
              title="清除所有歷史紀錄"
              onClick={() => setShowClearConfirm(true)}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>

        {/* Clear All Confirmation Banner */}
        {showClearConfirm && (
          <div style={{
            background: 'var(--danger-bg)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 12px',
            fontSize: '12px',
            color: 'var(--danger)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
              <AlertCircle size={14} />
              <span>確定要清除所有已儲存的推薦信紀錄嗎？</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '4px 8px', fontSize: '11px' }}
                onClick={() => setShowClearConfirm(false)}
              >
                取消
              </button>
              <button
                type="button"
                style={{
                  background: 'var(--danger)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  padding: '4px 10px',
                  fontSize: '11px',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
                onClick={async () => {
                  await onClearAll();
                  setShowClearConfirm(false);
                }}
              >
                確定清除
              </button>
            </div>
          </div>
        )}

        {/* Search Input */}
        {savedLetters.length > 0 && (
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '30px', fontSize: '12px' }}
              placeholder="搜尋職缺名稱、網址、履歷或推薦信內容..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Empty State */}
      {savedLetters.length === 0 ? (
        <div className="card-panel" style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
          <Sparkles size={36} style={{ color: 'var(--accent-primary)', opacity: 0.5, margin: '0 auto 8px' }} />
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>尚無儲存的推薦信紀錄</div>
          <div style={{ fontSize: '12px', marginTop: '4px' }}>
            在求職網頁執行「推薦Go」生成推薦信後，系統將自動依網址記錄於此！
          </div>
        </div>
      ) : filteredLetters.length === 0 ? (
        <div className="card-panel" style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '13px' }}>找不到符合「{searchTerm}」的歷史紀錄</div>
        </div>
      ) : (
        /* Saved Letters List */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredLetters.map((item) => {
            const isExpanded = expandedId === item.id;
            const evalData = item.result.match_evaluation;
            const coverLetter = item.result.cover_letter;
            
            return (
              <div
                key={item.id}
                className="card-panel"
                style={{ padding: '12px 14px', gap: '10px' }}
              >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: 700,
                      fontSize: '13px',
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {item.jobTitle || coverLetter.title || '職缺推薦信'}
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      marginTop: '2px',
                      flexWrap: 'wrap'
                    }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <Calendar size={11} />
                        {formatDate(item.createdAt)}
                      </span>
                      {item.resumeName && (
                        <span style={{
                          background: 'rgba(99, 102, 241, 0.12)',
                          color: '#818cf8',
                          padding: '1px 6px',
                          borderRadius: '4px'
                        }}>
                          {item.resumeName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Score Badge */}
                  <div style={{
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: 'var(--accent-gradient)',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: 700,
                    flexShrink: 0
                  }}>
                    {evalData.total_score} / {evalData.max_score} 分
                  </div>
                </div>

                {/* URL Bar */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'var(--bg-item)',
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '11px',
                  color: 'var(--text-secondary)'
                }}>
                  <div style={{
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '280px'
                  }}>
                    🌐 {getHostname(item.url)} - {item.url}
                  </div>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center' }}
                      title="開啟原始頁面"
                    >
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                {/* Overall Summary Snippet */}
                <div style={{
                  fontSize: '12px',
                  lineHeight: 1.5,
                  color: 'var(--text-secondary)',
                  overflow: 'hidden',
                  maxHeight: isExpanded ? 'none' : '3em'
                }}>
                  {evalData.overall_summary}
                </div>

                {/* Action Buttons Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '11px' }}
                    onClick={() => handleCopy(item.id, coverLetter.content)}
                  >
                    {copiedId === item.id ? <Check size={12} style={{ color: 'var(--success)' }} /> : <Copy size={12} />}
                    <span>{copiedId === item.id ? '已複製！' : '複製推薦信'}</span>
                  </button>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11px' }}
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    >
                      <span>{isExpanded ? '收合內文' : '查看完整推薦信與評分'}</span>
                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>

                    <button
                      type="button"
                      className="btn-icon danger"
                      title="刪除這筆紀錄"
                      onClick={() => onDelete(item.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Expanded Detailed Content */}
                {isExpanded && (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    marginTop: '8px',
                    paddingTop: '10px',
                    borderTop: '1px dashed var(--border-color)'
                  }}>
                    {/* Dimension Scores */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>📊 各向度得分</div>
                      {evalData.dimensions.map((dim, idx) => (
                        <div
                          key={idx}
                          style={{
                            background: 'var(--bg-item)',
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '11px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}
                        >
                          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{dim.dimension_name}</span>
                          <span style={{ fontWeight: 700, color: getScoreColor(dim.score) }}>{dim.score} 分</span>
                        </div>
                      ))}
                    </div>

                    {/* Cover Letter Full Content */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <FileText size={12} />
                        <span>推薦信全文</span>
                      </div>
                      <div style={{
                        background: 'rgba(15, 23, 42, 0.8)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '12px',
                        fontSize: '12px',
                        lineHeight: 1.7,
                        color: 'var(--text-primary)',
                        whiteSpace: 'pre-wrap',
                        maxHeight: '260px',
                        overflowY: 'auto'
                      }}>
                        {coverLetter.content}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
