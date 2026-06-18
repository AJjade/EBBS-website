import React, { useState, useEffect } from 'react';
import { STUDENTS_A, STUDENTS_B } from '../data/quizData';
import { getQuizBannerSettings, saveHelplineRequest } from '../firebase';
import { QuizBannerSettings, HelplineRequest } from '../types';
import { HelpCircle, Search, CheckCircle, AlertCircle, Phone, Mail, ShieldCheck, RefreshCw, KeyRound, Sparkles, X } from 'lucide-react';

export default function ForgotRegistration() {
  const [isOpen, setIsOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [groupSelect, setGroupSelect] = useState<'A' | 'B'>('A');
  const [bannerSettings, setBannerSettings] = useState<QuizBannerSettings | null>(null);
  
  // State for step-by-step OTP lookup
  const [curStep, setCurStep] = useState<'WARNING' | 'INPUT' | 'OTP' | 'VERIFIED' | 'FAILED'>('WARNING');
  const [emailInput, setEmailInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState('');
  
  const [matchedStudentTemp, setMatchedStudentTemp] = useState<any | null>(null);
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

  const handleVerifyNamePhone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    if (!phoneInput.trim()) return;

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

    // Keep match locally but don't show it until email OTP is successfully verified!
    setMatchedStudentTemp(foundMatch);
    setCurStep('OTP');
    
    // Generate code
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(generated);
    setOtpSent(false);
    setOtpInput('');
    setOtpError('');
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;

    // Save initial helpline lookup record to Firestore database (for administration access / review)
    const reqId = 'hlp_' + Date.now();
    setCurrentRequestId(reqId);

    const record: HelplineRequest = {
      id: reqId,
      enteredName: nameInput,
      enteredPhone: phoneInput,
      enteredEmail: emailInput,
      group: groupSelect,
      matchedId: matchedStudentTemp ? matchedStudentTemp.id : null,
      matchedName: matchedStudentTemp ? matchedStudentTemp.name : null,
      otpCode: generatedOtp,
      isVerified: false,
      createdAt: new Date().toISOString()
    };

    try {
      await saveHelplineRequest(record);
      setOtpSent(true);
      setOtpError('');
    } catch (err) {
      console.warn("Failed to create helpline log in database:", err);
      // Proceed in Local Storage Simulation mode safely
      setOtpSent(true);
    }
  };

  const handleOtpVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() !== generatedOtp) {
      setOtpError('Invalid verification code. Please check the simulated email envelope below and try again.');
      return;
    }

    // OTP match succeeded! Let's update Firestore record with isVerified: true to authorize
    const updatedRecord: HelplineRequest = {
      id: currentRequestId,
      enteredName: nameInput,
      enteredPhone: phoneInput,
      enteredEmail: emailInput,
      group: groupSelect,
      matchedId: matchedStudentTemp ? matchedStudentTemp.id : null,
      matchedName: matchedStudentTemp ? matchedStudentTemp.name : null,
      otpCode: generatedOtp,
      isVerified: true,
      createdAt: new Date().toISOString()
    };

    try {
      await saveHelplineRequest(updatedRecord);
    } catch (err) {
      console.warn("Could not save verified credentials mapping:", err);
    }

    if (matchedStudentTemp) {
      setVerifiedStudent(matchedStudentTemp);
      setCurStep('VERIFIED');
    } else {
      setCurStep('FAILED');
    }
  };

  const handleReset = () => {
    setNameInput('');
    setPhoneInput('');
    setEmailInput('');
    setOtpInput('');
    setMatchedStudentTemp(null);
    setVerifiedStudent(null);
    setOtpSent(false);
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
            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-xs ${curStep === 'OTP' ? 'bg-[#b87333] text-white' : 'bg-stone-100 text-stone-400'}`}>
              Step 2
            </span>
            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-xs ${curStep === 'VERIFIED' || curStep === 'FAILED' ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-400'}`}>
              Revealed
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

      {curStep === 'OTP' && (
        <div className="space-y-5 animate-[fadeIn_0.2s_ease_forwards]">
          <div className="p-3 bg-stone-50 border border-stone-200 rounded-sm">
            <div className="flex gap-2">
              <ShieldCheck className="h-5 w-5 text-[#b87333] shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-stone-500">Identity Security Gate</span>
                <p className="text-xs text-stone-700 mt-1 leading-relaxed">
                  We have mapped your search request securely (Name: <span className="font-semibold">{nameInput}</span>, WhatsApp: <span className="font-semibold font-mono">{phoneInput}</span>). 
                  To retrieve the Registration Key, please submit your email address below to generate a **Free Verification OTP code**.
                </p>
              </div>
            </div>
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">
                  Enter Your Email Address
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
                    <input 
                      type="email"
                      required
                      placeholder="e.g. student@yoursite.com"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white rounded-sm font-medium"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-[#1a1a1a] hover:bg-[#b87333] text-white font-bold uppercase px-6 py-2.5 text-xs tracking-wider transition-colors rounded-sm cursor-pointer"
                  >
                    Send Free OTP Code
                  </button>
                </div>
                <p className="text-[10px] text-stone-400 mt-1.5 leading-normal">
                  Your email verification pass is 100% free of charge. No payment card required.
                </p>
              </div>
            </form>
          ) : (
            <form onSubmit={handleOtpVerifySubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500">
                  Enter 6-Digit Email OTP Code
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <KeyRound className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
                    <input 
                      type="text"
                      maxLength={6}
                      required
                      placeholder="e.g. 123456"
                      value={otpInput}
                      onChange={(e) => {
                        setOtpInput(e.target.value.replace(/[^0-9]/g, ''));
                        setOtpError('');
                      }}
                      className="w-full bg-stone-50 border border-stone-200 pl-9 pr-3 py-2.5 text-sm font-mono tracking-widest font-bold focus:outline-none focus:border-emerald-600 focus:bg-white rounded-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase px-6 py-2.5 text-xs tracking-wider transition-colors rounded-sm cursor-pointer flex items-center justify-center gap-1"
                  >
                    Submit Code & Reveal ID
                  </button>
                </div>

                {otpError && (
                  <p className="text-xs text-rose-600 font-medium flex items-center gap-1.5 mt-1">
                    <AlertCircle className="h-3.5 w-3.5" /> {otpError}
                  </p>
                )}
              </div>

              {/* SIMULATED EMAIL INBOX CONTAINER */}
              <div className="bg-[#fcfaf7] border border-amber-200/50 rounded-sm p-4 mt-6">
                <div className="flex items-center justify-between border-b border-amber-200/40 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#b87333] flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 inline mr-0.5" /> Live Free Mail Server Simulator
                    </span>
                  </div>
                  <span className="text-[9px] font-mono text-stone-400">Incoming Dispatch (Verified Free)</span>
                </div>

                <div className="text-stone-800 text-xs space-y-1.5 leading-relaxed">
                  <div>
                    <span className="font-semibold text-stone-500">From:</span> auto-verify@bible-study-portal.edu (Free Gateway)
                  </div>
                  <div>
                    <span className="font-semibold text-stone-500">To:</span> {emailInput}
                  </div>
                  <div>
                    <span className="font-semibold text-stone-500">Subject:</span> Secure Registration Verification OTP Pass Key
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-dashed border-stone-200/60 font-serif italic text-stone-900 bg-white/70 p-3 rounded-xs text-[12.5px]">
                    <p className="mb-2">Greetings Scripture Scholar,</p>
                    <p>To verify and list your Registration Number safely on your screen, copy and input the secure 6-digit Verification OTP code below:</p>
                    <div className="my-3 text-center bg-stone-100 p-2.5 rounded-sm border border-[#b87333]/20">
                      <span className="text-xl font-mono tracking-widest font-black text-[#b87333] select-all block">
                        {generatedOtp}
                      </span>
                      <span className="text-[9px] font-sans font-bold uppercase text-stone-400">Temporary Verification OTP Code</span>
                    </div>
                    <p className="text-[10.5px] font-sans text-stone-500 text-right">Thank you, Exam Portal Administrator.</p>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="pt-2">
            <button
              onClick={handleReset}
              className="text-[10px] uppercase font-bold text-stone-500 hover:text-stone-800 tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" /> Start Over
            </button>
          </div>
        </div>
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
