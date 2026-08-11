import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const stateToAdd = `
  const [loading, setLoading] = useState(false);
  const [quizzes, setQuizzes] = useState<OfflineTestSet[]>([]);

  useEffect(() => {
    getOfflineTestSets().then(setQuizzes).catch(console.error);
  }, []);
`;

content = content.replace(
  'const [loadingHistory, setLoadingHistory] = useState(false);',
  'const [loadingHistory, setLoadingHistory] = useState(false);' + stateToAdd
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
