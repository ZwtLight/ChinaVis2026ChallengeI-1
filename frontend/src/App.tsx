import { useState } from 'react';
import { Screen5 } from './components/Screen5';
import { Screen4 } from './components/Screen4';
import Screen3 from './components/Screen3';
import { PlaySelector } from './components/Common';
import { GlobalStateProvider } from './hooks/useGlobalState';
import Screen1 from './components/Screen1';
import Screen2 from './components/Screen2/Screen2';
import './App.css';

function AppContent() {
  const [currentScreen, setCurrentScreen] = useState(5);

  const screens = [
    { id: 1, title: '行当观像' },
    { id: 2, title: '人际谱系' },
    { id: 3, title: '意脉汇流' },
    { id: 4, title: '戏脉流韵' },
    { id: 5, title: '综观汇析' }
  ];

  const renderScreen = () => {
    switch (currentScreen) {
      case 1:
        return <Screen1 />;
      case 2:
        return <Screen2 />;
      case 3:
        return <Screen3 />;
      case 4:
        return <Screen4 />;
      case 5:
        return <Screen5 />;
      default:
        return <Screen5 />;
    }
  };

  return (
    <div className="app">
      <div className="screen-switcher">
           <div className="left-text">戏韵万象：京剧数据可视分析系统</div>
        <div className="play-selector-container">
          <PlaySelector />
        </div>
        <div className="switch-buttons">
          {screens.map(screen => (
            <button
              key={screen.id}
              className={`switch-btn ${currentScreen === screen.id ? 'active' : ''}`}
              onClick={() => setCurrentScreen(screen.id)}
            >
              {screen.title}
            </button>
          ))}
        </div>
      </div>
      <main className="main-content">
        {renderScreen()}
      </main>
      <footer className="footer">
        <span>京剧剧本可视分析系统</span>
        <span>戏韵万象 鉴微知著</span>
      </footer>
    </div>
  );
}

function App() {
  return (
    <GlobalStateProvider>
      <AppContent />
    </GlobalStateProvider>
  );
}

export default App;