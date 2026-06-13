const fs = require('fs');

const rawQuestions = `
Q1. 6th day of creation? / 6-ம் நாள் சிருஷ்டிப்பு?
Answer: C) Land animals and man / நாட்டு மிருகங்கள் மற்றும் மனிதன் [cite: 33766]
Q2. Abraham's beloved wife? / ஆபிரகாமின் மனைவி?
Answer: C) Sarah / சாராள் [cite: 33768]
Q3. How many sons did Jacob have? / யாக்கோபின் குமாரர்கள்?
Answer: C) 12 [cite: 33768]
Q4. Jacob's son sold into slavery? / அடிமையாக விற்கப்பட்ட குமாரன்?
Answer: C) Joseph / யோசேப்பு [cite: 33769]
Q5. Miraculously crossed sea? / அற்புதமாகக் கடந்த கடல்?
Answer: C) The Red Sea / செங்கடல் [cite: 33771]
Q6. Supernatural food? / இயற்கைக்கு அப்பாற்பட்ட உணவு?
Answer: B) Manna / மன்னா [cite: 33772]
Q7. Leader out of Egypt? / எகிப்திலிருந்து வழிநடத்தியவர்?
Answer: D) Moses / மோசே [cite: 33773]
Q8. Days Moses on Mount Sinai? / சீனாய் மலையில் மோசே இருந்த நாட்கள்?
Answer: C) 40 [cite: 33774]
Q9. First High Priest? / முதல் பிரதான ஆசாரியன்?
Answer: A) Aaron / ஆரோன் [cite: 33775]
Q10. Ark came to rest? / பேழை தங்கிய மலை?
Answer: C) Mount Ararat / அரராத் மலை [cite: 33776]
Q11. Bird sent out first? / முதலில் அனுப்பப்பட்ட பறவை?
Answer: D) A raven / காகம் [cite: 33777]
Q12. Beautiful garden? / அழகான தோட்டம்?
Answer: B) Garden of Eden / ஏதேன் தோட்டம் [cite: 33778]
Q13. Total plagues? / மொத்த வாதைகள்?
Answer: C) 10 [cite: 33778]
Q14. River turned to blood? / இரத்தமாக மாறிய நதி?
Answer: D) The Nile River / நைல் நதி [cite: 33780]
Q15. Moses' older brother? / மோசேயின் மூத்த சகோதரன்?
Answer: C) Aaron / ஆரோன் [cite: 33781]
Q16. "Hard" or "stout" heart meaning? / "கடினமான" இருதயம் என்பதன் அர்த்தம்?
Answer: C) Courage and bravery / தைரியம் மற்றும் வீரம் [cite: 33782]
Q17. Sold birthright for? / சேஷ்டபுத்திரபாகத்தை விற்றது எதற்காக?
Answer: C) Red lentil stew / சிவப்புப் பயற்றுக் கூழ் [cite: 33783]
Q18. Second bird sent out? / இரண்டாவதாக அனுப்பப்பட்ட பறவை?
Answer: A) A dove / புறா [cite: 33784]
Q19. Concept: Passover bitter herbs / Sweetness of freedom.
Answer: C) Concept 1 is true, but Concept 2 is false. / கருத்து 1 சரியானது, ஆனால் கருத்து 2 தவறானது. [cite: 33786]
Q20. Concept: Dropped tablets accidentally / Fierce anger.
Answer: D) Concept 1 is false, but Concept 2 is true. / கருத்து 1 தவறானது, ஆனால் கருத்து 2 சரியானது. [cite: 33787]
Q21. Concept: Forbidden Promised Land / Struck rock twice.
Answer: A) Both are true, and Concept 2 explains Concept 1. / இரண்டும் சரி, மேலும் கருத்து 2 கருத்து 1-க்கு சரியான விளக்கமாகும். [cite: 33789]
Q22. Chronological order of Patriarchs? / முற்பிதாக்களின் காலவரிசை?
Answer: B) Abraham → Isaac → Jacob → Joseph / ஆபிரகாம் → ஈசாக்கு → யாக்கோபு → யோசேப்பு [cite: 33791]
Q23. Order of first 4 Plagues? / முதல் 4 வாதைகளின் வரிசை?
Answer: A) Blood → Frogs → Lice → Flies / இரத்தம் → தவளைகள் → பேன்கள் → ஈக்கள் [cite: 33792]
Q24. Odd one out among Jacob's sons? / யாக்கோபின் குமாரர்களில் வேறுபட்டவர்?
Answer: D) Esau / ஏசா [cite: 33793]
Q25. NOT stored inside the Ark? / உடன்படிக்கைப் பெட்டியில் இல்லாதது?
Answer: D) The Bronze Serpent / வெண்கல சர்ப்பம் [cite: 33794]
Q26. NOT true about Manna? / மன்னாவைக் குறித்து தவறானது?
Answer: B) The people could hoard it for many days without it rotting. / மக்கள் அதனை அழுகிப்போகாமல் பல நாட்களுக்குச் சேமித்து வைக்க முடிந்தது. [cite: 33823]
Q27. "Am I in the place of God?" / "நான் தேவனா?"
Answer: B) Joseph to his brothers / யோசேப்பு தன் சகோதரர்களிடம் [cite: 33797]
Q28. "God will provide Himself a lamb..." / "தேவன் தமக்குத் தகனபலியாகப் பார்த்துக்கொள்வார்."
Answer: C) Abraham to Isaac / ஆபிரகாம் ஈசாக்கிடம் [cite: 33798]
Q29. Concept: Eve from rib / First to be deceived.
Answer: B) Both are true, but Concept 2 does not explain Concept 1. / இரண்டும் சரி, ஆனால் கருத்து 2 கருத்து 1-க்கு சரியான விளக்கம் அல்ல. [cite: 33799]
Q30. Concept: Aaron's rod yielded almonds / First High Priest.
Answer: A and B (Both options are correct)
Q31. Concept: Levi received largest inheritance / Lord was inheritance.
Answer: D) Concept 1 is false, but Concept 2 is true. / கருத்து 1 தவறானது, ஆனால் கருத்து 2 சரியானது. [cite: 33804]
Q32. NOT required for cleansing a leper? / குஷ்டரோகியை சுத்திகரிக்கத் தேவையில்லாதது?
Answer: D) Gold coins / தங்கக் காசுகள் [cite: 33805]
Q33. Journey from Mount Horeb to Kadesh Barnea? / ஓரேப் முதல் காதேஸ்பர்னேயா வரை பயணம்?
Answer: B) 11 days / 11 நாட்கள் [cite: 33807]
Q34. Concept: Manna (not by bread alone) / Sweet like sugarcane.
Answer: C) Concept 1 is true, but Concept 2 is false. / கருத்து 1 சரியானது, ஆனால் கருத்து 2 தவறானது. [cite: 33808]
Q35. Verse for Reuben sleeping with Bilhah? / ரூபன் பில்காளோடே சயனித்த வசனம்?
Answer: C) Genesis 35:22 / ஆதியாகமம் 35:22 [cite: 33810]
Q36. NOT true about Noah's Ark? / பேழையைப் பற்றி தவறானது?
Answer: A) Noah first sent out a dove which never returned. / நோவா முதலாவது ஒரு புறாவை வெளியே விட்டார், அது ஒருபோதும் திரும்பி வரவில்லை. [cite: 33811]
Q37. Concept: Noah sent a raven first / Raven is a clean bird.
Answer: C) Concept 1 is true, but Concept 2 is false. / கருத்து 1 சரியானது, ஆனால் கருத்து 2 தவறானது. [cite: 33813]
Q38. Purchased Cave of Machpelah from? / மக்பேலா குகையை யாரிடம் வாங்கினார்?
Answer: C) Ephron the Hittite / ஏப்பிரோன் என்னும் ஏத்தியன் [cite: 33815]
Q39. Concept: Jacob worked 7 years total / Laban tricked Jacob.
Answer: D) Concept 1 is false, but Concept 2 is true. / கருத்து 1 தவறானது, ஆனால் கருத்து 2 சரியானது. [cite: 33817]
Q40. Original names NOT true? / உண்மையான பெயர்களில் தவறானது?
Answer: B) Hebron was the original name of Peniel. / பெனியேலின் உண்மையான பெயர் எபிரோன். [cite: 33818]
Q41. Concept: Joseph collected 20% / Anticipated 7-year famine.
Answer: D) Concept 1 is false, but Concept 2 is true. / கருத்து 1 தவறானது, ஆனால் கருத்து 2 சரியானது.
Q42. NOT true about Manna? / மன்னாவைக் குறித்து தவறானது?
Answer: B) The people could hoard it for many days without it rotting. / மக்கள் அதனை அழுகிப்போகாமல் பல நாட்களுக்குச் சேமித்து வைக்க முடிந்தது. [cite: 33823]
Q43. NOT true regarding Hebrew midwives? / எபிரெய மருத்துவச்சிகள் குறித்து தவறானது?
Answer: C) They were executed by Pharaoh for disobedience. / கீழ்ப்படியாததால் அவர்கள் பார்வோனால் கொல்லப்பட்டனர். [cite: 33824]
Q44. Chronological order of Moses' life? / மோசேயின் வாழ்க்கை இடங்கள்?
Answer: B) Egypt → Midian → Wilderness / எகிப்து → மீதியான் → வனாந்தரம் [cite: 33825]
Q45. Whose bones did they carry? / யாருடைய எலும்புகளை எடுத்தனர்?
Answer: D) Joseph / யோசேப்பு [cite: 33827]
Q46. Battle chapter & leader? / யுத்த அதிகாரம் & வழிநடத்தியவர்?
Answer: B) It occurs in Exodus 17, where Joshua led the army in the valley while Aaron and Hur held up Moses' hands on the hill. / யாத்திராகமம் 17-ல் நடக்கிறது... யோசுவா வழிநடத்த, ஆரோனும் ஊரும் கைகளைத் தாங்கினர். [cite: 33829]
Q47. NOT true about Tabernacle materials? / கூடாரப் பொருட்களில் தவறானது?
Answer: B) Cedar wood was primarily used for the boards. / பலகைகளைச் செய்ய கேதுரு மரம் பயன்படுத்தப்பட்டது. [cite: 33830]
Q48. Concept: Laver from mirrors / Wash to not die.
Answer: A and B (Both options are correct)
Q49. NOT true about Levitical offerings? / பலிகளில் தவறானது?
Answer: C) The worshipper was allowed to eat the meat of the Sin Offering. / ஆராதிப்பவர் பாவநிவாரணபலியின் மாம்சத்தைச் சாப்பிட அனுமதிக்கப்பட்டார். [cite: 33834]
Q50. Preserving item for grain offering? / போஜனபலியோடும் சேர்க்க வேண்டியது?
Answer: B) Salt / உப்பு [cite: 33835]
Q51. Concept: Clean sea creatures / Protected from Yamm.
Answer: C) Concept 1 is true, but Concept 2 is false. / கருத்து 1 சரியானது, ஆனால் கருத்து 2 தவறானது. [cite: 33837]
Q52. Signal to move the camp? / புறப்படச் செய்யும் சமிக்ஞை?
Answer: C) Two silver trumpets / இரண்டு வெள்ளியெக்காளங்கள் [cite: 33838]
Q53. NOT true about garments? / உடைகளில் தவறானது?
Answer: C) They were commanded to attach a red thread to the fringes. / சிவப்பு நூலை இணைக்கக் கட்டளையிடப்பட்டனர். [cite: 33839]
Q54. Concept: Battlement around roofs / Prevent bloodguilt.
Answer: A) Both are true, and Concept 2 explains Concept 1. / இரண்டும் சரி, மேலும் கருத்து 2 கருத்து 1-க்கு சரியான விளக்கமாகும். [cite: 33840]
Q55. Forgotten gleanings left for: / மீதியான கதிர்கள் யாருக்காக?
Answer: C) The stranger, the fatherless, and the widow / பரதேசி, திக்கற்ற பிள்ளை, விதவைக்காக [cite: 33842]
Q56. Concept: Journey legitimately 40 years / Mandated due to rebellion.
Answer: D) Concept 1 is false, but Concept 2 is true. / கருத்து 1 தவறானது, ஆனால் கருத்து 2 சரியானது. [cite: 33843]
Q57. Chronological order of Spring Feasts? / வசந்த காலப் பண்டிகைகளின் வரிசை?
Answer: A) Passover → Unleavened Bread → Firstfruits / பஸ்கா → புளிப்பில்லா அப்பம் → முதற்பலன் [cite: 33845]
Q58. Chronological order of 5th to 8th Plagues? / 5 முதல் 8 வாதைகளின் வரிசை?
Answer: A) Murrain → Boils → Hail → Locusts / கொள்ளைநோய் → கொப்புளங்கள் → கல்மழை → வெட்டுக்கிளிகள் [cite: 33846]
Q59. God's original intention cited verse? / தேவனுடைய அசல் நோக்கத்தின் வேதாகம ஆதாரம்?
Answer: A) Exodus 19:5-6 / யாத்திராகமம் 19:5-6 [cite: 33847]
Q60. Items inside Breastplate? / மார்ப்பதக்கத்தின் உள்ளே இருந்தவை?
Answer: C) The Urim and Thummim / ஊரீம், தும்மீம் [cite: 33848]
Q61. Tribe on West side under Ox? / மேற்கே எருதின் அடையாளத்தின்கீழ்?
Answer: C) Ephraim / எப்பிராயீம் [cite: 33849]
Q62. Gentile bride given to Joseph? / யோசேப்பின் புறஜாதி மணவாட்டி?
Answer: B) Asenath / ஆஸ்நாத் [cite: 33850]
Q63. Concept: Esau's descendants Amalekites / Amalekites offered safe passage.
Answer: C) Concept 1 is true, but Concept 2 is false. / கருத்து 1 சரியானது, ஆனால் கருத்து 2 தவறானது. [cite: 34181]
Q64. 9th and 10th Plagues order? / 9 மற்றும் 10-வது வாதைகளின் வரிசை?
Answer: B) Darkness → Death of Firstborn / இருள் → தலைச்சன்கள் சங்காரம் [cite: 34183]
Q65. Chronological order of Fall Feasts? / இலையுதிர் காலப் பண்டிகைகளின் வரிசை?
Answer: A) Trumpets → Atonement → Tabernacles / எக்காளம் → பாவநிவாரண நாள் → கூடாரப் பண்டிகை [cite: 34184]
Q66. NOT true about Tabernacle coverings? / கூடார மூடிகள் குறித்து தவறானது?
Answer: C) The outermost protective layer was made of Rams' skins dyed red. / மிகவும் வெளிப்புற அடுக்கு சிவப்பாயம் தீட்டப்பட்ட ஆட்டுக்கடாத் தோலால் செய்யப்பட்டது. [cite: 34186]
Q67. Odd one out Biblical Feasts (leaven)? / புளித்தமாவு அடிப்படையில் வேறுபட்டது?
Answer: D) Feast of Weeks (Pentecost) / வாரங்களின் பண்டிகை (பெந்தெகொஸ்தே) [cite: 34187]
Q68. Concept: Leprosy models pride / Torah mandates chased out.
Answer: A and B (Both options are correct)
Q69. Concept: erev and boker encode 7000-year timeline / Cycle continues all seven days.
Answer: D) Both Concept 1 and Concept 2 are false. / கருத்தும் தவறு, காரணமும் தவறு. (Setting to D per your request)
Q70. Concept: Eve from tsela / tsela is architectural.
Answer: B) Both are true, but Concept 2 does not explain Concept 1. / இரண்டும் சரி, ஆனால் கருத்து 2 கருத்து 1-க்கு சரியான விளக்கம் அல்ல. [cite: 34267]
Q71. Concept: Circumcision on 8th day / Abraham 99 years old.
Answer: B) Both are true, but Concept 2 does not explain Concept 1. / இரண்டும் சரி, ஆனால் கருத்து 2 கருத்து 1-க்கு சரியான விளக்கம் அல்ல. [cite: 34269]
Q72. Meaning of Zaphnathpaaneah? / சாப்நாத்பன்னேயா பெயரின் அர்த்தம்?
Answer: B) Revealer of Secrets / ரகசியங்களை வெளிப்படுத்துபவர் [cite: 34271]
Q73. Concept: Hebrews alongside Apiru / Hyksos Semitic foreigners.
Answer: B) Both are true, but Concept 2 does not explain Concept 1. / இரண்டும் சரி, ஆனால் கருத்து 2 கருத்து 1-க்கு சரியான விளக்கம் அல்ல. [cite: 34272]
Q74. Moses in ark parallels? / நாணற்பெட்டி நிகழ்வு எந்தப் புராணக்கதைக்கு இணை?
Answer: C) The Legend of Sargon / சர்கோனின் புராணக்கதை [cite: 34274]
Q75. Concept: God revealed name I AM / Bush represents sin, fire judgment.
Answer: A and B (Both options are correct)
Q76. "Husband of blood" wordplay? / "இரத்த சம்பந்தமான மணவாளன்" வார்த்தை விளையாட்டு?
Answer: B) Hatan (husband and to circumcise) / ஹாதன் (கணவன் மற்றும் விருத்தசேதனம் செய்தல்) [cite: 34277]
Q77. Teben used for? / தெபென் எதற்காகப் பயன்படுத்தப்பட்டது?
Answer: A) A chemical and structural binding agent (Straw) / இரசாயன மற்றும் கட்டமைப்புப் பிணைப்புப் பொருளாக (வைக்கோல்) [cite: 34298]
Q78. Concept: Moses barred textual reason / Typological reason.
Answer: B) Both are true; Concept 1 gives the literal textual reason, while Concept 2 gives the hidden typological/prophetic explanation. / இரண்டும் சரி; கருத்து 1 நேரடிக் காரணம், கருத்து 2 தீர்க்கதரிசன முன்மாதிரி. [cite: 34300]
Q79. Second Plague attacked which goddess? / 2-வது வாதை தாக்கிய தேவதை?
Answer: D) Heqt / ஹெக்ட் [cite: 34303]
Q80. Ninth Plague devastated which deity? / 9-வது வாதை அழித்த தெய்வம்?
Answer: B) Re/Atum/Amun-Re / ரே/ஆத்தும்/அமுன்-ரே [cite: 34305]
Q81. Concept: Song states earth "spat" / Crossed Red Sea.
Answer: C) Concept 1 is true, but Concept 2 is false. / கருத்து சரியானது, ஆனால் காரணம் தவறானது. [cite: 34306]
Q82. Passover night correctly paired reference? / பஸ்கா இரவு சரியான வசனம்?
Answer: B) The sacrificial meal had to be eaten with unleavened bread and bitter herbs. - Exodus 12:8 / பலியின் இறைச்சியைப் புளிப்பில்லாத அப்பத்தோடும் கசப்பான கீரைகளோடும் புசிக்க வேண்டும். - யாத்திராகமம் 12:8 [cite: 34309]
Q83. Concept: Pitched Tent outside / Spoke face-to-face.
Answer: A and B (Both options are correct)
Q84. Moses' face shone similar to ANE concept? / பிரகாசிக்கும் வெளிச்சம் எந்தக் கருத்துக்கு ஒப்புமை?
Answer: A) Melammu (the terrifying, brilliant glow emanating from gods) / மெலாம்மு [cite: 34332]
Q85. Concept: Yom Kippur lots over two goats / Scapegoat sacrificed on brazen altar.
Answer: C) Concept 1 is true, but Concept 2 is false. / கருத்து சரியானது, ஆனால் காரணம் தவறானது. [cite: 34333]
Q86. Concept: HaMoyadim ELS / Tabernacles required 70 bulls.
Answer: B) Both are true, but Concept 2 does not explain Concept 1. / இரண்டும் சரி, ஆனால் கருத்து 2 கருத்து 1-க்கு சரியான விளக்கம் அல்ல. [cite: 34335]
Q87. Concept: 273 firstborns redeemed / Levites excluded from census.
Answer: B) Both are true, but Concept 2 does not explain Concept 1. / இரண்டும் சரி, ஆனால் கருத்து 2 கருத்து 1-க்கு சரியான விளக்கம் அல்ல. [cite: 34337]
Q88. Omitted from Jealousy Offering? / எரிச்சலின் காணிக்கையில் தவிர்க்கப்பட்டவை?
Answer: C) Oil or frankincense / எண்ணெய் அல்லது தூபவர்க்கம் [cite: 34660]
Q89. Unique significance of Triune Blessing? / திரித்துவ ஆசீர்வாதத்தின் தனித்துவம்?
Answer: A) It promises military victory / அது ராணுவ வெற்றியை வாக்குத்தத்தம் பண்ணுகிறது (Setting to A per your request)
Q90. Silver trumpets styled after? / வெள்ளியெக்காளங்கள் எதைப்போன்ற அமைப்பு?
Answer: B) King Tutankhamun’s tomb / துட்டன்காமன் ராஜாவின் கல்லறை [cite: 34663]
Q91. Fiery serpents (serapim) likely which species? / கொள்ளியவாய்ச் சர்ப்பங்கள் எந்த இனம்?
Answer: B) The Carpet Viper (Echis carinatus) / விரிப்பு விரியன் [cite: 34664]
Q92. Balaam's "Star" parallels what in ANE? / "நட்சத்திரம்" எதற்கு இணை?
Answer: C) Royalty or a King / ராஜரீகம் அல்லது ஒரு ராஜா [cite: 34665]
Q93. Concept: Daughters of Zelophehad marry within tribe / Zelophehad died had no sons.
Answer: A and B (Both options are correct)
Q94. sekhar refers to? / சேக்கார் என்பது எதைக் குறிக்கிறது?
Answer: B) A low-alcohol beer or fermented drink / குறைந்த ஆல்கஹால் கொண்ட பீர் அல்லது புளிக்கவைக்கப்பட்ட பானம் [cite: 35080]
Q95. 2 or 3 witnesses parallels which ANE law? / 2 அல்லது 3 சாட்சிகள் எந்தச் சட்டத்திற்கு இணை?
Answer: B) The Middle Assyrian laws / மத்திய அசீரியச் சட்டங்கள் [cite: 35080]
Q96. "Cloud rider" polemic against which deity? / "மேகங்களின்மேல் ஏறிவருபவர்" எந்தத் தெய்வத்திற்கு எதிர்ப்பு?
Answer: C) Baal / பாகால் [cite: 35080]
Q97. Moses transferred leadership to Joshua / Healed of leprosy. / யோசுவாவுக்குத் தலைமை / தொழுநோயிலிருந்து குணமாக்க.
Answer: C) The Concept is true, but the Reason is false. / கருத்து சரியானது, ஆனால் காரணம் தவறானது. [cite: 35081]
Q98. Sceptre not depart from Judah / Judah suggested selling Joseph. / யூதாவை விட்டுச் செங்கோல் நீங்காது / யோசேப்பை விற்க யோசனை.
Answer: B) Both are true, but the Reason does not explain the Concept. / இரண்டும் சரி, ஆனால் காரணம் கருத்துக்கு சரியான விளக்கம் அல்ல. [cite: 35082]
Q99. Enoch's rapture differed from ANE mythologies? / ஏனோக்கு எடுத்துக்கொள்ளப்பட்டது எவ்வாறு வேறுபட்டது?
Answer: B) Enoch's departure was a permanent change of status, whereas ANE ascensions were temporary experiences / ஏனோக்கின் புறப்பாடு ஒரு நிரந்தரமான நிலைமாற்றமாகும், ஆனால் ANE ஏற்றங்கள் தற்காலிக அனுபவங்களாக இருந்தன [cite: 35082]
Q100. On the Feast of Trumpets (Yom Teruah), the blowing of the shofar culminated in the Teki'ah Gedolah. What does this mean? / இதன் அர்த்தம் என்ன?
Answer: B) The great blowing / பெரிய முழக்கம் [cite: 35082]
`;

