import React from 'react';
import { ModuleA } from './ModuleA';
import { ModuleB } from './ModuleB';
import { ModuleD } from './ModuleD';
import './Screen4.css';

export const Screen4: React.FC = () => {
  return (
    <div className="screen4">
      <div className="screen4-dashboard">
        <div className="module module-a">
          <ModuleA />
        </div>
        <div className="module module-b">
          <ModuleB />
        </div>
        <div className="module module-d">
          <ModuleD />
        </div>
      </div>
    </div>
  );
};
