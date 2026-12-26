import React from 'react';
import './ScreenPlaceholder.css';

interface ScreenPlaceholderProps {
  screenNumber: number;
  title: string;
}

export const ScreenPlaceholder: React.FC<ScreenPlaceholderProps> = ({ screenNumber, title }) => {
  return (
    <div className="screen-placeholder">
      <div className="placeholder-content">
        <div className="placeholder-icon">
          <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="55" stroke="#6B7280" strokeWidth="3" strokeDasharray="8 8"/>
            <text x="60" y="70" textAnchor="middle" fill="#9CA3AF" fontSize="48" fontWeight="bold">{screenNumber}</text>
          </svg>
        </div>
        <h2 className="placeholder-title">{title}</h2>
        <p className="placeholder-description">界面占位 - 待开发</p>
        <div className="placeholder-decoration">
          <div className="decoration-line"></div>
          <div className="decoration-dot"></div>
          <div className="decoration-line"></div>
        </div>
      </div>
    </div>
  );
};
