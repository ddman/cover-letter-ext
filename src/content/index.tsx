import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MascotLogo } from '../components/MascotLogo';
import { MainApp } from '../components/MainApp';
import stylesText from '../styles/index.css?inline';

const HOST_ID = 'tuijian-go-extension-root';

function initContentScript() {
  if (document.getElementById(HOST_ID)) return;

  const hostEl = document.createElement('div');
  hostEl.id = HOST_ID;
  document.body.appendChild(hostEl);

  const shadowRoot = hostEl.attachShadow({ mode: 'open' });

  // Inject Styles into Shadow DOM
  const styleEl = document.createElement('style');
  styleEl.textContent = stylesText;
  shadowRoot.appendChild(styleEl);

  // App Mount Container
  const container = document.createElement('div');
  container.className = 'tuijian-shadow-container';
  shadowRoot.appendChild(container);

  const root = createRoot(container);
  root.render(<ContentWidget />);
}

const ContentWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Floating Mascot Button fixed on the right side */}
      {!isOpen && (
        <button
          className="tuijian-floating-btn"
          onClick={() => setIsOpen(true)}
          title="開啟「推薦Go」AI 求職助手"
        >
          <MascotLogo size={40} animated={true} />
        </button>
      )}

      {/* Slide-out Drawer Overlay */}
      {isOpen && (
        <div 
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            bottom: '20px',
            zIndex: 2147483647,
            animation: 'fadeInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            display: 'flex',
            alignItems: 'flex-start',
            filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.6))'
          }}
        >
          <MainApp isOverlay={true} onClose={() => setIsOpen(false)} />
        </div>
      )}
    </>
  );
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initContentScript);
} else {
  initContentScript();
}
