/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, Shield, Cloud, CloudOff, LogIn, LogOut, UserCheck } from 'lucide-react';
import { loginWithGoogle, logoutUser, isSimulated, SimulatedUserState, setSimulatedUser } from '../firebase';

interface HeaderProps {
  currentUser: SimulatedUserState | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<SimulatedUserState | null>>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Header({ currentUser, setCurrentUser, activeTab, setActiveTab }: HeaderProps) {
  const simulated = isSimulated();



  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
  };

  const toggleSimulatedRole = () => {
    if (!currentUser) return;
    const nextRole = currentUser.role === 'admin' ? 'student' : 'admin';
    const updated: SimulatedUserState = {
      ...currentUser,
      role: nextRole,
      name: nextRole === 'admin' ? 'J Arul Judah (Admin)' : 'Enoch Miller (Student)'
    };
    setCurrentUser(updated);
    setSimulatedUser(updated);
  };

  return (
    <header className="border-b border-[#1a1a1a]/10 bg-[#fcfaf7] sticky top-0 z-50" id="app-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-4 cursor-pointer" onClick={() => setActiveTab('commentary')} id="header-brand">
            <span className="font-serif text-3xl font-bold italic tracking-tighter uppercase text-[#1a1a1a]">EBBS</span>
            <span className="hidden sm:inline border-l border-[#1a1a1a]/20 pl-4 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#5a5a40]">Exegesis Series</span>
          </div>

          {/* Center Tabs for Navigation */}
          <nav className="hidden md:flex space-x-6" id="desktop-nav">
            {[
              { id: 'commentary', label: 'Commentary' },
              { id: 'media', label: 'Library' },
              { id: 'results', label: 'Student evaluation' },
              { id: 'announcements', label: 'Announcements' }
            ].map(tab => (
              <button
                key={tab.id}
                id={`tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`text-[11px] font-bold uppercase tracking-widest hover:text-[#b87333] transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'underline decoration-1 underline-offset-4 text-[#1a1a1a]'
                    : 'text-[#1a1a1a]/65'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Right Side Info & Login */}
          <div className="flex items-center space-x-3" id="header-right-actions">
            
            {/* Database Sync Status Badge */}
            {currentUser?.role === 'admin' && (
              <button 
                id="db-status-badge"
                onClick={() => {
                  const switchMode = window.confirm(simulated 
                    ? "Would you like to reconnect to the live cloud database? Any changes saved in the simulator will remain locally on your browser." 
                    : "Would you like to switch to the Local Offline Simulator? This is useful for testing without Firestore permission limits and uses your browser's private local storage."
                  );
                  if (switchMode) {
                    localStorage.setItem('bible_study_force_simulation', simulated ? 'false' : 'true');
                    window.location.reload();
                  }
                }}
                className={`flex items-center space-x-1.5 px-3 py-1 text-[9px] uppercase font-mono font-bold tracking-wider transition-all hover:bg-[#1a1a1a]/5 hover:opacity-85 cursor-pointer ${
                  simulated 
                    ? 'bg-[#f5f5f0] text-[#5a5a40] border border-[#1a1a1a]/10' 
                    : 'bg-[#b87333]/10 text-[#b87333] border border-[#b87333]/35'
                }`}
                title={simulated ? "Click to switch to Cloud Mode" : "Click to switch to Local Simulator Mode"}
              >
                {simulated ? (
                  <>
                    <CloudOff className="h-2.5 w-2.5 text-[#5a5a40]" />
                    <span>Simulator</span>
                  </>
                ) : (
                  <>
                    <Cloud className="h-2.5 w-2.5 text-[#b87333] animate-pulse" />
                    <span>Cloud Live</span>
                  </>
                )}
              </button>
            )}

            {/* Simulated Role Switching Panel for easy testing */}
            {currentUser && (
              <button
                onClick={toggleSimulatedRole}
                id="toggle-sim-role"
                className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 bg-[#f5f5f0] border border-[#1a1a1a]/15 text-[#1a1a1a] text-[10px] font-bold uppercase tracking-wider hover:bg-[#1a1a1a] hover:text-white transition-all cursor-pointer"
                title="Toggle between Student and Administrator view"
              >
                <Shield className="h-3 w-3" />
                <span>View: {currentUser.role === 'admin' ? 'Admin' : 'Student'}</span>
              </button>
            )}

            {/* Current user auth state */}
            {currentUser && (
              <div className="flex items-center space-x-3" id="user-profile-badge">
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#1a1a1a]">{currentUser.name}</p>
                  <p className="text-[9px] text-[#5a5a40] font-mono">{currentUser.email}</p>
                </div>
                
                <button
                  onClick={handleLogout}
                  id="btn-logout"
                  className="text-[10px] font-bold uppercase tracking-widest border border-[#1a1a1a]/30 px-3 py-1.5 hover:bg-[#1a1a1a] hover:text-white text-[#1a1a1a]/80 transition-all cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline ml-1">Sign Out</span>
                </button>
              </div>
            )}

          </div>
        </div>
      </div>

    </header>
  );
}
