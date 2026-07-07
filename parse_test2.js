const str = `### 45. Evaluate these facts regarding Hezekiah's sickness: / எசேக்கியாவின் வியாதி குறித்த இந்தக் கருத்துகளை மதிப்பீடு செய்யவும்:

Fact 1: Hezekiah died immediately from a terminal illness.

Fact 2: In response to Hezekiah’s heartfelt prayer, the Lord added fifteen years to his life.
கருத்து 1: எசேக்கியா கொடிய வியாதியால் உடனடியாக மரித்தார்.
கருத்து 2: எசேக்கியாவின் ஜெபத்தைக் கேட்டு, கர்த்தர் ஆயுசு நாட்களுடன் பதினைந்து வருடங்களைக் கூட்டிக் கொடுத்தார்.
A) Fact 1 is true, Fact 2 is false / கருத்து 1 சரி, கருத்து 2 தவறு
B) Fact 1 is false, Fact 2 is true / கருத்து 1 தவறு, கருத்து 2 சரி
C) Both Fact 1 and Fact 2 are true / கருத்து 1 மற்றும் 2 ஆகிய இரண்டும் சரி
D) Both Fact 1 and Fact 2 are false / கருத்து 1 மற்றும் 2 ஆகிய இரண்டும் தவறு`;

const matches = str.match(/### (\d+)\.\s(.*?)\s+A\)\s(.*?)\s+B\)\s(.*?)\s+C\)\s(.*?)\s+D\)\s(.*?)(?=\s+###|$)/gs);
console.log(matches ? matches.length : 0);
if(matches) console.log(matches[0]);