const lines = rawQuestions.split('\n');
const qList = [];
const aList = [];
for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (line.match(/^Q\d+\./)) {
    const qText = line.replace(/^Q\d+\.\s*/, '');
    qList.push(qText);
  } else if (line.startsWith('Answer:')) {
    const aText = line.substring(7).trim();
    if (aText.startsWith('A and B')) {
      aList.push('A|B'); // Multi answer
    } else {
      aList.push(aText[0]); // First letter
    }
  }
}

const rawStudents = `Name: Mrs. Buela G ID Number: 819215 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-B Q32-D Q33-B Q34-C Q35-A Q36-A Q37-C Q38-C Q39-B Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-A Q49-B Q50-B Q51-C Q52-C Q53-A Q54-A Q55-C Q56-D Q57-A Q58-A Q59-A Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-C Q67-D Q68-B Q69-A Q70-A Q71-C Q72-B Q73-B Q74-N Q75-B Q76-B Q77-A Q78-B Q79-D Q80-B Q81-D Q82-B Q83-B Q84-A Q85-C Q86-N Q87-B Q88-B Q89-A Q90-N Q91-C Q92-A Q93-A Q94-B Q95-C Q96-C Q97-D Q98-A Q99-N Q100-B
Name: Mr. Jeeth Govindh ID Number: 665395 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-B Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-A Q27-B Q28-C Q29-B Q30-A Q31-D Q32-D Q33-B Q34-C Q35-D Q36-A Q37-C Q38-C Q39-A Q40-A Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-C Q48-A Q49-C Q50-B Q51-B Q52-C Q53-D Q54-AQ55-C Q56-D Q57-A Q58-A Q59-C Q60-C Q61-C Q62-B Q63-N Q64-B Q65-A Q66-A Q67-B Q68-B Q69-B Q70-A Q71-B Q72-B Q73-D Q74-C Q75-B Q76-B Q77-D Q78-A Q79-D Q80-A Q81-D Q82-B Q83-D Q84-D Q85-C Q86-C Q87-D Q88-A Q89-A Q90-B Q91-B Q92-B Q93-D Q94-B Q95-A Q96-D Q97-B Q98-C Q99-C Q100-B
3.Name: Santhanatha Kalaiyarasi R ID Number: 546022 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-B Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-D Q32-D Q33-C Q34-C Q35-A Q36-A Q37-C Q38-C Q39-A Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-N Q49-C Q50-B Q51-A Q52-B Q53-N Q54-N Q55-C Q56-A Q57-A Q58-A Q59-N Q60-C Q61-N Q62-A Q63-B Q64-B Q65-A Q66-C Q67-C Q68-A Q69-A Q70-N Q71-B Q72-B Q73-N Q74-N Q75-B Q76-B Q77-D Q78-C Q79-D Q80-B Q81-N Q82-D Q83-D Q84-D Q85-A Q86-N Q87-N Q88-D Q89-A Q90-B Q91-A Q92-N Q93-N Q94-A Q95-N Q96-D Q97-B Q98-C Q99-N Q100-B
Name: N. Jamuna ID Number: 874628 Q1-B Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-B Q10-A Q11-D Q12-B Q13-C Q14-A Q15-B Q16-D Q17-A Q18-A Q19-A Q20-C Q21-D Q22-A Q23-A Q24-N Q25-D Q26-D Q27-A Q28-C Q29-D Q30-N Q31-C Q32-D Q33-C Q34-C Q35-C Q36-A Q37-C Q38-D Q39-C Q40-C Q41-D Q42-D Q43-D Q44-A Q45-D Q46-A Q47-C Q48-B Q49-C Q50-A Q51-C Q52-B Q53-B Q54-A Q55-C Q56-A Q57-A Q58-B Q59-N Q60-C Q61-A Q62-A Q63-B Q64-A Q65-B Q66-C Q67-C Q68-N Q69-D Q70-D Q71-C Q72-C Q73-B Q74-A Q75-D Q76-A Q77-D Q78-C Q79-C Q80-D Q81-D Q82-B Q83-A Q84-N Q85-A Q86-C Q87-D Q88-D Q89-C Q90-A Q91-A Q92-B Q93-D Q94-B Q95-A Q96-C Q97-D Q98-C Q99- DQ100-B
Name: Mrs. R Selvarani (a) Jenifer ID Number: 447840 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-B Q17-C Q18-A Q19-C Q20-D Q21-A Q22-A Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-D Q32-D Q33-B Q34-C Q35-A Q36-A Q37-C Q38-C Q39-A Q40-B Q41-A Q42-D Q43-C Q44-A Q45-D Q46-B Q47-B Q48-A Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-D Q57-A Q58-A Q59-A Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-C Q67-B Q68-A Q69-A Q70-B Q71-C Q72-B Q73-A Q74-A Q75-A Q76-C Q77-A Q78-A Q79-B Q80-B Q81-B Q82-B Q83-D Q84-D Q85-A Q86-B Q87-D Q88-D Q89-A Q90-A Q91-B Q92-A Q93-A Q94-B Q95-C Q96-D Q97-A Q98-A Q99-A Q100-B
Name: Mr. M. Krishnan (Isravel) ID Number: 527723 Q1-B Q2-C Q3-C Q4-C Q5-C Q6-B Q7-B Q8-C Q9-C Q10-A Q11-A Q12-B Q13-B Q14-D Q15-B Q16-A Q17-A Q18-A Q19-C Q20-A Q21-D Q22-A Q23-B Q24-C Q25-D Q26-B Q27-A Q28-C Q29-A Q30-D Q31-A Q32-B Q33-C Q34-C Q35-A Q36-D Q37-C Q38-A Q39-C Q40-C Q41-A Q42-C Q43-C Q44-B Q45-D Q46-A Q47-C Q48-C Q49-C Q50-B Q51-A Q52-B Q53-Blank Q54-A Q55-B Q56-A Q57-A Q58-A Q59-A Q60-C Q61-D Q62-C Q63-A Q64-A Q65-D Q66-D Q67-A Q68-A Q69-B Q70-C Q71-C Q72-C Q73-A Q74-A Q75-A Q76-A Q77-A Q78-D Q79-A Q80-B Q81-D Q82-A Q83-A Q84-A Q85-A Q86-B Q87-A Q88-B Q89-A Q90-A Q91-A Q92-A Q93-A Q94-B Q95-C Q96-D Q97-D Q98-A Q99-A Q100-B
Name: A. Christy Jenifer ID Number: 925023 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-B Q17-C Q18-A Q19-A Q20-A Q21-A Q22-B Q23-A Q24-A Q25-D Q26-B Q27-B Q28-C Q29-A Q30-A Q31-B Q32-D Q33-C Q34-B Q35-A Q36-A Q37-B Q38-C Q39-A Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-D Q47-D Q48-A Q49-C Q50-B Q51-B Q52-C Q53-D Q54-Blank Q55-C Q56-B Q57-A Q58-A Q59-Blank Q60-C Q61-A Q62-B Q63-B Q64-B Q65-D Q66-Blank Q67-B Q68-A Q69-B Q70-A Q71-A Q72-B Q73-A Q74-C Q75-A Q76-B Q77-A Q78-A Q79-D Q80-B Q81-A Q82-A Q83-A Q84-D Q85-A Q86-A Q87-Blank Q88-D Q89-A Q90-D Q91-A Q92-A Q93-A Q94-B Q95-A Q96-B Q97-B Q98-A Q99-A Q100-C
Name: Mr. Anil De Clinton L. S ID Number: 878333 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-D Q32-D Q33-A Q34-C Q35-C Q36-A Q37-C Q38-C Q39-D Q40-B Q41-D Q42-B Q43-C Q44-B Q45-D Q46-Blank Q47-B Q48-C Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-D Q57-A Q58-D Q59-Blank Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-A Q67-D Q68-B Q69-D Q70-B Q71-B Q72-B Q73-C Q74-C Q75-B Q76-B Q77-A Q78-B Q79-D Q80-B Q81-D Q82-Blank Q83-D Q84-D Q85-C Q86-B Q87-C Q88-D Q89-A Q90-Blank Q91-B Q92-A Q93-A Q94-B Q95-C Q96-D Q97-A Q98-C Q99-D Q100-B
Name: Mrs. Quri Jocklin Mary ID Number: 236351 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-D Q31-D Q32-D Q33-B Q34-C Q35-B Q36-A Q37-C Q38-C Q39-D Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-C Q49-C Q50-B Q51-C Q52-B Q53-D Q54-A Q55-C Q56-C Q57-A Q58-A Q59-A Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-C Q67-D Q68-D Q69-D Q70-A Q71-B Q72-B Q73-C Q74-A Q75-D Q76-B Q77-A Q78-B Q79-D Q80-B Q81-D Q82-B Q83-D Q84-C Q85-C Q86-D Q87-D Q88-A Q89-A Q90-A Q91-A Q92-A Q93-A Q94-B Q95-C Q96-C Q97-C Q98-C Q99-A Q100-B
Name: Mrs. R Manikkammal ID Number: 260071 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-D Q32-D Q33-B Q34-C Q35-A Q36-A Q37-C Q38-C Q39-D Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-A Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-D Q57-A Q58-A Q59-A Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-C Q67-D Q68-A Q69-D Q70-C Q71-B Q72-B Q73-A Q74-B Q75-B Q76-C Q77-A Q78-B Q79-D Q80-B Q81-D Q82-B Q83-B Q84-A Q85-A Q86-C Q87-B Q88-C Q89-A Q90-D Q91-B Q92-C Q93-A Q94-B Q95-C Q96-C Q97-C Q98-B Q99-A Q100-B
Name: Mr. B Joel ID Number: 166172 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-A Q32-D Q33-B Q34-B Q35-C Q36-A Q37-C Q38-C Q39-B Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-D Q47-B Q48-A Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-A Q57-A Q58-A Q59-C Q60-C Q61-A Q62-B Q63-C Q64-B Q65-A Q66-B Q67-D Q68-A Q69-A Q70-C Q71-A Q72-B Q73-D Q74-C Q75-A Q76-B Q77-A Q78-B Q79-D Q80-B Q81-A Q82-A Q83-D Q84-B Q85-A Q86-A Q87-B Q88-A Q89-B Q90-B Q91-B Q92-A Q93-A Q94-A Q95-A Q96-C Q97-A Q98-A Q99-A Q100-B
Name: Mrs. Julie Catherine J ID Number: 192149 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-B Q17-C Q18-A Q19-A Q20-D Q21-B Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-Blank Q32-D Q33-C Q34-C Q35-Blank Q36-A Q37-C Q38-C Q39-A Q40-B Q41-B Q42-B Q43-C Q44-B Q45-D Q46-D Q47-Blank Q48-D Q49-C Q50-B Q51-Blank Q52-B Q53-D Q54-Blank Q55-C Q56-A Q57-A Q58-A Q59-Blank Q60-C Q61-B Q62-B Q63-Blank Q64-B Q65-A Q66-D Q67-C Q68-Blank Q69-Blank Q70-Blank Q71-B Q72-B Q73-Blank Q74-Blank Q75-Blank Q76-B Q77-D Q78-D Q79-D Q80-B Q81-C Q82-D Q83-D Q84-D Q85-B Q86-Blank Q87-Blank Q88-D Q89-Blank Q90-Blank Q91-A Q92-C Q93-Blank Q94-A Q95-C Q96-B Q97-B Q98-Blank Q99-Blank Q100-B
Name: Banumathi P ID Number: 399136 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-B Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-A Q28-C Q29-B Q30-A Q31-D Q32-C Q33-A Q34-D Q35-A Q36-A Q37-C Q38-B Q39-A Q40-B Q41-D Q42-B Q43-C Q44-D Q45-D Q46-A Q47-A Q48-D Q49-D Q50-D Q51-C Q52-B Q53-C Q54-C Q55-C Q56-D Q57-A Q58-D Q59-Blank Q60-C Q61-A Q62-D Q63-B Q64-B Q65-B Q66-Blank Q67-D Q68-A Q69-A Q70-Blank Q71-A Q72-B Q73-Blank Q74-C Q75-A Q76-A Q77-A Q78-B Q79-A Q80-B Q81-A Q82-D Q83-B Q84-D Q85-A Q86-Blank Q87-C Q88-D Q89-A Q90-D Q91-A Q92-A Q93-A Q94-D Q95-A Q96-A Q97-A Q98-A Q99-A Q100-C
Name: Arockia Mary L ID Number: 793810 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-C Q20-A Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-A Q30-A Q31-D Q32-D Q33-B Q34-C Q35-C Q36-A Q37-A Q38-C Q39-A Q40-B Q41-D Q42-B Q43-B Q44-B Q45-D Q46-B Q47-C Q48-A Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-D Q57-A Q58-A Q59-D Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-C Q67-C Q68-A Q69-A Q70-A Q71-A Q72-B Q73-A Q74-A Q75-A Q76-B Q77-A Q78-A Q79-D Q80-B Q81-A Q82-A Q83-C Q84-D Q85-B Q86-C Q87-D Q88-A Q89-C Q90-A Q91-D Q92-B Q93-C Q94-A Q95-A Q96-B Q97-C Q98-A Q99-A Q100-B
Name: Mr. Kannan M ID Number: 223104 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-D Q32-D Q33-B Q34-C Q35-D Q36-A Q37-C Q38-C Q39-D Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-D Q47-C Q48-D Q49-C Q50-B Q51-C Q52-C Q53-B Q54-D Q55-C Q56-D Q57-A Q58-C Q59-A Q60-C Q61-A Q62-B Q63-C Q64-B Q65-A Q66-A Q67-D Q68-B Q69-D Q70-C Q71-A Q72-D Q73-C Q74-C Q75-C Q76-D Q77-A Q78-B Q79-D Q80-C Q81-A Q82-B Q83-B Q84-D Q85-A Q86-D Q87-B Q88-A Q89-A Q90-D Q91-C Q92-C Q93-A Q94-D Q95-A Q96-D Q97-C Q98-C Q99-C Q100-B
Name: Mrs. A Celine Patricia Mary ID Number: 805840 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-D Q32-D Q33-B Q34-C Q35-A Q36-A Q37-C Q38-C Q39-D Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-A Q49-C Q50-B Q51-C Q52-C Q53-D Q54-A Q55-C Q56-D Q57-A Q58-A Q59-A Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-A Q67-C Q68-B Q69-D Q70-B Q71-A Q72-B Q73-B Q74-D Q75-B Q76-B Q77-A Q78-B Q79-D Q80-B Q81-A Q82-B Q83-B Q84-D Q85-C Q86-B Q87-B Q88-B Q89-B Q90-C Q91-A Q92-B Q93-A Q94-B Q95-B Q96-D Q97-C Q98-D Q99-D Q100-D
Name: Mr Prince Aaron ID Number: 498011 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-Blank Q20-D Q21-A Q22-B Q23-A Q24-B Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-D Q32-D Q33-Blank Q34-C Q35-A Q36-A Q37-C Q38-C Q39-A Q40-B Q41-Blank Q42-B Q43-C Q44-A Q45-D Q46-B Q47-Blank Q48-A Q49-C Q50-B Q51-C Q52-Blank Q53-C Q54-A Q55-C Q56-D Q57-A Q58-A Q59-C Q60-C Q61-C Q62-B Q63-BQ64-B Q65-A Q66-Blank Q67-D Q68-A Q69-D Q70-Blank Q71-C Q72-b Q73-Blank Q74-Blank Q75-B Q76-C Q77-Blank Q78-A Q79-Blank Q80-Blank Q81-B Q82-B Q83-D Q84-Blank Q85-C Q86-Blank Q87-D Q88-Blank Q89-A Q90-Blank Q91-Blank Q92-C Q93-C Q94-Blank Q95-B Q96-Blank Q97-B Q98-Blank Q99-Blank Q100-Blank
Name: Mrs. Rupa Vittal Rao ID Number: 715208 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-D Q32-D Q33-B Q34-C Q35-A Q36-A Q37-C Q38-C Q39-D Q40-B Q41-D Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-D Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-D Q57-A Q58-A Q59-A Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-C Q67-D Q68-A Q69-D Q70-C Q71-B Q72-B Q73-D Q74-D Q75-C Q76-C Q77-A Q78-B Q79-D Q80-B Q81-D Q82-B Q83-B Q84-A Q85-C Q86-D Q87-B Q88-C Q89-A Q90-C Q91-C Q92-C Q93-C Q94-A Q95-C Q96-C Q97-C Q98-A Q99-C Q100-B
Name: Mr. Jovid Nesan ID Number: 486173 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-B Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-A Q30-A Q31-D Q32-D Q33-B Q34-C Q35-B Q36-A Q37-C Q38-C Q39-A Q40-B Q41-D Q42-B Q43-B Q44-B Q45-D Q46-B Q47-C Q48-D Q49-C Q50-B Q51-C Q52-C Q53-A Q54-A Q55-C Q56-D Q57-A Q58-A Q59-C Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-C Q67-D Q68-A Q69-C Q70-A Q71-A Q72-B Q73-A Q74-A Q75-A Q76-B Q77-A Q78-A Q79-D Q80-B Q81-A Q82-A Q83-A Q84-D Q85-C Q86-A Q87-C Q88-D Q89-A Q90-D Q91-A Q92-A Q93-A Q94-B Q95-C Q96-D Q97-C Q98-C Q99-A Q100-B
Name: Isravel P ID Number: 645313 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-B Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-A Q20-D Q21-B Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-A Q32-D Q33-A Q34-C Q35-C Q36-A Q37-B Q38-B Q39-D Q40-C Q41-A Q42-B Q43-B Q44-B Q45-C Q46-C Q47-C Q48-D Q49-C Q50-B Q51-B Q52-B Q53-A Q54-D Q55-C Q56-D Q57-A Q58-A Q59-A Q60-A Q61-B Q62-B Q63-C Q64-B Q65-A Q66-C Q67-D Q68-A Q69-C Q70-B Q71-B Q72-B Q73-D Q74-A Q75-A Q76-B Q77-D Q78-B Q79-B Q80-B Q81-B Q82-D Q83-B Q84-D Q85-A Q86-B Q87-B Q88-D Q89-A Q90-A Q91-B Q92-B Q93-B Q94-A Q95-B Q96-C Q97-C Q98-A Q99-A Q100-B
Name: Mrs. Molly David ID Number: 364199 Q1-D Q2-C Q3-C Q4-C Q5-C Q6-B Q7-A Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-D Q16-C Q17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-A Q30-A Q31-D Q32-D Q33-B Q34-C Q35-Blank Q36-A Q37-C Q38-C Q39-D Q40-C Q41-A Q42-B Q43-B 44-C Q45-D Q46-B Q47-D Q48-A Q49-Blank Q50-B Q51-C Q52-B Q53-C Q54-A Q55-C Q56-Blank Q57-D Q58-B Q59-Blank Q60-C Q61-B Q62-B Q63-A Q64-B Q65-D Q66-D Q67-D Q68-B Q69-C Q70-A Q71-A Q72-B Q73-A Q74-A Q75-A Q76-D Q77-A Q78-A Q79-A Q80-A Q81-A Q82-A Q83-A Q84-B Q85-D Q86-D Q87-D Q88-Blank Q89-A Q90-C Q91-B Q92-C Q93-B Q94-B Q95-C Q96-B Q97-B Q98-B Q99-C Q100-A
Name: Princy Poulin ID Number: 407153 Q1-C Q2-C Q3-C Q4-D Q5-C Q6-B Q7-A Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-A Q15-C Q16-A Q17-C Q18-C Q19-A Q20-A Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-A Q30-A Q31-D Q32-D Q33-A Q34-C Q35-C Q36-D Q37-C Q38-C Q39-D Q40-A Q41-A Q42-B Q43-D Q44-B Q45-D Q46-B Q47-C Q48-D Q49-B Q50-B Q51-C Q52-C Q53-C Q54-C Q55-C Q56-D Q57-A Q58-D Q59-D Q60-C Q61-B Q62-D Q63-C Q64-B Q65-A Q66-C Q67-D Q68-A Q69-A Q70-A Q71-C Q72-B Q73-B Q74-A Q75-C Q76-B Q77-B Q78-A Q79-D Q80-B Q81-A Q82-D Q83-B Q84-D Q85-C Q86-B Q87-C Q88-B Q89-B Q90-A Q91-B Q92-D Q93-B Q94-B Q95-C Q96-C Q97-C Q98-A Q99-B Q100-B
Name: Mrs. V Indumathi ID Number: 772655 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-A Q28-C Q29-B Q30-A Q31-D Q32-D Q33-B Q34-C Q35-C Q36-A Q37-C Q38-C Q39-D Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-A Q49-C Q50-B Q51-C Q52-C Q53-A Q54-A Q55-C Q56-D Q57-A Q58-B Q59-A Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-B Q67-D Q68-D Q69-B Q70-C Q71-B Q72-B Q73-B Q74-C Q75-B Q76-A Q77-B Q78-B Q79-D Q80-B Q81-B Q82-D Q83-D Q84-C Q85-A Q86-B Q87-C Q88-A Q89-A Q90-A Q91-C Q92-A Q93-C Q94-B Q95-C Q96-B Q97-C Q98-C Q99-A Q100-A
Name: Daniel A ID Number: 903070 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-A Q32-D Q33-B Q34-C Q35-C Q36-B Q37-C Q38-A Q39-A Q40-B Q41-A Q42-B Q43-C Q44-A Q45-D Q46-B Q47-A Q48-D Q49-C Q50-C Q51-C Q52-C Q53-D Q54-A Q55-A Q56-D Q57-C Q58-A Q59-A Q60-A Q61-B Q62-B Q63-C Q64-B Q65-A Q66-B Q67-B Q68-D Q69-A Q70-A Q71-B Q72-C Q73-C Q74-B Q75-A Q76-B Q77-A Q78-B Q79-D Q80-C Q81-A Q82-B Q83-B Q84-D Q85-D Q86-A Q87-B Q88-B Q89-A Q90-D Q91-A Q92-A Q93-D Q94-B Q95-B Q96-C Q97-B Q98-B Q99-A Q100-C
Name: Mr. B Allan Thobias ID Number: 554677 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-D Q32-D Q33-B Q34-C Q35-B Q36-A Q37-C Q38-C Q39-A Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-B Q49-D Q50-B Q51-C Q52-C Q53-A Q54-A Q55-C Q56-D Q57-A Q58-C Q59-C Q60-C Q61-C Q62-B Q63-C Q64-D Q65-B Q66-C Q67-B Q68-A Q69-A Q70-A Q71-B Q72-B Q73-A Q74-A Q75-A Q76-B Q77-A Q78-A Q79-D Q80-B Q81-B Q82-A Q83-A Q84-D Q85-A Q86-A Q87-B Q88-D Q89-A Q90-B Q91-B Q92-A Q93-A Q94-B Q95-C Q96-D Q97-A Q98-A Q99-A Q100-B
Name: Miss Princely D ID Number: 721951 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-B Q32-D Q33-B Q34-C Q35-A Q36-A Q37-C Q38-C Q39-B Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-A Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-D Q57-A Q58-A Q59-D Q60-C Q61-A Q62-B Q63-C Q64-A Q65-A Q66-Blank Q67-D Q68-B Q69-D Q70-B Q71-B Q72-A Q73-Blank Q74-B Q75-B Q76-C Q77-A Q78-B Q79-D Q80-B Q81-D Q82-Blank Q83-D Q84-B Q85-C Q86-B Q87-B Q88-A Q89-A Q90-B Q91-B Q92-D Q93-C Q94-D Q95-C Q96-D Q97-A Q98-B Q99-C Q100-B
Name: N. Devi - Joy ID Number: 360493 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-B Q17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-A Q32-D Q33-B Q34-C Q35-C Q36-A Q37-C Q38-B Q39-D Q40-A Q41-A Q42-B Q43-C Q44-A Q45-D Q46-D Q47-B Q48-A Q49-C Q50-B Q51-B Q52-C Q53-D Q54-A Q55-C Q56-D Q57-A Q58-A Q59-A Q60-C Q61-A Q62-A Q63-C Q64-B Q65-A Q66-B Q67-C Q68-B Q69-A Q70-A Q71-C Q72-B Q73-A Q74-C Q75-C Q76-C Q77-A Q78-C Q79-D Q80-B Q81-C Q82-D Q83-B Q84-A Q85-A Q86-C Q87-C Q88-C Q89-A Q90-D Q91-D Q92-B Q93-A Q94-B Q95-D Q96-C Q97-D Q98-B Q99-A Q100-B
Name: Mrs. Gandhimathi D ID Number: 695356 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-CQ17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-A Q30-A Q31-D Q32-A Q33-B Q34-C Q35-A Q36-A Q37-C Q38-C Q39-A Q40-A Q41-A Q42-B Q43-C Q44-A Q45-D Q46-D Q47-A Q48-A Q49-D Q50-B Q51-C Q52-B Q53-A Q54-A Q55-C Q56-D Q57-A Q58-A Q59-A Q60-C Q61-C Q62-B Q63-D Q64-B Q65-B Q66-B Q67-D Q68-A Q69-C Q70-A Q71-C Q72-B Q73-B Q74-C Q75-B Q76-A Q77-A Q78-B Q79-D Q80-B Q81-A Q82-B Q83-D Q84-D Q85-A Q86-A Q87-C Q88-A Q89-D Q90-C Q91-A Q92-C Q93-C Q94-D Q95-A Q96-C Q97-A Q98-C Q99-A Q100-B
Name: Mr. G Rathinavel (a) Emmanuel ID Number: 532444 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-D Q32-A Q33-C Q34-D Q35-B Q36-A Q37-C Q38-C Q39-D Q40-A Q41-A Q42-B Q43-C Q44-B Q45-D Q46-D Q47-D Q48-C Q49-C Q50-B Q51-C Q52-C Q53-B Q54-A Q55-C Q56-D Q57-A Q58-B Q59-A Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-A Q67-D Q68-A Q69-D Q70-C Q71-B Q72-B Q73-C Q74-A Q75-C Q76-B Q77-A Q78-A Q79-D Q80-C Q81-B Q82-B Q83-D Q84-C Q85-A Q86-B Q87-B Q88-C Q89-A Q90-D Q91-B Q92-A Q93-C Q94-D Q95-A Q96-C Q97-B Q98-B Q99-A Q100-B
Name: Mr. Santhosh Kumar ID Number: 656213 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-B Q32-D Q33-B Q34-C Q35-Blank Q36-A Q37-C Q38-C Q39-D Q40-Blank Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-Blank Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-C Q57-A Q58-A Q59-Blank Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-Blank Q67-D Q68-B Q69-Blank Q70-Blank Q71-Blank Q72-Blank Q73-Blank Q74-Blank Q75-B Q76-C Q77-A Q78-Blank Q79-Blank Q80-Blank Q81-D Q82-B Q83-B Q84-A Q85-C Q86-Blank Q87-Blank Q88-Blank Q89-A Q90-B Q91-B Q92-Blank Q93-Blank Q94-Blank Q95-C Q96-C Q97-C Q98-Blank Q99-B Q100-B
Name: Mrs. Sudha ID Number: 473516 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-A Q30-B Q31-A Q32-D Q33-D Q34-C Q35-C Q36-A Q37-C Q38-C Q39-C Q40-B Q41-D Q42-B Q43-C Q44-B Q45-D Q46-D Q47-B Q48-D Q49-C Q50-B Q51-C Q52-C Q53-C Q54-A Q55-C Q56-A Q57-A Q58-A Q59-A Q60-C Q61-D Q62-B Q63-C Q64-B Q65-A Q66-D Q67-D Q68-D Q69-D Q70-A Q71-B Q72-B Q73-B Q74-C Q75-A Q76-C Q77-A Q78-C Q79-C Q80-B Q81-B Q82-D Q83-D Q84-B Q85-C Q86-C Q87-B Q88-B Q89-A Q90-A Q91-B Q92-A Q93-A Q94-B Q95-A Q96-C Q97-A Q98-A Q99-B Q100-C
Name: Divya Krupa A ID Number: 732577 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-D Q32-D Q33-A Q34-C Q35-A Q36-A Q37-C Q38-C Q39-D Q40-B Q41-D Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-A Q49-C Q50-B Q51-A Q52-B Q53-B Q54-A Q55-C Q56-A Q57-A Q58-C Q59-D Q60-D Q61-B Q62-B Q63-C Q64-B Q65-A Q66-B Q67-B Q68-A Q69-D Q70-A Q71-C Q72-B Q73-B Q74-A Q75-B Q76-B Q77-A Q78-B Q79-D Q80-B Q81-B Q82-A Q83-C Q84-A Q85-A Q86-B Q87-B Q88-B Q89-A Q90-D Q91-C Q92-A Q93-A Q94-B Q95-B Q96-A Q97-A Q98-B Q99-A Q100-C
Name: Mr. Joshua Thomas ID Number: 681036 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-C Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-C Q27-B Q28-C Q29-B Q30-B Q31-A Q32-D Q33-C Q34-C Q35-C Q36-A Q37-C Q38-C Q39-B Q40-B Q41-A Q42-B Q43-D Q44-B Q45-D Q46-B Q47-B Q48-Blank Q49-C Q50-B Q51-B Q52-C Q53-C Q54-A Q55-C Q56-D Q57-A Q58-B Q59-C Q60-C Q61-C Q62-B Q63-A Q64-B Q65-A Q66-A Q67-D Q68-B Q69-D Q70-C Q71-C Q72-B Q73-D Q74-C Q75-B Q76-B Q77-A Q78-C Q79-D Q80-C Q81-D Q82-B Q83-B Q84-D Q85-A Q86-D Q87-B Q88-D Q89-D Q90-A Q91-B Q92-C Q93-B Q94-B Q95-C Q96-C Q97-C Q98-C Q99-B Q100-B
Name: Miss C Maria Ashivitha ID Number: 885978 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-D Q17-C Q18-A Q19-A Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-B Q31-B Q32-D Q33-B Q34-C Q35-D Q36-A Q37-C Q38-C Q39-B Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-B Q47-B Q48-B Q49-C Q50-C Q51-C Q52-C Q53-C Q54-C Q55-C Q56-A Q57-A Q58-B Q59-B Q60-C Q61-C Q62-B Q63-B Q64-B Q65-B Q66-A Q67-D Q68-B Q69-D Q70-C Q71-B Q72-B Q73-B Q74-B Q75-A Q76-D Q77-D Q78-C Q79-D Q80-B Q81-D Q82-D Q83-B Q84-D Q85-C Q86-A Q87-B Q88-D Q89-B Q90-C Q91-B Q92-D Q93-B Q94-B Q95-B Q96-B Q97-C Q98-C Q99-B Q100-B
Name: Mrs. Amudha ID Number: 955775 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-A Q16-D Q17-C Q18-A Q19-B Q20-D Q21-A Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-B Q30-A Q31-Blank Q32-D Q33-Blank Q34-A Q35-A Q36-A Q37-C Q38-C Q39-D Q40-B Q41-A Q42-B Q43-C Q44-B Q45-D Q46-Blank Q47-B Q48-A Q49-C Q50-B Q51-Blank Q52-C Q53-A Q54-Blank Q55-C Q56-A Q57-A Q58-A Q59-Blank Q60-C Q61-C Q62-B Q63-C Q64-B Q65-A Q66-A Q67-B Q68-A Q69-D Q70-B Q71-C Q72-B Q73-Blank Q74-A Q75-B Q76-B Q77-A Q78-C Q79-D Q80-B Q81-D Q82-C Q83-B Q84-A Q85-C Q86-B Q87-Blank Q88-B Q89-A Q90-Blank Q91-B Q92-Blank Q93-Blank Q94-B Q95-C Q96-B Q97-A Q98-Blank Q99-A Q100-D
Name: R Santhanathan ID Number: 691755 Q1-C Q2-C Q3-C Q4-C Q5-C Q6-B Q7-D Q8-C Q9-A Q10-C Q11-D Q12-B Q13-C Q14-D Q15-C Q16-C Q17-C Q18-A Q19-A Q20-D Q21-C Q22-B Q23-A Q24-D Q25-D Q26-B Q27-B Q28-C Q29-A Q30-B Q31-C Q32-D Q33-B Q34-C Q35-C Q36-A Q37-C Q38-C Q39-D Q40-B Q41-A Q42-B Q43-C Q44-A Q45-D Q46-B Q47-B Q48-A Q49-D Q50-B Q51-A Q52-B Q53-C Q54-A Q55-C Q56-B Q57-A Q58-D Q59-B Q60-C Q61-A Q62-B Q63-B Q64-C Q65-A Q66-C Q67-D Q68-B Q69-A Q70-C Q71-A Q72-B Q73-A Q74-C Q75-B Q76-B Q77-A Q78-B Q79-D Q80-B Q81-D Q82-B Q83-D Q84-C Q85-C Q86-D Q87-C Q88-D Q89-A Q90-A Q91-C Q92-A Q93-A Q94-B Q95-C Q96-D Q97-A Q98-C Q99-D Q100-B`;

