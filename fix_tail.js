import fs from 'fs';
let lines = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8').split('\n');

const newLines = [];
let i = 0;
while (i < lines.length) {
    if (lines[i].includes('                )}')) {
        if (lines[i+1].includes('              </div>')) {
            if (lines[i+2] && lines[i+2].includes('                )}')) { // line 504
                // skip line 504
                newLines.push(lines[i]);
                newLines.push(lines[i+1]);
                i += 3;
                continue;
            }
        }
    }
    
    // Also fix around 542:
    if (lines[i].includes(')}')) {
        if (lines[i+1] && lines[i+1].includes('              </div>')) {
           if (lines[i+2] && lines[i+2].includes('            </div>')) {
               if (lines[i+3] && lines[i+3].includes('          )}')) {
                   if (lines[i-1] && lines[i-1].includes('</div>')) {
                       // We are at line 539 )}
                       // We want to keep it but the original file had one more set of divs
                   }
               }
           }
        }
    }
    newLines.push(lines[i]);
    i++;
}

fs.writeFileSync('src/components/ResultLookup.tsx', newLines.join('\n'));
