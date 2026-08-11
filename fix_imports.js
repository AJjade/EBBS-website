import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');
content = content.replace(
  /import \{ GraduationCap, Search, AlertCircle, ChevronDown, Check, X \} from 'lucide-react';/,
  "import { GraduationCap, Search, AlertCircle, ChevronDown, Check, X, Edit2 } from 'lucide-react';"
);
fs.writeFileSync('src/components/ResultLookup.tsx', content);
