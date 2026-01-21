
import React, { useState, useEffect } from 'react';
import { AuthState } from './types';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  const [auth, setAuth] = useState<AuthState>({
    isLoggedIn: false,
    username: null,
    email: null,
  });

  const handleLogin = (username: string, email: string) => {
    setAuth({
      isLoggedIn: true,
      username,
      email,
    });
  };

  const handleLogout = () => {
    setAuth({
      isLoggedIn: false,
      username: null,
      email: null,
    });
  };

  return (
    <div className="min-h-screen">
      {!auth.isLoggedIn ? (
        <LoginPage onLogin={handleLogin} />
      ) : (
        <Dashboard user={auth} onLogout={handleLogout} />
      )}
    </div>
  );
};

export default App;