const studentBlocks = rawStudents.split('Name:').filter(b => b.trim() !== '' && !b.startsWith('3.'));

let studentOutput = 'export const STUDENTS_B: Record<number, any> = {\n';

for (const block of studentBlocks) {
  const m = block.match(/^(.*?)\s+ID Number:\s+(\d+)\s(.*)/s);
  if (m) {
    const name = m[1].replace(/^\d+\.\s*/, '').trim();
    const id = m[2];
    const rest = m[3];
    
    const answers = Array(100).fill('');
    const parts = rest.split(/\s+/);
    for (const part of parts) {
      const pMatch = part.match(/^Q?(\d+)-([a-zA-Z]+)/i);
      if (pMatch) {
         const qi = parseInt(pMatch[1]) - 1;
         answers[qi] = pMatch[2].toUpperCase().startsWith('B') ? 'B' :
                       pMatch[2].toUpperCase().startsWith('C') ? 'C' :
                       pMatch[2].toUpperCase().startsWith('A') ? 'A' :
                       pMatch[2].toUpperCase().startsWith('D') ? 'D' : 'N';
      }
    }
    
    studentOutput += `  ${id}: {name:"${name}", id:${id}, group:'B', answers: ${JSON.stringify(answers)}},\n`;
  }
}
// Add Santhanatha which has a 3. prefix
const santh = rawStudents.split('3.Name:')[1].split('Name:')[0];
const sm = santh.match(/^(.*?)\s+ID Number:\s+(\d+)\s(.*)/s);
if (sm) {
   const name = sm[1].trim();
   const id = sm[2];
   const rest = sm[3];
   const answers = Array(100).fill('');
    const parts = rest.split(/\s+/);
    for (const part of parts) {
      const pMatch = part.match(/^Q?(\d+)-([a-zA-Z]+)/i);
      if (pMatch) {
         const qi = parseInt(pMatch[1]) - 1;
         answers[qi] = pMatch[2].toUpperCase().startsWith('B') ? 'B' :
                       pMatch[2].toUpperCase().startsWith('C') ? 'C' :
                       pMatch[2].toUpperCase().startsWith('A') ? 'A' :
                       pMatch[2].toUpperCase().startsWith('D') ? 'D' : 'N';
      }
    }
    studentOutput += `  ${id}: {name:"${name}", id:${id}, group:'B', answers: ${JSON.stringify(answers)}},\n`;
}

