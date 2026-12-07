import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { OfflineTestSet, OfflineStudentResult, isCorrectAnswer, isCorrectWrittenAnswer } from '../types';
import { getOfflineTestSets, saveOfflineTestSet, removeOfflineTestSet, getOfflineStudentResults, saveOfflineStudentResult, removeOfflineStudentResult } from '../firebase';
import {
  isPocketBaseEnabled,
  isPocketBaseAdminAuthenticated,
  loginPocketBaseAdmin,
  subscribePocketBaseAdminAuth,
  formatPocketBaseError,
} from '../pocketbase';
import { Trash2, Edit2, Save, X, Plus, Upload, CheckCircle2, Settings, Download, Lock } from 'lucide-react';

const convertGoogleSheetUrl = (url: string): string => {
  let cleanUrl = url.trim();
  
  // 1. Check if it's a published web page (HTML or general pub link)
  if (cleanUrl.includes('docs.google.com/spreadsheets/d/e/2PACX-')) {
    // If it has '/pubhtml', convert it to '/pub?output=csv'
    if (cleanUrl.includes('/pubhtml')) {
      cleanUrl = cleanUrl.replace(/\/pubhtml([?#].*)?$/, '/pub?output=csv');
    } else if (!cleanUrl.includes('output=csv')) {
      // If it ends with /pub but does not have ?output=csv
      if (cleanUrl.includes('/pub')) {
        cleanUrl = cleanUrl.replace(/\/pub([?#].*)?$/, '/pub?output=csv');
      } else {
        if (cleanUrl.includes('?')) {
          cleanUrl += '&output=csv';
        } else {
          cleanUrl += '?output=csv';
        }
      }
    }
  } 
  // 2. Check if it's a standard editable/viewable sheet link (containing /spreadsheets/d/SPREADSHEET_ID)
  else if (cleanUrl.includes('docs.google.com/spreadsheets/d/')) {
    const match = cleanUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      const docId = match[1];
      cleanUrl = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv`;
    }
  }
  
  return cleanUrl;
};

export default function OfflineTestManager() {
  const [testSets, setTestSets] = useState<OfflineTestSet[]>([]);
  const [selectedTestSetId, setSelectedTestSetId] = useState<string>('');
  const [results, setResults] = useState<OfflineStudentResult[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [isCreatingTestSet, setIsCreatingTestSet] = useState(false);
  const [editingTestSetId, setEditingTestSetId] = useState<string | null>(null);
  
  const [newTestTitle, setNewTestTitle] = useState('');
  const [newTestType, setNewTestType] = useState<'mcq' | 'written' | 'pregraded_written'>('mcq');
  const [newTestMaxScoreOverride, setNewTestMaxScoreOverride] = useState<number | ''>('');
  const [newTestQuestions, setNewTestQuestions] = useState('');
  const [newTestAnswerKey, setNewTestAnswerKey] = useState('');

  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});

  const [overridingResultId, setOverridingResultId] = useState<string | null>(null);
  const [overrideForm, setOverrideForm] = useState({ score: 0, maxScore: 100 });

  const [sortOrder, setSortOrder] = useState<'desc' | 'asc' | 'none'>('desc');
  const [sheetUrl, setSheetUrl] = useState('');
  const [pbAdminConnected, setPbAdminConnected] = useState<boolean>(() => isPocketBaseAdminAuthenticated());
  const [pbEmail, setPbEmail] = useState('');
  const [pbPassword, setPbPassword] = useState('');
  const [pbAuthLoading, setPbAuthLoading] = useState(false);
  const [pbAuthError, setPbAuthError] = useState('');

  useEffect(() => {
    fetchTestSets();
    const unsubscribe = subscribePocketBaseAdminAuth((authed) => {
      setPbAdminConnected(authed);
      if (authed) {
        fetchTestSets();
      } else {
        setTestSets([]);
        setSelectedTestSetId('');
        setResults([]);
      }
    });
    return unsubscribe;
  }, []);

  const handlePocketBaseUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPbAuthLoading(true);
    setPbAuthError('');
    try {
      await loginPocketBaseAdmin(pbEmail, pbPassword);
      setPbPassword('');
      setPbAdminConnected(true);
      await fetchTestSets();
    } catch (err: any) {
      setPbAuthError(formatPocketBaseError(err));
    } finally {
      setPbAuthLoading(false);
    }
  };

  useEffect(() => {
    if (selectedTestSetId) {
      fetchResults(selectedTestSetId);
      const testSet = testSets.find(t => t.id === selectedTestSetId);
      if (testSet?.sheetUrl) {
        setSheetUrl(testSet.sheetUrl);
      } else {
        setSheetUrl('');
      }
    } else {
      setResults([]);
      setSheetUrl('');
    }
  }, [selectedTestSetId, testSets]);

  const fetchTestSets = async () => {
    const data = await getOfflineTestSets();
    setTestSets(data);
  };

  const fetchResults = async (testSetId: string) => {
    const data = await getOfflineStudentResults(testSetId);
    setResults(data);
  };

  const parseTextOptions = (rawText: string) => {
    const lines = rawText.split('\n').map(l => l.trim()).filter(l => l);
    const parsed: Record<number, { correctAnswer: string; explanation?: string }> = {};
    for (const line of lines) {
      const lineMatch = line.match(/^(?:###\s*)?(?:Q)?(\d+)[\-\.\)\s]+(.+)$/i);
      if (lineMatch) {
        const qNum = parseInt(lineMatch[1]);
        const remainder = lineMatch[2].trim();
        
        // Separate answer and explanation if there is a colon (:)
        let ansPart = remainder;
        let explanation: string | undefined = undefined;
        
        const colonIdx = remainder.indexOf(':');
        if (colonIdx !== -1) {
          ansPart = remainder.substring(0, colonIdx).trim();
          explanation = remainder.substring(colonIdx + 1).trim();
        } else {
          // If no colon, see if there is a dash that acts as explanation separator.
          // e.g. "A - explanation text" or "A, B - explanation text"
          const dashMatch = remainder.match(/^([A-D\s\,\;\/\-\|]+(?:or\s+)?[A-D\s\,\;\/\-\|]*)\s+-\s+(.+)$/i);
          if (dashMatch) {
            ansPart = dashMatch[1].trim();
            explanation = dashMatch[2].trim();
          }
        }
        
        parsed[qNum] = {
          correctAnswer: ansPart.trim(),
          explanation: explanation
        };
      }
    }
    return parsed;
  };

  const calculateScore = (answers: Record<string, string>, internals: Record<string, number>, testSet: OfflineTestSet) => {
    let offlineScore = 0;
    testSet.questions.forEach((q: any, idx) => {
       const qKey = `Q${q.qNum || (idx + 1)}`;
       const rawAns = answers[qKey];
       
       if (testSet.testType === 'written') {
         if (rawAns && isCorrectWrittenAnswer(rawAns, q.correctAnswer)) {
           offlineScore++;
         }
       } else {
         const ans = rawAns?.toUpperCase();
         if (ans && isCorrectAnswer(ans, q.correctAnswer)) {
           offlineScore++;
         }
       }
    });

    const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);
    return { offlineScore, totalScore: offlineScore + internalsTotal };
  };

  const handleCreateTestSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestTitle.trim()) return alert("Title is required");
    
    // Parse Questions
    const questionsMatch = newTestQuestions.match(/###\s*(\d+)\.[\s\S]*?(?=(?:###\s*\d+\.|$))/gi);
    const parsedQuestions: any[] = [];
    
    if (questionsMatch) {
      questionsMatch.forEach(qm => {
        const lines = qm.split('\n').map(l => l.trim()).filter(l => l);
        const numMatch = lines[0].match(/###\s*(\d+)\./i);
        if (!numMatch) return;
        const number = parseInt(numMatch[1]);
        const text = lines[0].replace(/###\s*\d+\.\s*/i, '').trim();
        const aMatch = lines.find(l => l.toUpperCase().startsWith('A)'));
        const bMatch = lines.find(l => l.toUpperCase().startsWith('B)'));
        const cMatch = lines.find(l => l.toUpperCase().startsWith('C)'));
        const dMatch = lines.find(l => l.toUpperCase().startsWith('D)'));
        
        parsedQuestions[number] = {
          text,
          options: {
            A: aMatch ? aMatch.substring(2).trim() : '',
            B: bMatch ? bMatch.substring(2).trim() : '',
            C: cMatch ? cMatch.substring(2).trim() : '',
            D: dMatch ? dMatch.substring(2).trim() : '',
          }
        };
      });
    } else {
      // Fallback for simple line-by-line parsing if the strict format isn't used
      const lines = newTestQuestions.split('\n').map(l => l.trim()).filter(l => l);
      for (const line of lines) {
        const match = line.match(/^(?:###\s*)?(?:Q)?(\d+)[\-\.\)\s]+(.+)$/i);
        if (match) {
           parsedQuestions[parseInt(match[1])] = { text: match[2] };
        }
      }
    }

    const parsedAnswers = parseTextOptions(newTestAnswerKey);

    const questions: any[] = [];
    
    // Support up to 150 questions, based on whatever is provided
    for (let i = 1; i <= 150; i++) {
       const qObj = parsedQuestions[i];
       const aObj = parsedAnswers[i];
       if (newTestType === 'pregraded_written') {
         if (qObj) {
           questions.push({ 
             qNum: i,
             text: qObj.text, 
             options: qObj.options || {},
             correctAnswer: '',
             explanation: ''
           });
         }
       } else {
         if (qObj && aObj) {
           questions.push({ 
             qNum: i,
             text: qObj.text, 
             options: qObj.options,
             correctAnswer: newTestType === 'written' ? aObj.correctAnswer : aObj.correctAnswer.toUpperCase(),
             explanation: aObj.explanation || ''
           });
         }
       }
    }

    if (newTestType !== 'pregraded_written' && questions.length === 0 && (newTestQuestions.trim() !== '' || newTestAnswerKey.trim() !== '')) {
      return alert("Could not parse any questions/answers. Please ensure format is like '1. text' or '1-A'.");
    }

    setLoading(true);
    const newTestSet: OfflineTestSet = {
      id: editingTestSetId || Date.now().toString(),
      title: newTestTitle.trim(),
      testType: newTestType,
      maxScoreOverride: newTestMaxScoreOverride ? Number(newTestMaxScoreOverride) : undefined,
      questions,
      createdAt: editingTestSetId ? (testSets.find(t => t.id === editingTestSetId)?.createdAt || new Date().toISOString()) : new Date().toISOString()
    };

    await saveOfflineTestSet(newTestSet);
    
    if (editingTestSetId && newTestSet.testType !== 'pregraded_written') {
      const existingResults = await getOfflineStudentResults(newTestSet.id);
      for (const r of existingResults) {
        const { offlineScore, totalScore } = calculateScore(r.answers || (r as any).offlineAnswers || {}, r.internals || {}, newTestSet);
        r.offlineScore = offlineScore;
        r.totalScore = totalScore;
        await saveOfflineStudentResult(r);
      }
      await fetchResults(newTestSet.id);
    }
    
    await fetchTestSets();
    setIsCreatingTestSet(false);
    setEditingTestSetId(null);
    setNewTestTitle('');
    setNewTestMaxScoreOverride('');
    setNewTestQuestions('');
    setNewTestAnswerKey('');
    setSelectedTestSetId(newTestSet.id);
    setLoading(false);
  };

  const handleDeleteTestSet = async (id: string) => {
    if (!confirm("Are you sure you want to delete this test set and all its results?")) return;
    setLoading(true);
    await removeOfflineTestSet(id);
    const testResults = await getOfflineStudentResults(id);
    for (const r of testResults) {
      await removeOfflineStudentResult(r.id);
    }
    if (selectedTestSetId === id) setSelectedTestSetId('');
    await fetchTestSets();
    setLoading(false);
  };

  const handleEditTestSet = (id: string) => {
    const testSet = testSets.find(t => t.id === id);
    if (!testSet) return;
    
    setNewTestTitle(testSet.title);
    setNewTestType(testSet.testType || 'mcq');
    setNewTestMaxScoreOverride(testSet.maxScoreOverride || '');
    
    const qText = testSet.questions.map((q: any) => {
      let str = `### ${q.qNum || ''}. ${q.text}\n\n`;
      if (q.options && (q.options.A || q.options.B || q.options.C || q.options.D)) {
         if (q.options.A) str += `A) ${q.options.A}\n`;
         if (q.options.B) str += `B) ${q.options.B}\n`;
         if (q.options.C) str += `C) ${q.options.C}\n`;
         if (q.options.D) str += `D) ${q.options.D}\n`;
      }
      return str.trim();
    }).join('\n');
    
    setNewTestQuestions(qText);
    
    if (testSet.testType === 'pregraded_written') {
      setNewTestAnswerKey('');
    } else {
      const aText = testSet.questions.map((q: any) => `${q.qNum || ''}-${q.correctAnswer}${q.explanation ? `: ${q.explanation}` : ''}`).join('\n');
      setNewTestAnswerKey(aText);
    }
    
    setEditingTestSetId(id);
    setIsCreatingTestSet(true);
  };

  const processCSVData = async (parsedData: any[], testSet: OfflineTestSet) => {
    let count = 0;
    if (!parsedData || parsedData.length === 0) return 0;

    // Detect if CSV is pre-graded written
    let isPregraded = testSet.testType === 'pregraded_written';
    if (!isPregraded) {
      for (const row of parsedData.slice(0, 10)) {
        if (!row) continue;
        const keys = Object.keys(row).map(k => k.trim().toLowerCase());
        const hasQStatus = keys.some(k => /^q\d+_status$/i.test(k));
        const hasQKey = keys.some(k => /^q\d+_key$/i.test(k));
        const hasScore = keys.some(k => k === 'score' || k === 'mark' || k === 'marks');
        const hasMax = keys.some(k => k === 'max score' || k === 'maxscore' || k === 'maximum score' || k === 'out of');
        if (hasQStatus || hasQKey || (hasScore && hasMax)) {
          isPregraded = true;
          break;
        }
      }
    }

    // Standard columns that must never be treated as custom internal scores
    const standardIgnoreKeys = new Set([
      'index', 's.no', 'sno', 'sl no', 'sl.no', 'serial no', 'serial number', 'row',
      'reg. no.', 'registrationnumber', 'reg no', 'reg.no', 'regno', 'id', 'registration no', 'reg_no',
      'name', 'student name', 'studentname',
      'timestamp', 'date',
      'score', 'mark', 'marks',
      'max score', 'maxscore', 'maximum score', 'max_score', 'out of',
      'total score', 'totalscore', 'total'
    ]);

    let detectedMaxScore: number | undefined = testSet.maxScoreOverride;

    for (const row of parsedData) {
      if (!row) continue;
      
      // Normalize row keys to lower-case and trimmed strings
      const normalizedRow: Record<string, string> = {};
      Object.keys(row).forEach(key => {
        if (key) {
          normalizedRow[key.trim().toLowerCase()] = (row[key] || '').toString().trim();
        }
      });

      // Attempt to find registration number under various names
      const regNo = normalizedRow['reg. no.'] || 
                    normalizedRow['registrationnumber'] || 
                    normalizedRow['reg no'] || 
                    normalizedRow['reg.no'] ||
                    normalizedRow['regno'] || 
                    normalizedRow['registration no'] ||
                    normalizedRow['reg_no'] ||
                    normalizedRow['id'];
                    
      // Attempt to find student name
      const name = normalizedRow['name'] || 
                   normalizedRow['student name'] || 
                   normalizedRow['studentname'];

      if (!regNo) {
        console.warn("Skipping row due to missing registration number:", row);
        continue;
      }

      let internals: Record<string, number> = {};
      let internalsMax: Record<string, number> = {};
      let answers: Record<string, string> = {};
      let correctAnswers: Record<string, string> = {};
      let answerStatuses: Record<string, string> = {};
      let offlineScore = 0;
      let totalScore = 0;
      let rowMaxScore: number | undefined = undefined;

      if (isPregraded) {
        // Direct score from CSV
        const rawScore = normalizedRow['score'] || normalizedRow['marks'] || normalizedRow['mark'] || '';
        if (rawScore.includes('/')) {
          const parts = rawScore.split('/');
          offlineScore = parseFloat(parts[0]) || 0;
          if (parts.length > 1) rowMaxScore = parseFloat(parts[1]) || undefined;
        } else if (rawScore) {
          offlineScore = parseFloat(rawScore) || 0;
        }

        // Direct max score from CSV
        const rawMax = normalizedRow['max score'] || normalizedRow['maxscore'] || normalizedRow['maximum score'] || normalizedRow['out of'] || normalizedRow['max_score'] || '';
        if (rawMax) {
          rowMaxScore = parseFloat(rawMax.split('/')[0]) || undefined;
        }
        if (!rowMaxScore) {
          rowMaxScore = testSet.maxScoreOverride || (testSet.questions && testSet.questions.length > 0 ? testSet.questions.length : 50);
        }
        if (rowMaxScore && !detectedMaxScore) {
          detectedMaxScore = rowMaxScore;
        }

        Object.keys(row).forEach(key => {
          if (!key) return;
          const val = (row[key] || '').toString().trim();
          const lowerKey = key.trim().toLowerCase();

          if (lowerKey.match(/^q\d+$/i)) {
            // Keep student's exact unedited answer
            answers[lowerKey.toUpperCase()] = val;
          } else if (lowerKey.match(/^q\d+_key$/i)) {
            const baseQ = lowerKey.replace(/_key$/i, '').toUpperCase();
            correctAnswers[baseQ] = val;
          } else if (lowerKey.match(/^q\d+_status$/i)) {
            const baseQ = lowerKey.replace(/_status$/i, '').toUpperCase();
            let norm = val;
            const l = val.toLowerCase();
            if (l === 'correct') norm = 'Correct';
            else if (l === 'incorrect') norm = 'Incorrect';
            else if (l === 'blank') norm = 'Blank';
            else if (l === 'unclear') norm = 'Unclear';
            else if (norm.length > 0) norm = norm.charAt(0).toUpperCase() + norm.slice(1);
            answerStatuses[baseQ] = norm;
          } else if (standardIgnoreKeys.has(lowerKey) || lowerKey.startsWith('q')) {
            // Never put standard identifiers or Q-related columns into internals
            return;
          } else {
            // Genuine extra internal column if any exists
            if (!val) return;
            
            let colName = key.trim();
            let colMax: number | undefined = undefined;
            const headerMatch = colName.match(/^(.*?)\s*[\(\/\[]\s*(\d+(?:\.\d+)?)\s*[\)\]]?$/);
            if (headerMatch) {
              colName = headerMatch[1].trim();
              colMax = parseFloat(headerMatch[2]);
            }

            const parts = val.split('/');
            const numVal = parseFloat(parts[0]);
            if (!isNaN(numVal)) {
              let cellMax: number | undefined = undefined;
              if (parts.length > 1) {
                const parsed = parseFloat(parts[1]);
                if (!isNaN(parsed)) cellMax = parsed;
              }
              const finalMax = cellMax !== undefined ? cellMax : (colMax !== undefined ? colMax : 50);
              internals[colName] = numVal;
              internalsMax[colName] = finalMax;
            }
          }
        });

        const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);
        totalScore = offlineScore + internalsTotal;
      } else {
        // Standard MCQ or Written Exam
        Object.keys(row).forEach(key => {
          if (!key) return;
          const val = (row[key] || '').toString().trim();
          const lowerKey = key.trim().toLowerCase();
          
          if (standardIgnoreKeys.has(lowerKey)) {
            return;
          }

          if (lowerKey.match(/^q\d+$/i)) {
            answers[lowerKey.toUpperCase()] = testSet.testType === 'written' ? val : val.toUpperCase();
          } else if (lowerKey.startsWith('q')) {
            return;
          } else {
            if (!val) return;
            
            let colName = key.trim();
            let colMax: number | undefined = undefined;
            const headerMatch = colName.match(/^(.*?)\s*[\(\/\[]\s*(\d+(?:\.\d+)?)\s*[\)\]]?$/);
            if (headerMatch) {
              colName = headerMatch[1].trim();
              colMax = parseFloat(headerMatch[2]);
            }

            const parts = val.split('/');
            const numVal = parseFloat(parts[0]);
            if (!isNaN(numVal)) {
              let cellMax: number | undefined = undefined;
              if (parts.length > 1) {
                const parsed = parseFloat(parts[1]);
                if (!isNaN(parsed)) cellMax = parsed;
              }
              const finalMax = cellMax !== undefined ? cellMax : (colMax !== undefined ? colMax : 50);
              internals[colName] = numVal;
              internalsMax[colName] = finalMax;
            }
          }
        });

        if (testSet.questions && testSet.questions.length > 0) {
          testSet.questions.forEach((q: any, idx) => {
            const qKey = `Q${q.qNum || (idx + 1)}`;
            const rawAns = answers[qKey];
            if (testSet.testType === 'written') {
              if (rawAns && isCorrectWrittenAnswer(rawAns, q.correctAnswer)) {
                offlineScore++;
              }
            } else {
              const ans = rawAns?.toUpperCase();
              if (ans && isCorrectAnswer(ans, q.correctAnswer)) {
                offlineScore++;
              }
            }
          });
        }
        
        const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);
        totalScore = offlineScore + internalsTotal;
      }

      const result: OfflineStudentResult = {
        id: `${testSet.id}_${regNo}`,
        testSetId: testSet.id,
        registrationNumber: regNo,
        name: name || 'Unknown',
        internals,
        internalsMax,
        answers,
        correctAnswers: isPregraded ? correctAnswers : undefined,
        answerStatuses: isPregraded ? answerStatuses : undefined,
        offlineScore,
        totalScore,
        maxScoreOverride: isPregraded ? rowMaxScore : undefined,
        createdAt: new Date().toISOString()
      };

      await saveOfflineStudentResult(result);
      count++;
    }

    // Persist testSet updates if it was detected as pregraded or had maxScoreOverride updated
    if (isPregraded && (testSet.testType !== 'pregraded_written' || testSet.maxScoreOverride !== detectedMaxScore)) {
      const updatedTestSet = {
        ...testSet,
        testType: 'pregraded_written' as const,
        maxScoreOverride: detectedMaxScore || testSet.maxScoreOverride || 50
      };
      await saveOfflineTestSet(updatedTestSet);
      await fetchTestSets();
    }

    await fetchResults(testSet.id);
    return count;
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!selectedTestSetId) {
      alert("Please select a Test Set first.");
      return;
    }

    const testSet = testSets.find(t => t.id === selectedTestSetId);
    if (!testSet) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (parsedFile) => {
        setLoading(true);
        const count = await processCSVData(parsedFile.data as any[], testSet);
        setLoading(false);
        alert(`Successfully imported ${count} student results!`);
      }
    });
  };

  const handleSyncSheet = async () => {
    if (!sheetUrl) {
      alert("Please enter a Google Sheets published CSV URL.");
      return;
    }
    if (!selectedTestSetId) {
      alert("Please select a Test Set first.");
      return;
    }
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    if (!testSet) return;

    setLoading(true);
    try {
      const convertedUrl = convertGoogleSheetUrl(sheetUrl);
      const response = await fetch(convertedUrl);
      if (!response.ok) throw new Error("Failed to fetch Google Sheet");
      const csvText = await response.text();
      
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        complete: async (parsedFile) => {
          // Check if parsed file looks like HTML (Google PubHTML page)
          if (csvText.toLowerCase().includes('<!doctype html') || csvText.toLowerCase().includes('<html')) {
            setLoading(false);
            alert("Error: The URL returned an HTML page instead of CSV data. Please make sure you published to the Web as 'Comma-separated values (.csv)' and NOT 'Web page'. We have attempted to convert the URL, but Google Sheets requires the 'Comma-separated values (.csv)' export format to be selected.");
            return;
          }

          const count = await processCSVData(parsedFile.data as any[], testSet);
          
          if (testSet.sheetUrl !== sheetUrl) {
            await saveOfflineTestSet({ ...testSet, sheetUrl });
            await fetchTestSets();
          }

          setLoading(false);
          alert(`Successfully synced ${count} student results from Google Sheets!`);
        },
        error: (err: any) => {
          console.error(err);
          setLoading(false);
          alert("Error parsing CSV data from the provided URL.");
        }
      });
    } catch (err) {
      console.error(err);
      setLoading(false);
      alert("Could not fetch the Google Sheet. Make sure it is published to the web as CSV and the link is correct.");
    }
  };

  const handleDeleteResult = async (id: string) => {
    if (!confirm("Delete this student's result?")) return;
    setLoading(true);
    await removeOfflineStudentResult(id);
    await fetchResults(selectedTestSetId);
    setLoading(false);
  };

  
  const startOverride = (res: OfflineStudentResult) => {
    setOverridingResultId(res.id);
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    
    // We want the current total score, without internals? Actually totalScore is what we display.
    // In ResultLookup, totalScore includes internals.
    // We should let them override the base offlineScore or the maxScoreOverride
    
    setOverrideForm({
      score: res.totalScore || res.offlineScore || 0,
      maxScore: res.maxScoreOverride || (testSet?.questions?.length || 0)
    });
  };

  const handleSaveOverride = async () => {
    if (!overridingResultId || !selectedTestSetId) return;
    setLoading(true);
    const resToEdit = results.find(r => r.id === overridingResultId);
    if (resToEdit) {
       // Similar to ResultLookup, we subtract internals to store base score
       const internalsSum = resToEdit.internals ? Object.values(resToEdit.internals).reduce((acc: any, v: any) => acc + (Number(v) || 0), 0) : 0;
       const newBaseScore = Number(overrideForm.score) - (internalsSum as number);
       
       const updatedResult = { 
          ...resToEdit, 
          offlineScore: newBaseScore,
          totalScore: Number(overrideForm.score),
          maxScoreOverride: Number(overrideForm.maxScore)
       };
       await saveOfflineStudentResult(updatedResult);
       await fetchResults(selectedTestSetId);
    }
    setOverridingResultId(null);
    setLoading(false);
  };

  
  const handleDownloadCSV = () => {
    if (!selectedTestSetId || results.length === 0) return;
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    
    // Sort logic identical to the table display
    const sortedResults = [...results].sort((a, b) => {
      if (sortOrder === 'desc') return (b.totalScore || 0) - (a.totalScore || 0);
      if (sortOrder === 'asc') return (a.totalScore || 0) - (b.totalScore || 0);
      return 0;
    });

    let header = 'Reg No.,Name,Internals,Main Test Score,Total Score\n';
    
    const lines = sortedResults.map(res => {
      const internalsStr = Object.entries(res.internals || {}).map(([k, v]) => `${k}:${v}${res.internalsMax?.[k] ? `/${res.internalsMax[k]}` : '/50'}`).join('; ');
      
      const mainTestScore = testSet?.questions?.length ? (res.offlineScore || 0) + '/' + testSet.questions.length : 'N/A';
      
      return `"${res.registrationNumber}","${res.name}","${internalsStr}","${mainTestScore}","${res.totalScore}"`;
    });
    
    const csvContent = header + lines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Offline_Test_${testSet?.title || selectedTestSetId}_Results.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const startEditing = (res: OfflineStudentResult) => {
    setEditingResultId(res.id);
    setEditForm({ ...res });
  };

  const handleSaveEdit = async () => {
    if (!editForm || !selectedTestSetId) return;
    setLoading(true);
    
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    if (!testSet) {
       setLoading(false);
       return;
    }

    let updatedResult = { ...editForm };
    if (testSet.testType !== 'pregraded_written') {
        const { offlineScore, totalScore } = calculateScore(editForm.answers, editForm.internals, testSet);
        updatedResult = { ...editForm, offlineScore, totalScore };
    }

    await saveOfflineStudentResult(updatedResult);
    await fetchResults(selectedTestSetId);
    setEditingResultId(null);
    setLoading(false);
  };

  return (
    <div className="w-full space-y-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-serif font-bold text-[#1a1a1a]">Offline Test Manager</h2>
          <button
            onClick={() => {
              if (isCreatingTestSet) {
                 setIsCreatingTestSet(false);
                 setEditingTestSetId(null);
                 setNewTestTitle('');
                 setNewTestMaxScoreOverride('');
                 setNewTestQuestions('');
                 setNewTestAnswerKey('');
              } else {
                 setIsCreatingTestSet(true);
              }
            }}
            className="px-4 py-2 bg-[#1a1a1a] text-white text-xs font-bold uppercase tracking-wider flex items-center space-x-2"
          >
            {isCreatingTestSet ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{isCreatingTestSet ? 'Cancel' : 'Create New Test Set'}</span>
          </button>
        </div>

        {isPocketBaseEnabled() && !pbAdminConnected && (
          <div className="bg-[#fcfaf7] border border-[#b87333]/40 p-5 space-y-3">
            <div className="flex items-start space-x-2.5">
              <Lock className="h-4 w-4 text-[#b87333] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1a1a1a]">
                  Admin PocketBase Sign-In (One-Time Per Device)
                </h3>
                <p className="text-xs text-[#5a5a40] mt-1 leading-relaxed">
                  Students can already view their own marks above with just their Registration Number—no login needed. Sign in once with your PocketBase admin account below to edit and manage test sets on this device (stays signed in until you click Sign Out).
                </p>
              </div>
            </div>
            {pbAuthError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 font-mono">
                {pbAuthError}
              </div>
            )}
            <form onSubmit={handlePocketBaseUnlock} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="email"
                required
                value={pbEmail}
                onChange={(e) => setPbEmail(e.target.value)}
                placeholder="PocketBase admin email"
                className="px-3 py-2 bg-white border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#b87333]"
              />
              <input
                type="password"
                required
                value={pbPassword}
                onChange={(e) => setPbPassword(e.target.value)}
                placeholder="PocketBase admin password"
                className="px-3 py-2 bg-white border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#b87333]"
              />
              <button
                type="submit"
                disabled={pbAuthLoading}
                className="px-4 py-2 bg-[#b87333] hover:bg-[#9c612a] text-white text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
              >
                {pbAuthLoading ? 'Signing In...' : 'Sign In & Remember'}
              </button>
            </form>
          </div>
        )}

       {isCreatingTestSet && (
         <div className="bg-white border border-[#1a1a1a]/10 p-6">
           <h3 className="font-serif italic font-bold text-lg mb-4 text-[#b87333]">{editingTestSetId ? 'Edit Offline Test Set' : 'Create New Offline Test Set'}</h3>
           <form onSubmit={handleCreateTestSet} className="space-y-4">

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Test Title</label>
                 <input
                   type="text"
                   required
                   value={newTestTitle}
                   onChange={e => setNewTestTitle(e.target.value)}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333]"
                   placeholder="e.g. Grand Finale Exam 2024"
                 />
               </div>
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Test Type</label>
                 <select
                   value={newTestType}
                   onChange={e => setNewTestType(e.target.value as 'mcq' | 'written' | 'pregraded_written')}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333] bg-white"
                 >
                   <option value="mcq">Multiple Choice</option>
                   <option value="written">One Word / Written Answer</option>
                   <option value="pregraded_written">Pre-Graded Written Exam</option>
                 </select>
               </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className={newTestType === 'pregraded_written' ? 'md:col-span-2' : ''}>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Questions</label>
                 <textarea
                   value={newTestQuestions}
                   onChange={e => setNewTestQuestions(e.target.value)}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333] h-48 font-mono text-xs"
                   placeholder={`### 1. Question text?

A) Option 1
B) Option 2
C) Option 3
D) Option 4`}
                 />
               </div>
               {newTestType !== 'pregraded_written' && (
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Answer Key {newTestType === 'written' && <span className='normal-case text-stone-500 font-normal ml-2'>(Use | for multiple answers)</span>}</label>
                 <textarea
                   value={newTestAnswerKey}
                   onChange={e => setNewTestAnswerKey(e.target.value)}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333] h-48 font-mono text-xs"
                   placeholder={newTestType === 'written' ? `1-Noah|நோவா\n2-Adam|ஆதாம்\n3-மரியாள்` : `1-A\n2-B\n3-C`}
                 />
               </div>
               )}
             </div>
             <button
               type="submit"
               disabled={loading}
               className="w-full py-3 bg-[#b87333] hover:bg-[#a06020] text-white text-xs font-bold uppercase tracking-widest transition-colors"
             >
               {loading ? 'Saving...' : 'Save Test Set'}
             </button>
           </form>
         </div>
       )}

       <div className="bg-[#f5f5f0] border border-[#1a1a1a]/10 p-6 flex flex-col gap-4">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-2">Select Test Set</label>
              <select
                value={selectedTestSetId}
                onChange={e => setSelectedTestSetId(e.target.value)}
                className="w-full px-4 py-2 border border-[#1a1a1a]/10 bg-white text-sm focus:outline-none focus:border-[#b87333]"
              >
                <option value="">-- Choose Test Set --</option>
                {testSets.map(t => (
                  <option key={t.id} value={t.id}>{t.title} ({t.questions?.length || 0} Questions)</option>
                ))}
              </select>
            </div>
            {selectedTestSetId && (
              <div className="flex space-x-2">
                <label className="cursor-pointer px-4 py-2 bg-white border border-[#1a1a1a]/10 hover:border-[#b87333] text-[#1a1a1a] text-xs font-bold uppercase tracking-wider flex items-center space-x-2 transition-colors">
                  <Upload className="h-4 w-4 text-[#b87333]" />
                  <span>Import CSV</span>
                  <input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} disabled={loading} />
                </label>
                <button
                  onClick={() => handleEditTestSet(selectedTestSetId)}
                  className="px-4 py-2 bg-white text-[#1a1a1a] text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border border-[#1a1a1a]/10 hover:border-[#b87333]"
                  disabled={loading}
                >
                  <Edit2 className="h-4 w-4" />
                  <span>Edit Test</span>
                </button>
                <button
                  onClick={() => handleDeleteTestSet(selectedTestSetId)}
                  className="px-4 py-2 bg-[#fbf0f0] text-[#8a2020] text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border border-[#e8baba] hover:bg-[#f5e0e0]"
                  disabled={loading}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Test</span>
                </button>
              </div>
            )}
          </div>
          
          {selectedTestSetId && (
            <div className="flex flex-col md:flex-row gap-4 items-end pt-4 border-t border-[#1a1a1a]/10">
              <div className="flex-1 w-full">
                <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-2">Google Sheets Published CSV Link</label>
                <input
                  type="text"
                  value={sheetUrl}
                  onChange={e => setSheetUrl(e.target.value)}
                  className="w-full px-4 py-2 border border-[#1a1a1a]/10 bg-white text-sm focus:outline-none focus:border-[#b87333]"
                  placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
                  disabled={loading}
                />
              </div>
              <button
                onClick={handleSyncSheet}
                className="px-4 py-2 bg-[#1a1a1a] text-white text-xs font-bold uppercase tracking-wider flex items-center space-x-2 hover:bg-[#333]"
                disabled={loading || !sheetUrl}
              >
                {loading ? 'Syncing...' : 'Sync Sheet'}
              </button>
            </div>
          )}
       </div>

       {selectedTestSetId && results.length > 0 && (
         <div className="bg-white border border-[#1a1a1a]/10 overflow-x-auto">
            
            <div className="p-3 border-b border-[#1a1a1a]/10 flex justify-end bg-stone-50">
              <button 
                onClick={handleDownloadCSV}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#b87333] hover:bg-[#a6682e] text-white text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download CSV</span>
              </button>
            </div>
            <table className="w-full text-left border-collapse min-w-[800px]">

              <thead>
                <tr className="bg-[#f5f5f0] border-b border-[#1a1a1a]/10 text-[10px] font-bold uppercase tracking-widest text-[#5a5a40]">
                   <th className="p-3">Reg No.</th>
                   <th className="p-3">Name</th>
                   <th className="p-3">Internals</th>
                   {(testSets.find(t=>t.id===selectedTestSetId)?.questions?.length || 0) > 0 && (
                     <th className="p-3">Main Test Score</th>
                   )}
                   <th 
                     className="p-3 cursor-pointer hover:bg-[#e0e0d5] transition-colors group select-none whitespace-nowrap" 
                     onClick={() => setSortOrder(prev => prev === 'none' ? 'desc' : prev === 'desc' ? 'asc' : 'none')}
                   >
                     Total Score
                     <span className="ml-1.5 inline-block text-[10px] text-stone-400 group-hover:text-stone-700">
                       {sortOrder === 'desc' ? '▼' : sortOrder === 'asc' ? '▲' : '⇅'}
                     </span>
                   </th>
                   <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]/5">
                 {[...results].sort((a, b) => {
                   if (sortOrder === 'desc') return (b.totalScore || 0) - (a.totalScore || 0);
                   if (sortOrder === 'asc') return (a.totalScore || 0) - (b.totalScore || 0);
                   return 0;
                 }).map(res => {
                    const isEditing = editingResultId === res.id;
                    return (
                      <tr key={res.id} className="hover:bg-[#f5f5f0]/50 text-sm">
                         <td className="p-3 font-mono text-[#1a1a1a]">{res.registrationNumber}</td>
                         <td className="p-3 font-serif italic text-[#1a1a1a] font-bold">{res.name}</td>
                         <td className="p-3 font-mono text-xs text-[#5a5a40]">
                           {isEditing ? (
                              <div className="space-y-1">
                                {Object.entries(editForm.internals).map(([k, v]) => (
                                  <div key={k} className="flex items-center space-x-2">
                                    <span className="w-20 truncate">{k}</span>
                                    <input 
                                      type="number" 
                                      value={v as number} 
                                      onChange={e => setEditForm({...editForm, internals: {...editForm.internals, [k]: parseFloat(e.target.value) || 0}})}
                                      className="w-16 border px-1"
                                    />
                                  </div>
                                ))}
                              </div>
                           ) : (
                              Object.entries(res.internals || {}).map(([k, v]) => (
                                <div key={k}>{k}: <span className="font-bold">{v as number}</span> <span className="text-[10px] text-stone-400">/ {res.internalsMax?.[k] || 50}</span></div>
                              ))
                           )}
                         </td>
                         {((testSets.find(t=>t.id===selectedTestSetId)?.questions?.length || 0) > 0 || testSets.find(t=>t.id===selectedTestSetId)?.testType === 'pregraded_written') && (
                           <td className="p-3">
                              <span className="font-bold text-[#b87333]">{res.offlineScore}</span> / {res.maxScoreOverride || testSets.find(t=>t.id===selectedTestSetId)?.maxScoreOverride || testSets.find(t=>t.id===selectedTestSetId)?.questions?.length || 0}
                              {isEditing && testSets.find(t=>t.id===selectedTestSetId)?.testType === 'pregraded_written' && (
                                 <div className="mt-2 mb-2 flex items-center space-x-2 text-xs">
                                     <input type="number" value={editForm.offlineScore} onChange={e => {
                                        const newScore = parseFloat(e.target.value)||0;
                                        setEditForm({...editForm, offlineScore: newScore, totalScore: newScore + Number(Object.values(editForm.internals || {}).reduce((s: number, v: any) => s + (Number(v) || 0), 0))});
                                     }} className="w-16 border px-1" />
                                     <span>/</span>
                                     <input type="number" value={editForm.maxScoreOverride || ''} onChange={e => setEditForm({...editForm, maxScoreOverride: parseFloat(e.target.value)||undefined})} className="w-16 border px-1" />
                                 </div>
                              )}
                              {isEditing && (
                                <div className="mt-2 p-2 bg-[#f5f5f0] border border-[#1a1a1a]/10 max-h-48 overflow-y-auto font-mono text-[10px]">
                                  {Object.entries(editForm.answers).sort((a,b)=>parseInt(a[0].replace('Q',''))-parseInt(b[0].replace('Q',''))).map(([q, ans]) => {
                                     const testSet = testSets.find(t => t.id === selectedTestSetId);
                                     const isPreGraded = testSet?.testType === 'pregraded_written';
                                     const isWritten = testSet?.testType === 'written';
                                     return (
                                     <div key={q} className="flex items-center justify-between mb-1 space-x-1">
                                       <span>{q}</span>
                                       <input 
                                         type="text"
                                         value={ans as string}
                                         onChange={e => {
                                            setEditForm({...editForm, answers: {...editForm.answers, [q]: (isWritten || isPreGraded) ? e.target.value : e.target.value.toUpperCase()}})
                                         }}
                                         className={`border px-1 ${(isWritten || isPreGraded) ? 'w-24 text-left' : 'w-10 text-center uppercase'}`}
                                         maxLength={(isWritten || isPreGraded) ? undefined : 1}
                                         placeholder="Ans"
                                       />
                                       {isPreGraded && (
                                          <>
                                            <input 
                                                type="text" 
                                                value={(editForm.correctAnswers && editForm.correctAnswers[q]) || ''} 
                                                onChange={e => setEditForm({...editForm, correctAnswers: {...editForm.correctAnswers, [q]: e.target.value}})} 
                                                className="border px-1 w-24 text-left"
                                                placeholder="Key"
                                            />
                                            <input 
                                                type="text" 
                                                value={(editForm.answerStatuses && editForm.answerStatuses[q]) || ''} 
                                                onChange={e => setEditForm({...editForm, answerStatuses: {...editForm.answerStatuses, [q]: e.target.value}})} 
                                                className="border px-1 w-20 text-left"
                                                placeholder="Status"
                                            />
                                          </>
                                       )}
                                     </div>
                                     );
                                  })}
                                </div>
                              )}
                           </td>
                         )}
                         <td className="p-3 text-lg font-serif font-black">
                           {res.totalScore}
                           <span className="text-xs text-[#5a5a40] font-sans ml-1 opacity-70 font-normal">/ {(res.maxScoreOverride || ((testSets.find(t=>t.id===selectedTestSetId)?.maxScoreOverride || testSets.find(t=>t.id===selectedTestSetId)?.questions?.length || 0))) + (res.internalsMax ? Object.values(res.internalsMax).reduce((accum: number, val: number) => accum + val, 0) : (res.internals ? Object.keys(res.internals).length * 50 : 0))}</span>
                         </td>
                         <td className="p-3 text-right">
                           {isEditing ? (
                             <div className="flex justify-end space-x-2">
                               <button onClick={handleSaveEdit} className="p-1.5 text-white bg-[#2d6b2a] hover:bg-[#1f4a1d]" title="Save"><CheckCircle2 className="h-4 w-4" /></button>
                               <button onClick={() => setEditingResultId(null)} className="p-1.5 text-white bg-[#5a5a40]" title="Cancel"><X className="h-4 w-4" /></button>
                             </div>
                           ) : (
                             
                             <div className="flex justify-end space-x-2">
                               <button onClick={() => startOverride(res)} className="p-1.5 text-[#b87333] hover:bg-[#f5f5f0]" title="Override Total Score"><Settings className="h-4 w-4" /></button>
                               <button onClick={() => startEditing(res)} className="p-1.5 text-[#5a5a40] hover:bg-[#e0e0d5]" title="Edit"><Edit2 className="h-4 w-4" /></button>
                               <button onClick={() => handleDeleteResult(res.id)} className="p-1.5 text-[#8a2020] hover:bg-[#fbf0f0]" title="Delete"><Trash2 className="h-4 w-4" /></button>
                             </div>

                           )}
                         </td>
                      </tr>
                    )
                 })}
              </tbody>
            </table>
         </div>
       )}

      {overridingResultId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white border border-[#1a1a1a]/10 w-full max-w-sm p-6 relative">
            <button onClick={() => setOverridingResultId(null)} className="absolute top-4 right-4 text-[#1a1a1a]/40 hover:text-[#1a1a1a]">
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-serif italic font-bold text-xl mb-4 text-[#1a1a1a]">Override Score</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Total Score (incl. internals)</label>
                <input type="number" value={overrideForm.score} onChange={e => setOverrideForm({...overrideForm, score: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium font-mono" />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Max Score Base (excl. internals max)</label>
                <input type="number" value={overrideForm.maxScore} onChange={e => setOverrideForm({...overrideForm, maxScore: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium font-mono" />
              </div>
              <div className="mt-6">
                <button onClick={handleSaveOverride} disabled={loading} className="w-full bg-[#1a1a1a] text-white font-bold uppercase tracking-widest text-[10px] py-3 hover:bg-[#b87333] transition-colors disabled:opacity-50">
                  {loading ? 'Saving...' : 'Save Override'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
