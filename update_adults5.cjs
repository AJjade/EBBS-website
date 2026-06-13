const fs = require('fs');

const htmlPayload = `819215:{name:"Mrs. Buela G",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,A,D,A,B,A,D,D,B,B,C,B,A,B,D,B,C,A,A,C,C,B,B,A,B,C,B,D,B,B,A,B,B,C,C,A,A,C,D,A,A,A,C,C,B,C,B,A,C,D,B,A,A,C,B,B,N,B,B,A,B,D,B,D,B,B,A,C,N,B,B,A,N,C,A,A,B,C,C,D,A,N,B".split(',')},
665395:{name:"Mr. Jeeth Govindh",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,B,C,A,C,D,A,B,A,D,D,A,B,C,B,A,D,D,B,C,D,A,C,C,A,A,A,B,C,B,D,B,C,A,C,B,B,C,D,A,C,D,A,A,C,C,C,B,N,B,A,A,B,B,B,A,B,B,D,C,B,B,D,A,D,A,D,B,D,D,C,C,D,A,A,B,B,B,D,B,A,D,B,C,C,B".split(',')},
546022:{name:"Santhanatha Kalaiyarasi R",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,B,C,A,C,D,A,B,A,D,D,B,B,C,B,B,D,D,C,C,A,A,C,C,A,B,A,B,C,B,D,B,B,N,C,B,A,B,N,N,C,A,A,A,N,C,N,A,B,B,A,C,C,A,A,N,B,B,N,N,B,B,D,C,D,B,N,D,D,D,A,N,N,D,A,B,A,N,N,A,N,D,B,C,N,B".split(',')},
874628:{name:"N. Jamuna",answers:"B,C,C,C,C,B,D,C,B,A,D,B,C,A,B,D,A,A,A,C,D,A,A,N,D,D,A,C,D,N,C,D,C,C,C,A,C,D,C,C,D,D,D,A,D,A,C,B,C,A,C,B,B,A,C,A,A,B,N,C,A,A,B,A,B,C,C,N,D,D,C,C,B,A,D,A,D,C,C,D,D,B,A,N,A,C,D,D,C,A,A,B,D,B,A,C,D,C,D,B".split(',')},
447840:{name:"Mrs. R Selvarani (a) Jenifer",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,B,C,A,C,D,A,A,A,D,D,B,B,C,B,B,D,D,B,C,A,A,C,C,A,B,A,D,C,A,D,B,B,A,C,B,C,C,C,A,C,D,A,A,A,C,C,B,C,B,A,C,B,A,A,B,C,B,A,A,A,C,A,A,B,B,B,B,D,D,A,B,D,D,A,A,B,A,A,B,C,D,A,A,A,B".split(',')},
527723:{name:"Mr. M. Krishnan (Isravel)",answers:"B,C,C,C,C,B,B,C,C,A,A,B,B,D,B,A,A,A,C,A,D,A,B,C,D,B,A,C,A,D,A,B,C,C,A,D,C,A,C,C,A,C,C,B,D,A,C,C,C,B,A,B,N,A,B,A,A,A,A,C,D,C,A,A,D,D,A,A,B,C,C,C,A,A,A,A,A,D,A,B,D,A,A,A,A,B,A,B,A,A,A,A,A,B,C,D,D,A,A,B".split(',')},
925023:{name:"A. Christy Jenifer",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,B,C,A,A,A,A,B,A,A,D,B,B,C,A,A,B,D,C,B,A,A,B,C,A,B,A,B,C,B,D,D,D,A,C,B,B,C,D,N,C,B,A,A,N,C,A,B,B,B,D,N,B,A,B,A,A,B,A,C,A,B,A,A,D,B,A,A,A,D,A,A,N,D,A,D,A,A,A,B,A,B,B,A,A,C".split(',')},
878333:{name:"Mr. Anil De Clinton L. S",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,C,D,A,B,A,D,D,B,B,C,B,B,D,D,A,C,C,A,C,C,D,B,D,B,C,B,D,N,B,C,C,B,C,C,C,A,C,D,A,D,N,C,C,B,C,B,A,A,D,B,D,B,B,B,C,C,B,B,A,B,D,B,D,N,D,D,C,B,C,D,A,N,B,A,A,B,C,D,A,C,D,B".split(',')},
236351:{name:"Mrs. Quri Jocklin Mary",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,A,D,A,B,A,D,D,B,B,C,B,D,D,D,B,C,B,A,C,C,D,B,A,B,C,B,D,B,B,C,C,B,C,B,D,A,C,C,A,A,A,C,C,B,C,B,A,C,D,D,D,A,B,B,C,A,D,B,A,B,D,B,D,B,D,C,C,D,D,A,A,A,A,A,A,B,C,C,C,C,A,B".split(',')},
260071:{name:"Mrs. R Manikkammal",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,C,D,A,B,A,D,D,B,B,C,B,A,D,D,B,C,A,A,C,C,D,B,A,B,C,B,D,B,B,A,C,B,C,C,C,A,C,D,A,A,A,C,C,B,C,B,A,C,D,A,D,C,B,B,A,B,B,C,A,B,D,B,D,B,B,A,A,C,B,C,A,D,B,C,A,B,C,C,C,B,A,B".split(',')},
166172:{name:"Mr. B Joel",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,C,D,A,B,A,D,D,B,B,C,B,A,A,D,B,B,C,A,C,C,B,B,A,B,C,B,D,D,B,A,C,B,C,C,C,A,C,A,A,A,C,C,A,B,C,B,A,B,D,A,A,C,A,B,D,C,A,B,A,B,D,B,A,A,D,B,A,A,B,A,B,B,B,A,A,A,A,C,A,A,A,B".split(',')},
192149:{name:"Mrs. Julie Catherine J",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,B,C,A,A,D,B,B,A,D,D,B,B,C,B,B,N,D,C,C,N,A,C,C,A,B,B,B,C,B,D,D,N,D,C,B,N,B,D,N,C,A,A,A,N,C,B,B,N,B,A,D,C,N,N,N,B,B,N,N,N,B,D,D,D,B,C,D,D,D,B,N,N,D,N,N,A,C,N,A,C,B,B,N,N,B".split(',')},
399136:{name:"Banumathi P",answers:"C,C,C,C,C,B,D,C,A,B,D,B,C,D,C,D,C,A,A,D,A,B,A,D,D,B,A,C,B,A,D,C,A,D,A,A,C,B,A,B,D,B,C,D,D,A,A,D,D,D,C,B,C,C,C,D,A,D,N,C,A,D,B,B,B,N,D,A,A,N,A,B,N,C,A,A,A,B,A,B,A,D,B,D,A,N,C,D,A,D,A,A,A,D,A,A,A,A,A,C".split(',')},
793810:{name:"Arockia Mary L",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,C,A,A,B,A,D,D,B,B,C,A,A,D,D,B,C,C,A,A,C,A,B,D,B,B,B,D,B,C,A,C,B,C,C,C,A,C,D,A,A,D,C,C,B,C,B,A,C,C,A,A,A,A,B,A,A,A,B,A,A,D,B,A,A,C,D,B,C,D,A,C,A,D,B,C,A,A,B,C,A,A,B".split(',')},
223104:{name:"Mr. Kannan M",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,C,D,A,B,A,D,D,B,B,C,B,A,D,D,B,C,D,A,C,C,D,B,A,B,C,B,D,D,C,D,C,B,C,C,B,D,C,D,A,C,A,C,A,B,C,B,A,A,D,B,D,C,A,D,C,C,C,D,A,B,D,C,A,B,B,D,A,D,B,A,A,D,C,C,A,D,A,D,C,C,C,B".split(',')},
805840:{name:"Mrs. A Celine Patricia Mary",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,C,D,A,B,A,D,D,B,B,C,B,B,D,D,B,C,A,A,C,C,D,B,A,B,C,B,D,B,B,A,C,B,C,C,D,A,C,D,A,A,A,C,C,B,C,B,A,A,C,B,D,B,A,B,B,D,B,B,A,B,D,B,A,B,B,D,C,B,B,B,B,C,A,B,A,B,B,D,C,D,D,D".split(',')},
498011:{name:"Mr Prince Aaron",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,N,D,A,B,A,B,D,B,B,C,B,B,D,D,N,C,A,A,C,C,A,B,N,B,C,A,D,B,N,A,C,B,C,N,C,A,C,D,A,A,C,C,C,B,B,B,A,N,D,A,D,N,C,B,N,N,B,C,N,A,N,N,B,B,D,N,C,N,D,N,A,N,N,C,C,N,B,N,B,N,N,N".split(',')},
715208:{name:"Mrs. Rupa Vittal Rao",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,C,D,A,B,A,D,D,B,B,C,B,B,D,D,B,C,A,A,C,C,D,B,D,B,C,B,D,B,B,D,C,B,C,C,C,A,C,D,A,A,A,C,C,B,C,B,A,C,D,A,D,C,B,B,D,D,C,C,A,B,D,B,D,B,B,A,C,D,B,C,A,C,C,C,C,A,C,C,C,A,C,B".split(',')},
486173:{name:"Mr. Jovid Nesan",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,B,C,A,C,D,A,B,A,D,D,B,B,C,A,A,D,D,B,C,B,A,C,C,A,B,D,B,B,B,D,B,C,D,C,B,C,C,A,A,C,D,A,A,C,C,C,B,C,B,A,C,D,A,C,A,A,B,A,A,A,B,A,A,D,B,A,A,A,D,C,A,C,D,A,D,A,A,A,B,C,D,C,C,A,B".split(',')},
645313:{name:"Isravel P",answers:"C,C,C,C,C,B,B,C,A,C,D,B,C,D,C,D,C,A,A,D,B,B,A,D,D,B,B,C,B,A,A,D,A,C,C,A,B,B,D,C,A,B,B,B,C,C,C,D,C,B,B,B,A,D,C,D,A,A,A,A,B,B,C,B,A,C,D,A,C,B,B,B,D,A,A,B,D,B,B,B,B,D,B,D,A,B,B,D,A,A,B,B,B,A,B,C,C,A,A,B".split(',')},
364199:{name:"Mrs. Molly David",answers:"D,C,C,C,C,B,A,C,A,C,D,B,C,D,D,C,C,A,A,D,A,B,A,D,D,B,B,C,A,A,D,D,B,C,N,A,C,C,D,C,A,B,B,C,D,B,D,A,N,B,C,B,C,A,C,N,D,B,N,C,B,B,A,B,D,D,D,B,C,A,A,B,A,A,A,D,A,A,A,A,A,A,A,B,D,D,D,N,A,C,B,C,B,B,C,B,B,B,C,A".split(',')},
407153:{name:"Princy Poulin",answers:"C,C,C,D,C,B,A,C,A,C,D,B,C,A,C,A,C,C,A,A,A,B,A,D,D,B,B,C,A,A,D,D,A,C,C,D,C,C,D,A,A,B,D,B,D,B,C,D,B,B,C,C,C,C,C,D,A,D,D,C,B,D,C,B,A,C,D,A,A,A,C,B,B,A,C,B,B,A,D,B,A,D,B,D,C,B,C,B,B,A,B,D,B,B,C,C,C,A,B,B".split(',')},
772655:{name:"Mrs. V Indumathi",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,A,D,A,B,A,D,D,B,A,C,B,A,D,D,B,C,C,A,C,C,D,B,A,B,C,B,D,B,B,A,C,B,C,C,A,A,C,D,A,B,A,C,C,B,C,B,A,B,D,D,B,C,B,B,B,C,B,A,B,B,D,B,B,D,D,C,A,B,C,A,A,A,C,A,C,B,C,B,C,C,A,A".split(',')},
903070:{name:"Daniel A",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,A,D,A,B,A,D,D,B,B,C,B,A,A,D,B,C,C,B,C,A,A,B,A,B,C,A,D,B,A,D,C,C,C,C,D,A,A,D,C,A,A,A,B,B,C,B,A,B,B,D,A,A,B,C,C,B,A,B,A,B,D,C,A,B,B,D,D,A,B,B,A,D,A,A,D,B,B,C,B,B,A,C".split(',')},
554677:{name:"Mr. B Allan Thobias",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,C,D,A,B,A,D,D,B,B,C,B,B,D,D,B,C,B,A,C,C,A,B,A,B,C,B,D,B,B,B,D,B,C,C,A,A,C,D,A,C,C,C,C,B,C,D,B,C,B,A,A,A,B,B,A,A,A,B,A,A,D,B,B,A,A,D,A,A,B,D,A,B,B,A,A,B,C,D,A,A,A,B".split(',')},
721951:{name:"Miss Princely D",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,C,D,A,B,A,D,D,B,B,C,B,B,B,D,B,C,A,A,C,C,B,B,A,B,C,B,D,B,B,A,C,B,C,C,C,A,C,D,A,A,D,C,A,B,C,A,A,N,D,B,D,B,B,A,N,B,B,C,A,B,D,B,D,N,D,B,C,B,B,A,A,B,B,D,C,D,C,D,A,B,C,B".split(',')},
360493:{name:"N. Devi - Joy",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,B,C,A,A,D,A,B,A,D,D,B,B,C,B,A,A,D,B,C,C,A,C,B,D,A,A,B,C,A,D,D,B,A,C,B,B,C,D,A,C,D,A,A,A,C,A,A,C,B,A,B,C,B,A,A,C,B,A,C,C,C,A,C,D,B,C,D,B,A,A,C,C,C,A,D,D,B,A,B,D,C,D,B,A,B".split(',')},
695356:{name:"Mrs. Gandhimathi D",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,A,D,A,B,A,D,D,B,B,C,A,A,D,A,B,C,A,A,C,C,A,A,A,B,C,A,D,D,A,A,D,B,C,B,A,A,C,D,A,A,A,C,C,B,D,B,B,B,D,A,C,A,C,B,B,C,B,A,A,B,D,B,A,B,D,D,A,A,C,A,D,C,A,C,C,D,A,C,A,C,A,B".split(',')},
532444:{name:"Mr. G Rathinavel (a) Emmanuel",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,C,D,A,B,A,D,D,B,B,C,B,B,D,A,C,D,B,A,C,C,D,A,A,B,C,B,D,D,D,C,C,B,C,C,B,A,C,D,A,B,A,C,C,B,C,B,A,A,D,A,D,C,B,B,C,A,C,B,A,A,D,C,B,B,D,C,A,B,B,C,A,D,B,A,C,D,A,C,B,B,A,B".split(',')},
656213:{name:"Mr. Santhosh Kumar",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,C,D,A,B,A,D,D,B,B,C,B,B,B,D,B,C,N,A,C,C,D,N,A,B,C,B,D,B,B,N,C,B,C,C,C,A,C,C,A,A,N,C,C,B,C,B,A,N,D,B,N,N,N,N,N,N,B,C,A,N,N,N,D,B,B,A,C,N,N,N,A,B,B,N,N,N,C,C,C,N,B,B".split(',')},
473516:{name:"Mrs. Sudha",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,C,D,A,B,A,D,D,B,B,C,A,B,A,D,D,C,C,A,C,C,C,B,D,B,C,B,D,D,B,D,C,B,C,C,C,A,C,A,A,A,A,C,D,B,C,B,A,D,D,D,D,A,B,B,B,C,A,C,A,C,C,B,B,D,D,B,C,C,B,B,A,A,B,A,A,B,A,C,A,A,B,C".split(',')},
732577:{name:"Divya Krupa A",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,C,D,A,B,A,D,D,B,B,C,B,A,D,D,A,C,A,A,C,C,D,B,D,B,C,B,D,B,B,A,C,B,A,B,B,A,C,A,A,C,D,D,B,B,C,B,A,B,B,A,D,A,C,B,B,A,B,B,A,B,D,B,B,A,C,A,A,B,B,B,A,D,C,A,A,B,B,A,A,B,A,C".split(',')},
681036:{name:"Mr. Joshua Thomas",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,C,D,A,B,A,D,D,C,B,C,B,B,A,D,C,C,C,A,C,C,B,B,A,B,D,B,D,B,B,N,C,B,B,C,C,A,C,D,A,B,C,C,C,B,A,B,A,A,D,B,D,C,C,B,D,C,B,B,A,C,D,C,D,B,B,D,A,D,B,D,D,A,B,C,B,B,C,C,C,C,B,B".split(',')},
885978:{name:"Miss C Maria Ashivitha",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,D,C,A,A,D,A,B,A,D,D,B,B,C,B,B,B,D,B,C,D,A,C,C,B,B,A,B,C,B,D,B,B,B,C,C,C,C,C,C,C,A,A,B,B,C,C,B,B,B,B,A,D,B,D,C,B,B,B,B,A,D,D,C,D,B,D,D,B,D,C,A,B,D,B,C,B,D,B,B,B,B,C,C,B,B".split(',')},
955775:{name:"Mrs. Amudha",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,A,D,C,A,B,D,A,B,A,D,D,B,B,C,B,A,N,D,N,A,A,A,C,C,D,B,A,B,C,B,D,N,B,A,C,B,N,C,A,N,C,A,A,A,N,C,C,B,C,B,A,A,B,A,D,B,C,B,N,A,B,B,A,C,D,B,D,C,B,A,C,B,N,B,A,N,B,N,N,B,C,B,A,N,A,D".split(',')},
691755:{name:"R Santhanathan",answers:"C,C,C,C,C,B,D,C,A,C,D,B,C,D,C,C,C,A,A,D,C,B,A,D,D,B,B,C,A,B,C,D,B,C,C,A,C,C,D,B,A,B,C,A,D,B,B,A,D,B,A,B,C,A,C,B,A,D,B,C,A,B,B,C,A,C,D,B,A,C,A,B,A,C,B,B,A,B,D,B,D,B,D,C,C,D,C,D,A,A,C,A,A,B,C,D,A,C,D,B".split(',')},
}`

let studentOutput = "export const STUDENTS_B: Record<number, any> = {\n";
// Extract elements from htmlPayload instead of parsing it normally
// It's a JS object definition, so I'll parse it safely.
const lines = htmlPayload.trim().split('\n');
for (const line of lines) {
  if (line.match(/^(\d+):/)) {
    const idMatch = line.match(/^(\d+):/);
    const id = idMatch[1];
    const nameMatch = line.match(/name:"(.*?)"/);
    const name = nameMatch ? nameMatch[1] : '';
    const answersMatch = line.match(/answers:"(.*?)".split/);
    let answers = [];
    if (answersMatch) {
       answers = answersMatch[1].split(',').map(a => a === 'N' || a === 'BLANK' ? '' : a);
    }
    studentOutput += `  ${id}: {name:"${name}", id:${id}, group:'B', previousScore: 0, answers: ${JSON.stringify(answers)}},\n`;
  }
}
studentOutput += "};\n";

let q = fs.readFileSync('src/data/quizData.ts', 'utf8');
q = q.replace(/export const STUDENTS_B: Record<number, any> = \{[\s\S]*?\};\n/, studentOutput);

fs.writeFileSync('src/data/quizData.ts', q);
console.log('done');
