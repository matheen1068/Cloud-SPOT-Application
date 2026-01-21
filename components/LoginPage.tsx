
import React, { useState } from 'react';

interface LoginPageProps {
  onLogin: (username: string, email: string) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email) {
      setError('Error: Mandatory fields missing.');
      return;
    }
    onLogin(username, email);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-md unix-card p-6 rounded-sm shadow-2xl">
        <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-2">
          <span className="text-xs text-gray-400">SESSION_INIT_v1.0.4</span>
          <div className="flex space-x-1">
            <div className="w-2 h-2 rounded-full bg-red-500"></div>
            <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
            <div className="w-2 h-2 rounded-full bg-green-500"></div>
          </div>
        </div>

        <h1 className="text-xl font-bold mb-4 terminal-cursor">SYSTEM LOGIN</h1>
        <p className="text-sm text-gray-500 mb-6">Enter root credentials to access cross-account cloud metrics.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase text-gray-400 mb-1">$ WHOAMI</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black border border-gray-700 p-2 text-green-400 focus:outline-none focus:border-green-500"
              placeholder="username"
            />
          </div>
          <div>
            <label className="block text-xs uppercase text-gray-400 mb-1">$ EMAIL_ADDR</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black border border-gray-700 p-2 text-green-400 focus:outline-none focus:border-green-500"
              placeholder="user@cloud.unix"
            />
          </div>

          {error && <div className="text-red-500 text-xs mt-2">{error}</div>}

          <button
            type="submit"
            className="w-full bg-green-600 hover:bg-green-700 text-black font-bold py-2 mt-4 transition-colors uppercase text-sm"
          >
            Execute Login
          </button>
        </form>

        <div className="mt-8 text-[10px] text-gray-600 font-mono text-center">
          Vercel-Lambda-Auth Protocol Active
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