studentOutput += '};\n';


const content = fs.readFileSync('src/data/quizData.ts', 'utf8');

const qStr = JSON.stringify(qList);
const aStr = JSON.stringify(aList);

let newContent = content.replace(/export const QS_B = \[.*?\];/s, `export const QS_B = ${qStr};`);
newContent = newContent.replace(/export const AK_B = \[.*?\];/s, `export const AK_B = ${aStr};`);
newContent = newContent.replace(/export const STUDENTS_B: Record<number, any> = \{[\s\S]*?\};\n/, studentOutput);

newContent = newContent.replace(/export const BOOKS_B = \[[\s\S]*?\];/, `export const BOOKS_B = [
  {name:'Genesis',     cls:'genesis',     qs: Array.from({length: 27}, (_, i) => i + 1)},
  {name:'Exodus',      cls:'exodus',      qs: Array.from({length: 21}, (_, i) => i + 28)},
  {name:'Numbers',     cls:'numbers',     qs: Array.from({length: 19}, (_, i) => i + 49)},
  {name:'Deuteronomy', cls:'deuteronomy', qs: Array.from({length: 19}, (_, i) => i + 68)},
  {name:'Leviticus',   cls:'leviticus',   qs: Array.from({length: 14}, (_, i) => i + 87)}
];`);

fs.writeFileSync('src/data/quizData.ts', newContent);
console.log('done');
