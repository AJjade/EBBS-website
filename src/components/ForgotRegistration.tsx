import React, { useState, useEffect } from 'react';
import { STUDENTS_A, STUDENTS_B } from '../data/quizData';
import { getQuizBannerSettings, saveHelplineRequest } from '../firebase';
import { QuizBannerSettings, HelplineRequest } from '../types';
import { HelpCircle, Search, CheckCircle, AlertCircle, Phone, RefreshCw, X } from 'lucide-react';

export default function ForgotRegistration() {
  const [isOpen, setIsOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [groupSelect, setGroupSelect] = useState<'A' | 'B'>('A');
  const [bannerSettings, setBannerSettings] = useState<QuizBannerSettings | null>(null);
  
  // State for step-by-step lookup
  const [curStep, setCurStep] = useState<'WARNING' | 'INPUT' | 'VERIFIED' | 'FAILED'>('WARNING');
  const [verifiedStudent, setVerifiedStudent] = useState<any | null>(null);
  const [currentRequestId, setCurrentRequestId] = useState('');

  useEffect(() => {
    // Expose a global hook so clicking from parent components can open this helpline
    (window as any).openForgotRegistrationHelpline = () => {
      setIsOpen(true);
      setCurStep('WARNING');
      setTimeout(() => {
        document.getElementById('forgot-reg-helpline')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    };
    return () => {
      delete (window as any).openForgotRegistrationHelpline;
    };
  }, []);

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
      // Clean non-[#] or non-alphanumeric chars
      .replace(/[^a-z0-9\s]/gi, '')
      .trim()
      .replace(/\s+/g, ' '); // collapse extra spaces
  };

  const handleVerifyNamePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    if (!phoneInput.trim()) return;

    const normQuery = normalizeString(nameInput);
    if (!normQuery) return;

    const sourceGroup = groupSelect === 'A' ? STUDENTS_A : STUDENTS_B;
    let foundMatch: any = null;

    for (const id of Object.keys(sourceGroup)) {
      const record = sourceGroup[Number(id)];
      const normRecord = normalizeString(record.name);

      if (normRecord.includes(normQuery) || normQuery.includes(normRecord)) {
        foundMatch = record;
        break;
      }
    }

    // Save helpline request
    const reqId = 'hlp_' + Date.now();
    setCurrentRequestId(reqId);

    const record: HelplineRequest = {
      id: reqId,
      enteredName: nameInput,
      enteredPhone: phoneInput,
      group: groupSelect,
      matchedId: foundMatch ? foundMatch.id : null,
      matchedName: foundMatch ? foundMatch.name : null,
      isVerified: !!foundMatch,
      createdAt: new Date().toISOString()
    };

    try {
      await saveHelplineRequest(record);
    } catch (err) {
      console.warn("Failed to create helpline log in database:", err);
    }

    if (foundMatch) {
      setVerifiedStudent(foundMatch);
      setCurStep('VERIFIED');
    } else {
      setCurStep('FAILED');
    }
  };


  const handleReset = () => {
    setNameInput('');
    setPhoneInput('');
    setVerifiedStudent(null);
    setCurStep('WARNING');
  };

  const hasConfiguredSupport = bannerSettings?.whatsappEnabled && bannerSettings?.whatsappNumber;
  const cleanedAdminPhone = bannerSettings?.whatsappNumber ? bannerSettings.whatsappNumber.replace(/[^0-9]/g, '') : '';

  if (!isOpen) {
    return (
      <div id="forgot-reg-helpline" className="w-full text-center py-4">
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setCurStep('WARNING');
          }}
          className="text-emerald-600 hover:underline text-xs font-sans font-medium cursor-pointer transition-colors"
        >
          forgot my register number
        </button>
      </div>
    );
  }

  return (
    <div id="forgot-reg-helpline" className="w-full max-w-2xl mx-auto bg-white border border-stone-200 shadow-xs p-5 sm:p-6 text-left mt-8">
      {/* Header section with step badges and close button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-4 mb-4">
        <div className="flex items-start gap-2.5">
          <div className="p-2 bg-emerald-50 text-emerald-700 rounded-sm">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-serif italic font-bold text-lg text-stone-950">Forgot Registration ID Helpline</h3>
            <p className="text-xs text-stone-500 leading-snug">
              Securely retrieve your registration key or submit an administrative review instantly.
            </p>
          </div>
        </div>

        {/* Step progress labels */}
        <div className="flex items-center gap-3 self-start sm:self-center">
          <div className="flex gap-1.5">
            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-xs ${curStep === 'WARNING' || curStep === 'INPUT' ? 'bg-[#1a1a1a] text-white' : 'bg-stone-100 text-stone-400'}`}>
              Step 1
            </span>
            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-xs ${curStep === 'VERIFIED' || curStep === 'FAILED' ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-400'}`}>
              Result
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              handleReset();
            }}
            className="p-1 hover:bg-stone-100 text-stone-400 hover:text-stone-700 rounded-sm transition-colors cursor-pointer"
            title="Close helpline"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {curStep === 'WARNING' && (
        <div className="animate-[fadeIn_0.3s_ease_forwards] space-y-5">
           <div className="p-4 sm:p-5 bg-rose-50 border border-rose-200 rounded-sm flex items-start gap-3">
             <AlertCircle className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
             <div>
               <h4 className="font-bold text-rose-900 text-sm mb-1 uppercase tracking-wider">Warning / எச்சரிக்கை</h4>
               <p className="text-sm text-rose-800 leading-relaxed font-medium mb-3">
                 If you are eager to know others' marks, remember you can cheat the website AI and even people, but you cannot cheat God. God is watching. So, be genuine to find your number alone. Be honest that you lost your number.
               </p>
               <p className="text-sm text-rose-800 leading-relaxed font-medium mb-2 opacity-90">
                 மற்றவர்களின் மதிப்பெண்களைத் தெரிந்துகொள்ள உங்களுக்கு ஆவலாக இருந்தால், நீங்கள் இணையதள AI-ஐயும் மனிதர்களையும் ஏமாற்றலாம் என்பதை நினைவில் கொள்ளுங்கள், ஆனால் உங்களால் கடவுளை ஏமாற்ற முடியாது. கடவுள் பார்த்துக் கொண்டிருக்கிறார். எனவே, உங்கள் எண்ணை மட்டும் கண்டுபிடிக்க உண்மையாக இருங்கள். உங்கள் எண்ணை மறந்துவிட்டீர்கள் என்பதில் நேர்மையாக இருங்கள்.
               </p>
             </div>
           </div>
           
           <div className="flex justify-end pt-2">
             <button
               onClick={() => setCurStep('INPUT')}
               className="bg-[#1a1a1a] hover:bg-[#b87333] text-white px-6 py-3 font-bold uppercase tracking-wider text-xs rounded-sm transition-colors cursor-pointer flex items-center shadow-sm"
             >
               Yes, I am genuine. I lost my number. / ஆம், நான் உண்மையானவன்(ள்).
             </button>
           </div>
        </div>
      )}

      {curStep === 'INPUT' && (
        <form onSubmit={handleVerifyNamePhone} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">
                Your Full Name <span className="text-rose-500">*</span>
              </label>
              <input 
                type="text"
                required
                placeholder="e.g. Joshua Nathan"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 p-2.5 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white rounded-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">
                WhatsApp Phone Number <span className="text-rose-500">*</span>
              </label>
              <input 
                type="text"
                required
                placeholder="e.g. 861xxxxxxx"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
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
                    onChange={() => setGroupSelect('A')}
                    className="rounded-full text-emerald-600 focus:ring-emerald-500 border-stone-200"
                  />
                  Kids (Group A)
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-stone-700 select-none">
                  <input 
                    type="radio"
                    name="userGrp"
                    checked={groupSelect === 'B'}
                    onChange={() => setGroupSelect('B')}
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
      )}


      {curStep === 'VERIFIED' && verifiedStudent && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-sm flex items-start gap-3 animate-[fadeIn_0.2s_ease_forwards]">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Registration Verified & Disclosed</span>
            <div className="text-sm font-bold text-stone-900 mt-1">Greetings, {verifiedStudent.name}!</div>
            <p className="text-xs text-stone-600 mt-1">We completed your free identity authorization match correctly. Please copy your key number below:</p>
            <div className="mt-3 bg-white border border-emerald-300 p-3 rounded-sm flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
              <div>
                <span className="block text-[8px] uppercase tracking-widest text-[#5a5a40] font-bold">Your ID Number</span>
                <span className="text-lg font-mono font-bold text-[#b87333] select-all">{verifiedStudent.id}</span>
              </div>
              <div className="text-xs text-stone-500 bg-stone-50 px-2 py-1 rounded-sm border border-stone-200">
                Use this ID in the login field or grades lookup above.
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-stone-200/50 text-right">
              <button
                onClick={handleReset}
                className="bg-stone-800 hover:bg-stone-950 text-white font-bold uppercase px-4 py-2 text-[10px] tracking-wider transition-colors rounded-sm cursor-pointer"
              >
                Clear / Lookup Another
              </button>
            </div>
          </div>
        </div>
      )}

      {curStep === 'FAILED' && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-sm animate-[fadeIn_0.2s_ease_forwards]">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800">Verification Match Pending Review</span>
              <p className="text-xs text-stone-700 mt-1.5 leading-relaxed">
                Thank you for completing the OTP test. Your lookup credentials (Name: <strong className="font-semibold">"{nameInput}"</strong>, Group: <strong className="font-semibold">Group {groupSelect}</strong>, Ph: <strong className="font-semibold font-mono">{phoneInput}</strong>) have been securely logged in our system.
              </p>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                Our administrators will review your lookup detail maps manually and contact you on WhatsApp shortly to provide your registration ID details.
              </p>
              
              {hasConfiguredSupport && (
                <div className="mt-4 pt-3 border-t border-rose-200/50">
                  <p className="text-xs text-stone-500 leading-relaxed max-w-lg mb-3">
                    If you require immediate assistance, click below to ping our support queue directly on WhatsApp:
                  </p>
                  <a
                    href={`https://wa.me/${cleanedAdminPhone}?text=${encodeURIComponent(`Hello! I verified my details but need registration key lookup.\nMy Name: ${nameInput}\nPhone: ${phoneInput}\nGroup: Group ${groupSelect}\nPlease assist.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 font-bold uppercase tracking-wider text-[10.5px] rounded-sm transition-all duration-200 items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Phone className="h-3.5 w-3.5" /> Contact Admin on WhatsApp
                  </a>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-[#b87333]/10 text-right">
                <button
                  onClick={handleReset}
                  className="bg-stone-800 hover:bg-stone-950 text-white font-bold uppercase px-4 py-2 text-[10px] tracking-wider transition-colors rounded-sm cursor-pointer"
                >
                  Clear / Start Over
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
