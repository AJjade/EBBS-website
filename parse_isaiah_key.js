import fs from 'fs';

const raw = `1-C: Both facts accurately reflect Isaiah chapter 8. / இரண்டு கருத்துக்களும் ஏசாயா 8-ன் படி சரியானவை.
2-D: God offered repentance, and the people did not immediately cry out. / தேவன் மனந்திரும்ப வாய்ப்பளித்தார், மக்கள் உடனடியாகக் கதறவில்லை.
3-A: Ahaz refused to ask for a sign hypocritically. / ஆகாஸ் அடையாளத்தைக் கேட்க மறுத்து மாய்மாலமாகப் பதிலளித்தான்.
4-B: Purification is through the Spirit of burning, not grace. / சுத்திகரிப்பு சுட்டெரிப்பின் ஆவியினால் நடக்கும், கிருபையினால் அல்ல.
5-D: They would be consumed by fire, and the temple was filled with God's glory. / அவர்கள் அக்கினியால் பட்சிக்கப்படுவார்கள், தேவாலயம் மகிமையால் நிறைந்திருந்தது.
6-D: The book is not chronological, and his death is in historical tradition. / புத்தகம் காலவரிசைப்படி இல்லை, அவரது மரணம் சரித்திர பாரம்பரியத்தில் உள்ளது.
7-B: Syria (not Judah) and Israel would be forsaken before the child matures. / குழந்தை வளரும் முன் சீரியாவும் இஸ்ரவேலும் கைவிடப்படும்.
8-D: The vision is in Micah 4, and swords turn into plowshares. / இந்த தரிசனம் மீகா 4-ல் உள்ளது, பட்டயங்கள் மண்வெட்டிகளாக மாறும்.
9-D: Uzziah and Jotham did right; Ahaz sacrificed to Molech, not Dagon. / உசியாவும் யோதாமும் செம்மையானதைச் செய்தனர்; ஆகாஸ் மோலேக்கிற்குப் பலியிட்டான்.
10-B: The men fell by the sword in war, not famine. / ஆண்கள் பஞ்சத்தால் அல்ல, பட்டயத்தால் மடிந்தார்கள்.
11-B: The vineyard produced wild/bitter grapes. / திராட்சைத் தோட்டம் கசப்பான (காட்டு) கனிகளையே கொடுத்தது.
12-D: Deliverance from demons at the cross is not listed in Isaiah. / பிசாசுகளிடமிருந்து விடுதலை என்பது ஏசாயாவில் பட்டியலிடப்படவில்லை.
13-B: God is portrayed as a careful owner of the vineyard. / தேவன் திராட்சைத் தோட்டத்தின் கவனமுள்ள எஜமானுக்கு ஒப்பிடப்படுகிறார்.
14-C: People will hide in the rocks from the Lord's terror. / மக்கள் கர்த்தரின் பயங்கரத்திற்கு விலகிக் கண்மலைகளில் ஒளிந்துகொள்வார்கள்.
15-A: The Lord questions the leaders for oppressing the poor. / ஏழைகளை ஒடுக்கியதற்காகத் தலைவர்களைத் தேவன் நியாயம் விசாரிக்கிறார்.
16-B: It refers to the grace of the Son, not the Father. / இது குமாரனின் கிருபையைக் குறிக்கிறது, பிதாவின் கிருபையை அல்ல.
17-C: Giving excessive rain is not mentioned in God's care. / மிகுதியான மழையைக் கொடுத்தார் என்பது பராமரிப்பில் குறிப்பிடப்படவில்லை.
18-A: The idols they trusted will completely vanish. / அவர்கள் நம்பிய விக்கிரகங்கள் முற்றிலும் ஒழிந்துபோகும்.
19-C: This verse refers to the women of Zion, not the men. / இந்த வசனம் சீயோன் பெண்களைக் குறிக்கிறது, ஆண்களை அல்ல.
20-A: The Lord will destroy their supply of bread and water. / தேவன் அவர்களின் அப்பம் மற்றும் தண்ணீரின் ஆதரவை அழிப்பார்.
21-B: The kings in Sheol mocked Babylon's king; they did not applaud. / பாதாளத்தின் ராஜாக்கள் பாபிலோன் ராஜாவை ஏளனம் செய்தனர், கைதட்டவில்லை.
22-C: Both facts correctly describe the Messianic prophecies in chapter 9. / இரண்டு கருத்துக்களும் மேசியாவின் தீர்க்கதரிசனங்களைச் சரியாகக் கூறுகின்றன.
23-B: Babylon was filled with occult practices, not peace and joy. / பாபிலோன் மந்திரவாதம் நிறைந்தது, சமாதானமும் மகிழ்ச்சியும் அல்ல.
24-B: Assyria acted out of its own pride, not obedient submission. / அசீரியா தேவனுக்குக் கீழ்ப்படியாமல் தன் பெருமையினால் செயல்பட்டது.
25-A: The shoot signifies the Kingdom's restoration, not divine eternity. / துளிர் ராஜ்யத்தின் மறுசீரமைப்பைக் குறிக்கிறது, நித்தியத்தையல்ல.
26-C: People sought the occult, bringing God's judgment of famine. / மக்கள் அந்நிய பழக்கங்களை நாடினர், அதனால் பஞ்சத்தின் நியாயத்தீர்ப்பு வந்தது.
27-B: The Lord will have mercy on Jacob/Israel, not Abraham/Isaac. / கர்த்தர் யாக்கோபுக்கு/இஸ்ரவேலுக்கு இரங்குவார்.
28-C: Both chapters describe the failure and corruption of leaders. / இரண்டு அதிகாரங்களும் தலைவர்களின் வீழ்ச்சியையும் அநீதியையும் கூறுகின்றன.
29-C: Chapter 12 is a joyful song of salvation and gratitude. / அதிகாரம் 12 ஒரு மகிழ்ச்சியான மீட்பின் மற்றும் நன்றியறிதலின் பாடலாகும்.
30-C: A remnant will return, and God will cut down the proud Assyrian army. / மீதியானவர்கள் திரும்புவார்கள், அசீரியப் படையைத் தேவன் அழிப்பார்.
31-A: The lion represents the invading Assyrian army. / சிங்கம் படையெடுத்து வரும் அசீரியர்களைக் குறிக்கிறது.
32-D: Isaiah saw the Spirit and the Holy One of Israel. / ஏசாயா ஆவியையும் இஸ்ரவேலின் பரிசுத்தரையும் கண்டார்.
33-A: Theodor Herzl called for the return of the Jewish people to Israel. / தியோடர் ஹெர்சல் யூதர்களை இஸ்ரவேலுக்குத் திரும்பும்படி அழைத்தார்.
34-A: King Pekah of Israel slaughtered 120,000 men of Judah. / இஸ்ரவேலின் ராஜா பெக்கா யூதாவின் 1,20,000 பேரைக் கொன்றான்.
35-B: The name points to the time of Judah's judgment/captivity. / இந்தப் பெயர் யூதாவின் சிறையிருப்பு காலத்தைக் குறிக்கிறது.
36-D: Six woes are recorded in Isaiah chapter 5. / ஏசாயா 5-ல் ஆறு சாபங்கள் (ஐயோ) பதிவு செய்யப்பட்டுள்ளன.
37-B: God stirred up the Medes against Babylon. / பாபிலோனுக்கு விரோதமாகத் தேவன் மேதியர்களை எழுப்பினார்.
38-B: Isaiah was called to proclaim God's message of holiness. / தேவனுடைய பரிசுத்தத்தை அறிவிக்க ஏசாயா அழைக்கப்பட்டார்.
39-A: The Messiah will judge with righteousness and equity. / மேசியா நீதியினாலும் நேர்மையினாலும் நியாயம் செய்வார்.
40-B: Ahaz's hypocrisy matches those with a form of godliness in 2 Tim 3:5. / ஆகாஸின் மாய்மாலம் 2 தீமோத்தேயு 3:5-ல் உள்ளவர்களுக்கு ஒப்பாகும்.
41-A: The watchman needs spiritual vision to see coming danger, not blessing. / ஜாமக்காரன் ஆபத்தைக் காண விழிப்பாயிருக்க வேண்டும், ஆசீர்வாதத்தை அல்ல.
42-A: Moab's fertile fields will be destroyed, not restored. / மோவாபின் வயல்வெளிகள் அழிக்கப்படும், சீரமைக்கப்படாது.
43-C: Those who trusted Egypt and Ethiopia will be ashamed. / எகிப்தையும் எத்தியோப்பியாவையும் நம்பியவர்கள் வெட்கப்படுவார்கள்.
44-C: The Lord watches before intervening to judge and purify. / தேவன் நியாயந்தீர்த்துச் சுத்திகரிக்கும் முன் அமர்ந்திருந்து கவனிக்கிறார்.
45-B: It is the "City of Destruction" not Restoration. / அது "அழிவின் பட்டணம்", மறுசீரமைப்பின் பட்டணம் அல்ல.
46-A: The prophecy in Chapter 14 is against Philistia, not Syria. / அதிகாரம் 14-ல் உள்ள தீர்க்கதரிசனம் பெலிஸ்தியாவிற்கு விரோதமானது, சீரியாவிற்கு அல்ல.
47-A: Babylon fell during Belshazzar's feast in Daniel 5, not Daniel 4. / பாபிலோன் தானியேல் 5-ல் வீழ்ந்தது, தானியேல் 4-ல் அல்ல.
48-C: Forgetting God led to judgment for both Israel and Syria. / தேவனை மறந்ததால் இஸ்ரவேலுக்கும் சீரியாவிற்கும் நியாயத்தீர்ப்பு வந்தது.
49-A: Assyria will lead away Egypt and Ethiopia, not Syria. / அசீரியா எகிப்தையும் எத்தியோப்பியாவையும் சிறைபிடிக்கும், சீரியாவை அல்ல.
50-C: God's judgment targets Egypt's economy, leaders, and idols. / தேவனுடைய நியாயத்தீர்ப்பு எகிப்தின் பொருளாதாரம் மற்றும் விக்கிரகங்களைத் தாக்கும்.
51-C: Priests failed to distinguish between what is holy and unholy. / பரிசுத்தமானதற்கும் அசுத்தமானதற்கும் உள்ள வித்தியாசத்தைக் காட்ட ஆசாரியர்கள் தவறினர்.
52-B: The Lord will send a perverse spirit among Egypt's leaders. / கர்த்தர் எகிப்தின் தலைவர்களுக்குள் மாறுபாடான ஆவியை அனுப்புவார்.
53-B: The strong one bringing down pride is Assyria. / பெருமையைத் தாழ்த்த வரும் பலவான் அசீரியா.
54-B: Moab is the specific example of a nation trodden down. / மிதிக்கப்படும் தேசத்திற்கு மோவாப் உதாரணமாகக் காட்டப்பட்டுள்ளது.
55-B: The Lord will swallow up death and wipe away tears (sorrow and pain). / தேவன் மரணத்தை ஜெயமாக விழுங்கி, கண்ணீரை (துக்கத்தை) துடைப்பார்.
56-C: Moab's glory will end in exactly three years. / மோவாபின் மகிமை சரியாக மூன்று வருடங்களில் முடிவடையும்.
57-A: The Lord will speak through men of foreign/strange lips. / கர்த்தர் அந்நிய பாஷை பேசும் மக்களினாலே பேசுவார்.
58-A: Psalm 45:12 references the wealth of Tyre as an offering. / தீருவின் செல்வம் காணிக்கையாவது சங்கீதம் 45:12-ல் உள்ளது.
59-D: Woe is pronounced to the proud crown of Ephraim. / எப்பிராயீமின் பெருமையான கிரீடத்திற்கு ஐயோ என்று சொல்லப்படுகிறது.
60-A: We wait for the way of God's judgments (justice/righteousness). / தேவனுடைய நியாயத்தீர்ப்பின் வழிகளுக்காகக் காத்திருக்கிறோம்.
61-C: The Lord will judge both heavenly and earthly rebellious powers. / வானத்திலும் பூமியிலும் உள்ள அதிகாரங்களைக் கர்த்தர் நியாயந்தீர்ப்பார்.
62-C: Both facts accurately describe the burdens on Dumah (Edom) and Arabia. / ஏதோம் மற்றும் அரேபியா மீதான பாரங்களை இரு கருத்துக்களும் சரியாகக் கூறுகின்றன.
63-C: The judgment will impartially affect all classes of society. / நியாயத்தீர்ப்பு சமூகத்தின் அனைத்து தரப்பினரையும் பாரபட்சமின்றி தாக்கும்.
64-C: They trusted in weapons instead of God and partied instead of repenting. / அவர்கள் தேவனைத் தேடாமல் ஆயுதங்களை நம்பி, மனந்திரும்பாமல் களியாட்டத்தில் ஈடுபட்டனர்.
65-C: Tyre was a wealthy trading hub that became arrogantly self-sufficient. / தீரு பெருமையடைந்த ஒரு மிகப்பெரிய செல்வச் செழிப்பான வியாபார மையமாகும்.
66-C: Israel is compared to threshed grain experiencing God's discipline. / இஸ்ரவேல் கர்த்தரின் தண்டனையைக் கடந்து செல்லும் போரடிக்கப்படும் தானியத்திற்கு ஒப்பிடப்படுகிறது.
67-C: Because laws were broken, the earth is cursed, yet a remnant praises God. / பிரமாணங்களை மீறியதால் சாபம் வந்தது, எனினும் மீதியானவர்கள் தேவனைத் துதிப்பர்.
68-C: The "Valley of Vision" describes panic, distress, and confusion on rooftops. / தரிசனப் பள்ளத்தாக்கு பயத்தினாலும் குழப்பத்தினாலும் நிறைந்திருப்பதை விவரிக்கிறது.
69-C: Tyre's fall brings sorrow, and it was ordained by the Lord. / தீருவின் வீழ்ச்சி துக்கத்தைக் கொண்டுவரும், அதைத் தீர்மானித்தது கர்த்தரே.
70-D: The roles are reversed; Shebna was proud, and Eliakim was a type of Christ. / செப்னா பெருமைக்காரன், எலியாக்கீம் கிறிஸ்துவுக்கு அடையாளம் (கருத்துக்கள் மாற்றிச் சொல்லப்பட்டுள்ளன).
71-B: The fifth woe is directed at those wise in their own eyes. / ஐந்தாவது ஐயோ தங்களை ஞானிகள் என்று நினைப்பவர்களுக்கு உரியது.
72-A: Judah sought refuge in the shadow of Pharaoh. / யூதா பார்வோனின் நிழலில் அடைக்கலம் தேடியது.
73-D: Both the helper (Egypt) and the helped (Judah) will perish together. / சகாயம் செய்யும் எகிப்தும், சகாயம் பெறும் யூதாவும் சேர்ந்தே அழிவார்கள்.
74-B: Sorrow and sighing shall flee away when the redeemed return. / மீட்கப்பட்டவர்கள் வரும்போது சஞ்சலமும் தவிப்பும் ஓடிப்போகும்.
75-B: Hezekiah turned his face to the wall to pray. / எசேக்கியா தன் முகத்தைச் சுவர்ப்புறமாகத் திருப்பி ஜெபித்தான்.
76-B: Lebanon will soon be turned into a fruitful field. / லீபனோன் விரைவில் செழிப்பான வயல்வெளியாக மாறும்.
77-B: The princes are rebellious and companions of thieves. / பிரபுக்கள் முரடரும் திருடருக்குத் தோழருமாய் இருக்கிறார்கள்.
78-A: A generous person devises generous things. / தயாள குணமுள்ளவன் தயாளமானவைகளை யோசிப்பான்.
79-B: The fire will devour the thorns and briers of the Assyrians. / அக்கினி அசீரியரின் முட்களையும் நெருஞ்சில்களையும் பட்சிக்கும்.
80-D: The heart of the rash will understand knowledge. / பதற்றமுள்ளவர்களின் இருதயம் அறிவை உணர்ந்துகொள்ளும்.
81-C: Isaiah prophesied the Babylonian exile and the captivity of Hezekiah's descendants. / பாபிலோனிய சிறையிருப்பையும் எசேக்கியாவின் சந்ததியார் சிறைபிடிக்கப்படுவதையும் ஏசாயா உரைத்தார்.
82-C: God is an everlasting rock to the faithful and humbles the proud. / தேவன் விசுவாசிகளுக்குக் கன்மலையாகவும், பெருமையானவர்களைத் தாழ்த்துபவராகவும் இருக்கிறார்.
83-C: The enemy's dreams will be frustrated, fulfilled when 185,000 Assyrians died. / எதிரிகளின் கனவு பலிக்காது, இது 1,85,000 அசீரியர்கள் மரித்தபோது நிறைவேறியது.
84-C: Israel blooming again is seen as fulfilling prophecy in modern times. / இஸ்ரவேல் மீண்டும் துளிர்ப்பது தீர்க்கதரிசனத்தின் நிறைவேற்றமாகக் கருதப்படுகிறது.
85-D: God struck them less severely, and He gathers them from the Euphrates to Egypt. / தேவன் அவர்களைக் குறைவாகவே தண்டித்தார், அவர்களை எகிப்து வரை கூட்டிச் சேர்ப்பார்.
86-C: God destroys fortresses and acts as a refuge from the storm. / தேவன் அரண்களை அழித்து, பெருவெள்ளத்திற்குப் புகலிடமாக இருக்கிறார்.
87-C: The bodily resurrection and the judgment of Leviathan (Satan) are prophesied. / உயிர்த்தெழுதலும் லிவியதானின் (சாத்தான்) நியாயத்தீர்ப்பும் உரைக்கப்பட்டுள்ளன.
88-A: "Isaiah" means "The Salvation of the Lord". / "ஏசாயா" என்றால் "கர்த்தரின் இரட்சிப்பு" என்று பொருள்.
89-C: He who walks righteously and despises the gain of oppressions/bribes. / நீதியாய் நடந்து, இடுக்கண் செய்து வரும் ஆதாயத்தை வெறுப்பவன்.
90-A: Amos rebuked Israel for similar social injustices. / சமூக அநீதிகளுக்காக இஸ்ரவேலை ஆமோஸ் கண்டித்தார்.
91-C: The bread of adversity and the water of affliction. / துன்பத்தின் அப்பமும் உபத்திரவத்தின் தண்ணீரும்.
92-C: Isaiah's father was Amoz. / ஏசாயாவின் தகப்பன் ஆமோத்.
93-B: Return to Him from whom they have deeply revolted. / அவர்கள் விட்டு விலகினவரிடமே திரும்ப வேண்டும்.
94-A: Rabshakeh mocked Hezekiah's trust in Egypt. / எகிப்தை நம்பியிருந்ததை ரப்சாக்கே ஏளனம் செய்தான்.
95-A: Strengthen the weak hands and make firm the feeble knees. / தளர்ந்த கைகளைத் திடப்படுத்தி, முழங்கால்களைப் பலப்படுத்துங்கள்.
96-A: Say to those with a fearful heart, "Be strong." / மனம் பதறுகிறவர்களைப் பார்த்து "திடன் கொள்ளுங்கள்" என்று சொல்லுங்கள்.
97-D: It refers to the unfaithful/hypocritical Jews in Zion. / இது சீயோனில் உள்ள உண்மையற்ற யூதர்களைக் குறிக்கிறது.
98-D: This cruel day of wrath was prophesied against Babylon. / இந்தக் கொடிய நாள் பாபிலோனுக்கு விரோதமாக உரைக்கப்பட்டது.
99-C: Hezekiah showed the treasures to Babylonian envoys, leading to captivity in Judah. / எசேக்கியா செல்வங்களைப் பாபிலோனியர்களிடம் காட்டியதால் யூதா சிறைபிடிக்கப்படும்.
100-A: The Assyrian invasion ravaged Lebanon, Carmel, and Sharon. / அசீரிய படையெடுப்பு லீபனோன், கர்மேல், சாரோனை அழித்தது.`;

let questions = [];

const lines = raw.split('\n');
for (const line of lines) {
    if (!line.trim()) continue;
    const match = line.match(/^(\d+)-([A-D]):\s*(.*)$/);
    if (match) {
        questions.push({
            qNum: parseInt(match[1]),
            correctAnswer: match[2],
            explanation: match[3],
            text: `Question ${match[1]}`,
            options: {
                A: "Option A",
                B: "Option B",
                C: "Option C",
                D: "Option D"
            }
        });
    }
}

fs.writeFileSync('isaiah_key.json', JSON.stringify(questions, null, 2));

