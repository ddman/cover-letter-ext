import React, { useState, useEffect } from 'react';
import { Bot, Key, Cpu, Check, AlertCircle, Loader2, ExternalLink, Eye, EyeOff, Wrench } from 'lucide-react';
import { AISettings, AIProvider, LLMStatus } from '../types';
import { testAISettings } from '../utils/llm';
import { GOOGLE_MODEL_CONFIGS } from '../utils/constants';

interface TabAISettingsProps {
  aiSettings: AISettings;
  onSaveAISettings: (settings: AISettings, status: LLMStatus) => Promise<void>;
}

const DEFAULT_GOOGLE_MODEL = GOOGLE_MODEL_CONFIGS.find(m => m.isDefault)?.value || 'models/gemini-flash-lite-latest';

export const TabAISettings: React.FC<TabAISettingsProps> = ({
  aiSettings,
  onSaveAISettings,
}) => {
  const [provider, setProvider] = useState<AIProvider>(aiSettings.provider || 'google');
  const [model, setModel] = useState<string>(aiSettings.model || DEFAULT_GOOGLE_MODEL);
  const [apiKey, setApiKey] = useState<string>(aiSettings.apiKey || '');
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  // Sync state when props change
  useEffect(() => {
    setProvider(aiSettings.provider || 'google');
    setModel(aiSettings.model || DEFAULT_GOOGLE_MODEL);
    setApiKey(aiSettings.apiKey || '');
  }, [aiSettings]);

  // Reset model option when switching provider
  const handleProviderChange = (newProvider: AIProvider) => {
    setProvider(newProvider);
    setTestResult(null);
    if (newProvider === 'google') {
      setModel(DEFAULT_GOOGLE_MODEL);
    } else {
      setModel('built-in');
    }
  };

  const handleSaveAndTest = async () => {
    setIsTesting(true);
    setTestResult(null);

    const targetSettings: AISettings = {
      provider,
      model,
      apiKey: provider === 'google' ? apiKey.trim() : '',
      isConfigured: true,
    };

    try {
      // 1. Run live API / Availability test
      const status = await testAISettings(targetSettings);
      
      if (status.ok) {
        setTestResult({ ok: true, message: status.message });
        // 2. Save on success
        await onSaveAISettings(targetSettings, status);
      } else {
        setTestResult({ ok: false, message: status.message });
      }
    } catch (err: any) {
      setTestResult({ ok: false, message: `測試失敗：${err?.message || err}` });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Introduction Card */}
      <div className="card-panel">
        <div className="card-title">
          <Bot size={18} style={{ color: 'var(--accent-primary)' }} />
          <span>AI 服務與模型設定</span>
        </div>
        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          選用雲端 Google Gemini API 可以獲得最極速且高品質的生成體驗；或者選擇使用瀏覽器內建的 Gemini Nano 本地模型。
        </p>
      </div>

      {/* Main Settings Form */}
      <div className="card-panel">
        
        {/* Step 1: Main Provider Selection */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
            1. 主選項 (AI 服務提供者)
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            
            <button
              type="button"
              className={`btn-secondary ${provider === 'google' ? 'active-provider' : ''}`}
              onClick={() => handleProviderChange('google')}
              style={{
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '6px',
                borderRadius: 'var(--radius-sm)',
                border: provider === 'google' ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                background: provider === 'google' ? 'rgba(99, 102, 241, 0.15)' : 'var(--bg-item)',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13px', color: provider === 'google' ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                <Bot size={16} />
                <span>Google Gemini API</span>
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                推薦！反應極快，需填寫 API Key
              </span>
            </button>

            <button
              type="button"
              className={`btn-secondary ${provider === 'chrome-builtin' ? 'active-provider' : ''}`}
              onClick={() => handleProviderChange('chrome-builtin')}
              style={{
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '6px',
                borderRadius: 'var(--radius-sm)',
                border: provider === 'chrome-builtin' ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                background: provider === 'chrome-builtin' ? 'rgba(99, 102, 241, 0.15)' : 'var(--bg-item)',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13px', color: provider === 'chrome-builtin' ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                <Cpu size={16} />
                <span>瀏覽器內建 AI</span>
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Chrome 本地 Prompt API (Gemini Nano)
              </span>
            </button>

          </div>
        </div>

        {/* Step 2: Model Selection */}
        <div style={{ marginTop: '6px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
            2. 模型選擇
          </label>
          
          {provider === 'google' ? (
            <>
              <select
                className="form-select"
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  setTestResult(null);
                }}
              >
                {GOOGLE_MODEL_CONFIGS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {/* Active Model Description */}
              {(() => {
                const currentOpt = GOOGLE_MODEL_CONFIGS.find(m => m.value === model);
                return currentOpt?.description ? (
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Wrench size={12} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                    <span>{currentOpt.description}</span>
                  </div>
                ) : null;
              })()}
            </>
          ) : (
            <input
              type="text"
              className="form-input"
              value="built-in (Gemini Nano)"
              disabled
              style={{ opacity: 0.8, cursor: 'not-allowed' }}
            />
          )}
        </div>

        {/* Step 3: API Key (Hidden for Built-in AI) */}
        {provider === 'google' && (
          <div style={{ marginTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
                <Key size={14} style={{ color: 'var(--accent-primary)' }} />
                <span>3. Google Gemini API Key</span>
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '11px', color: '#818cf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '2px' }}
              >
                <span>免費取得 API Key</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <div style={{ position: 'relative' }}>
              <input
                type={showApiKey ? 'text' : 'password'}
                className="form-input"
                placeholder="請在此貼上 AI Studio 提供的 API Key (AIzaSy...)"
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setTestResult(null);
                }}
                style={{ paddingRight: '40px' }}
              />
              <button
                type="button"
                className="btn-icon"
                onClick={() => setShowApiKey(!showApiKey)}
                style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)' }}
                title={showApiKey ? '隱藏 API Key' : '顯示 API Key'}
              >
                {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        )}

        {/* Test Result Alert Banner */}
        {testResult && (
          <div style={{
            marginTop: '8px',
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            background: testResult.ok ? 'var(--success-bg)' : 'var(--danger-bg)',
            border: `1px solid ${testResult.ok ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
            color: testResult.ok ? 'var(--success)' : 'var(--danger)'
          }}>
            {testResult.ok ? <Check size={16} style={{ flexShrink: 0, marginTop: '2px' }} /> : <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />}
            <div>
              <strong>{testResult.ok ? '測試連線成功！' : '連線測試失敗：'}</strong>
              <div>{testResult.message}</div>
              {testResult.ok && (
                <div style={{ marginTop: '2px', fontSize: '11px', opacity: 0.9 }}>
                  設定已完成儲存，首頁開啟將直接使用此 AI 模式。
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Confirmation Button */}
        <button
          type="button"
          className="btn-primary"
          onClick={handleSaveAndTest}
          disabled={isTesting || (provider === 'google' && !apiKey.trim())}
          style={{ marginTop: '10px' }}
        >
          {isTesting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>正在連線測試 AI...</span>
            </>
          ) : (
            <>
              <Check size={16} />
              <span>測試並儲存 AI 設定</span>
            </>
          )}
        </button>

      </div>

    </div>
  );
};
