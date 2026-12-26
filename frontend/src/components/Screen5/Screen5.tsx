import React from 'react';
import { ModuleA } from './ModuleA';
import { ModuleB } from './ModuleB';
import { ModuleCLower } from './ModuleC';
import { ModuleD } from './ModuleD';
import './Screen5.css';

export const Screen5: React.FC = () => {
  return (
    <div className="screen5">
      <div className="screen5-dashboard">
        <div className="module module-a">
          <ModuleA />
        </div>
        <div className="module module-b">
          <ModuleB />
        </div>
        <div className="module module-c-lower">
          <ModuleCLower />
        </div>
        <div className="module module-d">
          <ModuleD />
        </div>
      </div>
    </div>
  );
};
