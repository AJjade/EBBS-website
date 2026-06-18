import React, { useState, useEffect } from 'react';
import { STUDENTS_A, STUDENTS_B } from '../data/quizData';
import { getQuizBannerSettings } from '../firebase';
import { QuizBannerSettings } from '../types';
import { HelpCircle, Search, CheckCircle, AlertCircle, Phone } from 'lucide-react';

export default function ForgotRegistration() {
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [groupSelect, setGroupSelect] = useState<'A' | 'B'>('A');
  const [bannerSettings, setBannerSettings] = useState<QuizBannerSettings | null>(null);
  
  const [verifiedStudent, setVerifiedStudent] = useState<any | null>(null);
  const [searchAttempted, setSearchAttempted] = useState(false);

  useEffect(() => {
    async function loadBanner() {
      const s = await getQuizBannerSettings();
      setBannerSettings(s);
    }
    loadBanner();
  }, []);

  const normalizeString = (str: string): string => {
    if (!str) return '';
    return str
      .toLowerCase()
      // Remove common pre/suffixes like mr., mrs., miss., baby, dr., etc.
      .replace(/\b(mr|mrs|miss|dr|baby)\.?\b/gi, '')
      // Remove standard single-letter initials followed by dot or space
      .replace(/\b[a-z]\.?\s/gi, ' ')
      .replace(/\s\b[a-z]\.?$/gi, ' ')
      // Clean non-alphanumeric chars
      .replace(/[^a-z0-9\s]/gi, '')
      .trim()
      .replace(/\s+/g, ' '); // collapse extra spaces
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchAttempted(true);
    setVerifiedStudent(null);

    const normQuery = normalizeString(nameInput);
    if (!normQuery) return;

    const sourceGroup = groupSelect === 'A' ? STUDENTS_A : STUDENTS_B;
    let foundMatch: any = null;

    // Search keys inside students list
    for (const id of Object.keys(sourceGroup)) {
      const record = sourceGroup[Number(id)];
      const normRecord = normalizeString(record.name);

      // Match if the query is a subset of the record or vice-versa
      if (normRecord.includes(normQuery) || normQuery.includes(normRecord)) {
        foundMatch = record;
        break;
      }
    }

    if (foundMatch) {
      setVerifiedStudent(foundMatch);
    }
  };

  const hasConfiguredSupport = bannerSettings?.whatsappEnabled && bannerSettings?.whatsappNumber;
  const cleanedAdminPhone = bannerSettings?.whatsappNumber ? bannerSettings.whatsappNumber.replace(/[^0-9]/g, '') : '';

  // WhatsApp click handler
  const handleSupportWhatsAppClick = () => {
    if (!cleanedAdminPhone) return;
    const textStr = `Hello! I am trying to verify my registration details on the exam portal.\nMy Name: ${nameInput}\nMy Contact Phone: ${phoneInput}\nGroup: Group ${groupSelect}\n\nPlease help me retrieve my Registration Number.`;
    window.open(`https://wa.me/${cleanedAdminPhone}?text=${encodeURIComponent(textStr)}`, '_blank');
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white border border-stone-200 shadow-xs p-5 sm:p-6 text-left mt-8">
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 bg-emerald-50 text-emerald-700 rounded-sm">
          <HelpCircle className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-serif italic font-bold text-lg text-stone-950">Forgot Registration ID Helpline</h3>
          <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
            Verify your registration instantly using your registered name or text admin via WhatsApp support.
          </p>
        </div>
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">Your Name</label>
            <input 
              type="text"
              required
              placeholder="e.g. Joshua Nathan"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setSearchAttempted(false);
              }}
              className="w-full bg-stone-50 border border-stone-200 p-2.5 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white rounded-sm font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">WhatsApp Number (Optional)</label>
            <input 
              type="text"
              placeholder="e.g. 9876543210"
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value);
                setSearchAttempted(false);
              }}
              className="w-full bg-stone-50 border border-stone-200 p-2.5 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white rounded-sm font-mono"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-6">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-stone-500">Your Exam Group</span>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-stone-700 select-none">
                <input 
                  type="radio"
                  name="userGrp"
                  checked={groupSelect === 'A'}
                  onChange={() => {
                    setGroupSelect('A');
                    setSearchAttempted(false);
                  }}
                  className="rounded-full text-emerald-600 focus:ring-emerald-500 border-stone-200"
                />
                Kids (Group A)
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-stone-700 select-none">
                <input 
                  type="radio"
                  name="userGrp"
                  checked={groupSelect === 'B'}
                  onChange={() => {
                    setGroupSelect('B');
                    setSearchAttempted(false);
                  }}
                  className="rounded-full text-emerald-600 focus:ring-emerald-500 border-stone-200"
                />
                Adults (Group B)
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto bg-[#1a1a1a] hover:bg-[#b87333] tracking-wider text-white px-6 py-2.5 text-xs font-bold uppercase rounded-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Search className="h-4 w-4" /> Verify Details
          </button>
        </div>
      </form>

      {searchAttempted && (
        <div className="mt-4 animate-[fadeIn_0.2s_ease_forwards]">
          {verifiedStudent ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-sm flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Registration Verified</span>
                <div className="text-sm font-bold text-stone-900 mt-1">Hello, {verifiedStudent.name}!</div>
                <p className="text-xs text-stone-600 mt-1">We matched your search details correctly. Please copy your key number below:</p>
                <div className="mt-3 bg-white border border-emerald-300 p-3 rounded-sm flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
                  <div>
                    <span className="block text-[8px] uppercase tracking-widest text-[#5a5a40] font-bold">Your Verification ID</span>
                    <span className="text-lg font-mono font-bold text-[#b87333] select-all">{verifiedStudent.id}</span>
                  </div>
                  <div className="text-xs text-stone-500 bg-stone-50 px-2 py-1 rounded-sm border border-stone-200">
                    Use this ID to login & track your transcripts.
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-sm">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800">Verification Match Failed</span>
                  <p className="text-xs text-stone-700 mt-1.5 leading-relaxed">
                    Could not find anyone named <strong className="font-semibold">"{nameInput}"</strong> in our Group {groupSelect} registry list. Please make sure the spelling is similar to your registered name.
                  </p>
                  
                  {hasConfiguredSupport && (
                    <div className="mt-4 pt-3 border-t border-rose-200/50">
                      <p className="text-xs text-stone-500 leading-relaxed max-w-lg mb-3">
                        Don't worry! You can text our administrator directly on WhatsApp. We will lookup your registration details manually and help you get started immediately.
                      </p>
                      <a
                        href={`https://wa.me/${cleanedAdminPhone}?text=${encodeURIComponent(`Hello! I am trying to verify my registration details on the exam portal.\nMy Name: ${nameInput}\nMy Contact Phone: ${phoneInput || '(Not provided)'}\nGroup: Group ${groupSelect}\n\nPlease help me retrieve my Registration Number.`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 font-bold uppercase tracking-wider text-[10.5px] rounded-sm transition-all duration-200 items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Phone className="h-3.5 w-3.5" /> Contact Admin on WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
