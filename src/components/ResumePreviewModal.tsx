import React from 'react';
import { X, FileText, Calendar, Link } from 'lucide-react';
import { ResumeItem } from '../types';

interface ResumePreviewModalProps {
  resume: ResumeItem | null;
  onClose: () => void;
}

export const ResumePreviewModal: React.FC<ResumePreviewModalProps> = ({ resume, onClose }) => {
  if (!resume) return null;

  return (
    <div 
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        zIndex: 2147483647,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div 
        className="card-panel" 
        style={{ 
          width: '100%', 
          maxWidth: '520px', 
          maxHeight: '80vh', 
          overflow: 'hidden', 
          display: 'flex', 
          flexDirection: 'column' 
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} style={{ color: 'var(--accent-primary)' }} />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>{resume.name}</h3>
          </div>
          <button className="btn-icon" onClick={onClose} title="關閉">
            <X size={18} />
          </button>
        </div>

        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '12px', margin: '4px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Link size={12} />
            <span style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {resume.url}
            </span>
          </div>
          {resume.lastFetchedAt && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={12} />
              <span>擷取時間：{new Date(resume.lastFetchedAt).toLocaleString('zh-TW')}</span>
            </div>
          )}
        </div>

        <div 
          style={{ 
            flex: 1, 
            overflowY: 'auto', 
            background: 'rgba(15, 23, 42, 0.8)', 
            padding: '14px', 
            borderRadius: 'var(--radius-sm)', 
            border: '1px solid var(--border-color)',
            whiteSpace: 'pre-wrap',
            fontFamily: 'monospace',
            fontSize: '12px',
            color: 'var(--text-primary)',
            marginTop: '8px'
          }}
        >
          {resume.content || '（無擷取到內容）'}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '12px' }}>
          <button className="btn-secondary" onClick={onClose}>
            關閉預覽
          </button>
        </div>
      </div>
    </div>
  );
};
