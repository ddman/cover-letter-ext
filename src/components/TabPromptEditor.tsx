import React, { useState, useEffect } from 'react';
import { Edit3, RotateCcw, Check } from 'lucide-react';
import { DEFAULT_PROMPT_TEMPLATE } from '../utils/constants';

interface TabPromptEditorProps {
  promptTemplate: string;
  onSavePrompt: (template: string) => Promise<void>;
}

export const TabPromptEditor: React.FC<TabPromptEditorProps> = ({
  promptTemplate,
  onSavePrompt,
}) => {
  const [templateText, setTemplateText] = useState(promptTemplate);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setTemplateText(promptTemplate);
  }, [promptTemplate]);

  const handleChange = (val: string) => {
    setTemplateText(val);
    onSavePrompt(val);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const handleResetDefault = () => {
    setTemplateText(DEFAULT_PROMPT_TEMPLATE);
    onSavePrompt(DEFAULT_PROMPT_TEMPLATE);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="card-title">
            <Edit3 size={16} style={{ color: 'var(--accent-primary)' }} />
            <span>提示文案設定</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {saved && (
              <span style={{ fontSize: '11px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Check size={12} /> 已自動儲存
              </span>
            )}
            <button className="btn-secondary" style={{ fontSize: '12px', padding: '4px 10px' }} onClick={handleResetDefault}>
              <RotateCcw size={14} />
              <span>恢復預設</span>
            </button>
          </div>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
          您可以自訂傳送給 AI 的提示詞範本。系統會自動替換 <code>&#123;職位介紹&#125;</code> 與 <code>&#123;履歷&#125;</code> 變數標籤。
        </p>

        <textarea
          className="form-textarea"
          style={{ minHeight: '260px', fontFamily: 'monospace', fontSize: '12px' }}
          value={templateText}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="請輸入 AI 提示詞範本..."
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>支援變數：</span>
          <span style={{ fontSize: '11px', background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace' }}>
            &#123;職位介紹&#125;
          </span>
          <span style={{ fontSize: '11px', background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace' }}>
            &#123;履歷&#125;
          </span>
        </div>
      </div>

    </div>
  );
};
