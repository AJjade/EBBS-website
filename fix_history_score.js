import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(
    /<td className="py-3 px-3 font-mono font-bold">\r?\n\s*\{rec\.score\} <span className="text-\[#5a5a40\] font-normal text-\[10px\]">\/ \{rec\.maxScore\}<\/span>\r?\n\s*<\/td>/g,
    `<td className="py-3 px-3 font-mono font-bold">
        {rec.score + (rec.internals ? Object.values(rec.internals).reduce((s: any, v: any) => s + Number(v), 0) : 0)} <span className="text-[#5a5a40] font-normal text-[10px]">/ {rec.maxScore + (rec.internals ? Object.keys(rec.internals).length * 25 : 0)}</span>
     </td>`
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
