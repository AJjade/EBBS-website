import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const handleLookupStr = `  const handleLookup = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!lookupValue.trim()) return;
        
    if (lookupValue.trim().toLowerCase() === 'onemoment150905') { 
       if (currentUser?.role === 'admin') { 
         setViewingTeacherDashboard(true); 
         setSearchTriggered(true); 
         return; 
       } else { 
         alert("Unauthorized: Administrator access required."); 
         return; 
       }
    }
        
    setViewingTeacherDashboard(false);
    setSearchTriggered(true);
    loadHistory(lookupValue.trim());
  };

  useEffect(() => {
    if (searchTriggered) {
      setTimeout(() => {
        const resultsEl = document.getElementById('results-area');
        if (resultsEl) {
          const y = resultsEl.getBoundingClientRect().top + window.scrollY - 20;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [searchTriggered]);
`;

const insertIndex = content.indexOf('const getStudent = () => {');
content = content.substring(0, insertIndex) + handleLookupStr + '\n  ' + content.substring(insertIndex);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
