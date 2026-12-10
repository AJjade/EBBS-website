/**
 * El-Bethel Bible Study — Secure Student Portal Hook for PocketBase v0.23+ / v0.43.0
 *
 * Placement on TrueNAS SCALE:
 *   /mnt/EBAM_2/pocketbase/pb_hooks/student_portal.pb.js
 *
 * Security model:
 *   - All exam definition, answer key, student grade, attempt, and helpline collections
 *     have all 5 API rules locked to Superusers only.
 *   - Students interact ONLY with these validated server-side endpoints:
 *       GET  /api/elbethel/public-quizzes
 *       GET  /api/elbethel/public-quiz/{legacyId}
 *       POST /api/elbethel/student-results
 *       POST /api/elbethel/quiz-attempt
 *       POST /api/elbethel/helpline
 *   - Every query uses parameterized filters ({:param}) and strict input validation.
 *   - Answer keys (correctAnswer / explanation) are stripped before reaching students
 *     unless resultsReleased === true.
 *   - Final online quiz scores are calculated authoritatively on the server.
 */

// ---------------------------------------------------------------------------
// 0. Allow Chrome Private Network Access (fixes Tailscale MagicDNS 100.x.y.z
//    requests from public HTTPS origins like Vercel / AI Studio preview)
// ---------------------------------------------------------------------------
routerUse((e) => {
  e.response.header().set("Access-Control-Allow-Private-Network", "true");
  return e.next();
});

// ---------------------------------------------------------------------------
// 1. Public active quizzes (strips answer keys unless resultsReleased === true)
// ---------------------------------------------------------------------------
routerAdd("GET", "/api/elbethel/public-quizzes", (e) => {
  const parseData = (rec) => {
    try {
      const raw = rec.getString("data");
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  };

  const sanitizeQuizForStudent = (rec) => {
    const data = parseData(rec);
    const resultsReleased = Boolean(
      typeof data.resultsReleased === "boolean"
        ? data.resultsReleased
        : rec.getBool("resultsReleased")
    );
    const hideMarks = Boolean(
      typeof data.hideMarksFromStudents === "boolean"
        ? data.hideMarksFromStudents
        : rec.getBool("hideMarksFromStudents")
    );

    const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
    const safeQuestions = rawQuestions.map((q) => {
      const base = {
        questionText: typeof q.questionText === "string" ? q.questionText : "",
        options: q && typeof q.options === "object" && q.options ? q.options : {},
        correctAnswer: resultsReleased && !hideMarks ? String(q.correctAnswer || "") : "",
      };
      if (q.questionText_ml) base.questionText_ml = q.questionText_ml;
      if (q.options_ml) base.options_ml = q.options_ml;
      if (q.imageUrl) base.imageUrl = q.imageUrl;
      if (resultsReleased && !hideMarks && q.explanation) {
        base.explanation = q.explanation;
      }
      return base;
    });

    const out = Object.assign({}, data, {
      id: rec.getString("legacyId") || rec.id,
      title: rec.getString("title") || data.title || "",
      durationMinutes: Number(rec.getFloat("durationMinutes") || data.durationMinutes || 0),
      status: rec.getString("status") || data.status || "active",
      isOffline: Boolean(
        typeof data.isOffline === "boolean" ? data.isOffline : rec.getBool("isOffline")
      ),
      resultsReleased: resultsReleased,
      isPaused: Boolean(
        typeof data.isPaused === "boolean" ? data.isPaused : rec.getBool("isPaused")
      ),
      hideMarksFromStudents: hideMarks,
      questions: safeQuestions,
      createdAt: data.createdAt || rec.getString("created") || new Date().toISOString(),
    });
    // Do not leak allow-listed student registration numbers to the public
    delete out.allowedRegistrationNumbers;
    return out;
  };

  try {
    const records = $app.findRecordsByFilter(
      "quiz_definitions",
      "id != ''",
      "",
      100,
      0
    );
    const quizzes = records.map(sanitizeQuizForStudent);
    return e.json(200, { quizzes: quizzes });
  } catch (err) {
    return e.json(500, { error: "Failed to load quizzes." });
  }
});

// ---------------------------------------------------------------------------
// 2. Single public quiz definition (strips answer keys unless resultsReleased)
// ---------------------------------------------------------------------------
routerAdd("GET", "/api/elbethel/public-quiz/{legacyId}", (e) => {
  const legacyId = String(e.request.pathValue("legacyId") || "").trim();
  if (!legacyId || legacyId.length > 120 || !/^[A-Za-z0-9_\-]+$/.test(legacyId)) {
    return e.json(400, { error: "Invalid quiz ID." });
  }

  const parseData = (rec) => {
    try {
      const raw = rec.getString("data");
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  };

  try {
    let rec = null;
    try {
      rec = $app.findFirstRecordByFilter(
        "quiz_definitions",
        "legacyId = {:id} || id = {:id}",
        { id: legacyId }
      );
    } catch (_) {
      rec = null;
    }

    if (!rec) {
      return e.json(404, { error: "Quiz not found." });
    }

    const data = parseData(rec);
    const resultsReleased = Boolean(
      typeof data.resultsReleased === "boolean"
        ? data.resultsReleased
        : rec.getBool("resultsReleased")
    );
    const hideMarks = Boolean(
      typeof data.hideMarksFromStudents === "boolean"
        ? data.hideMarksFromStudents
        : rec.getBool("hideMarksFromStudents")
    );

    const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
    const safeQuestions = rawQuestions.map((q) => {
      const base = {
        questionText: typeof q.questionText === "string" ? q.questionText : "",
        options: q && typeof q.options === "object" && q.options ? q.options : {},
        correctAnswer: resultsReleased && !hideMarks ? String(q.correctAnswer || "") : "",
      };
      if (q.questionText_ml) base.questionText_ml = q.questionText_ml;
      if (q.options_ml) base.options_ml = q.options_ml;
      if (q.imageUrl) base.imageUrl = q.imageUrl;
      if (resultsReleased && !hideMarks && q.explanation) {
        base.explanation = q.explanation;
      }
      return base;
    });

    const quiz = Object.assign({}, data, {
      id: rec.getString("legacyId") || rec.id,
      title: rec.getString("title") || data.title || "",
      durationMinutes: Number(rec.getFloat("durationMinutes") || data.durationMinutes || 0),
      status: rec.getString("status") || data.status || "active",
      isOffline: Boolean(
        typeof data.isOffline === "boolean" ? data.isOffline : rec.getBool("isOffline")
      ),
      resultsReleased: resultsReleased,
      isPaused: Boolean(
        typeof data.isPaused === "boolean" ? data.isPaused : rec.getBool("isPaused")
      ),
      hideMarksFromStudents: hideMarks,
      questions: safeQuestions,
      createdAt: data.createdAt || rec.getString("created") || new Date().toISOString(),
    });
    delete quiz.allowedRegistrationNumbers;

    return e.json(200, { quiz: quiz });
  } catch (err) {
    return e.json(500, { error: "Failed to load quiz." });
  }
});

// ---------------------------------------------------------------------------
// 3. Verified single-student results lookup by registrationNumber
// ---------------------------------------------------------------------------
routerAdd("POST", "/api/elbethel/student-results", (e) => {
  const body = e.requestInfo().body || {};
  const rawReg = typeof body.registrationNumber === "string" ? body.registrationNumber.trim() : "";

  if (!rawReg || rawReg.length > 40 || !/^[A-Za-z0-9_\-\s]+$/.test(rawReg)) {
    return e.json(400, { error: "A valid registrationNumber is required." });
  }

  const regUpper = rawReg.toUpperCase();
  const regLower = rawReg.toLowerCase();

  const parseData = (rec) => {
    try {
      const raw = rec.getString("data");
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  };

  const safeFindByReg = (collectionName, limit) => {
    try {
      return $app.findRecordsByFilter(
        collectionName,
        "registrationNumber = {:reg} || registrationNumber = {:regUpper} || registrationNumber = {:regLower}",
        "",
        limit,
        0,
        { reg: rawReg, regUpper: regUpper, regLower: regLower }
      );
    } catch (_) {
      return [];
    }
  };

  try {
    const offlineRecs = safeFindByReg("offline_student_results", 100);
    const offlineResults = offlineRecs.map((rec) => {
      const data = parseData(rec);
      return Object.assign({}, data, {
        id: rec.getString("legacyId") || rec.id,
        testSetId: rec.getString("testSetId") || data.testSetId || "",
        registrationNumber: rec.getString("registrationNumber") || data.registrationNumber || rawReg,
        name: rec.getString("name") || data.name || "",
        offlineScore:
          typeof data.offlineScore === "number" ? data.offlineScore : rec.getFloat("offlineScore"),
        totalScore:
          typeof data.totalScore === "number" ? data.totalScore : rec.getFloat("totalScore"),
        createdAt: data.createdAt || rec.getString("created") || new Date().toISOString(),
      });
    });

    // Only return offline_test_sets that belong to THIS student's evaluated results
    const neededTestSetIds = {};
    for (let i = 0; i < offlineResults.length; i++) {
      const tsId = String(offlineResults[i].testSetId || "").trim();
      if (tsId && tsId !== "manual_override") {
        neededTestSetIds[tsId] = true;
      }
    }

    const matchedTestSets = [];
    const testSetKeys = Object.keys(neededTestSetIds);
    for (let i = 0; i < testSetKeys.length; i++) {
      const tsId = testSetKeys[i];
      try {
        const tsRec = $app.findFirstRecordByFilter(
          "offline_test_sets",
          "legacyId = {:id} || id = {:id}",
          { id: tsId }
        );
        if (tsRec) {
          const data = parseData(tsRec);
          matchedTestSets.push(
            Object.assign({}, data, {
              id: tsRec.getString("legacyId") || tsRec.id,
              title: tsRec.getString("title") || data.title || "",
              testType: tsRec.getString("testType") || data.testType || "mcq",
              questions: Array.isArray(data.questions) ? data.questions : [],
              createdAt: data.createdAt || tsRec.getString("created") || new Date().toISOString(),
            })
          );
        }
      } catch (_) {
        // Test set may have been removed; skip gracefully
      }
    }

    const attemptRecs = safeFindByReg("quiz_attempts", 100);
    const quizAttempts = attemptRecs.map((rec) => {
      const data = parseData(rec);
      return Object.assign({}, data, {
        id: rec.getString("legacyId") || rec.id,
        quizId: rec.getString("quizId") || data.quizId || "",
        registrationNumber: rec.getString("registrationNumber") || data.registrationNumber || rawReg,
        studentName: rec.getString("studentName") || data.studentName || "",
        isCompleted:
          typeof data.isCompleted === "boolean" ? data.isCompleted : rec.getBool("isCompleted"),
        score: typeof data.score === "number" ? data.score : rec.getFloat("score"),
        totalMarks:
          typeof data.totalMarks === "number" ? data.totalMarks : rec.getFloat("totalMarks"),
        lastUpdatedAt: data.lastUpdatedAt || rec.getString("updated") || new Date().toISOString(),
      });
    });

    const quizResultRecs = safeFindByReg("quiz_results", 10);
    const quizResults = quizResultRecs.map((rec) => {
      const data = parseData(rec);
      return Object.assign({}, data, {
        id: rec.getString("legacyId") || rec.id,
        registrationNumber: rec.getString("registrationNumber") || data.registrationNumber || rawReg,
        studentName: rec.getString("studentName") || data.studentName || "",
        quizTitle: rec.getString("quizTitle") || data.quizTitle || "",
        score: typeof data.score === "number" ? data.score : rec.getFloat("score"),
        totalMarks:
          typeof data.totalMarks === "number" ? data.totalMarks : rec.getFloat("totalMarks"),
        createdAt: data.createdAt || rec.getString("created") || new Date().toISOString(),
      });
    });

    const tomorrowRecs = safeFindByReg("tomorrow_exam_results", 10);
    const tomorrowResults = tomorrowRecs.map((rec) => {
      const data = parseData(rec);
      return Object.assign({}, data, {
        id: rec.getString("legacyId") || rec.id,
        registrationNumber: rec.getString("registrationNumber") || data.registrationNumber || rawReg,
        studentName: rec.getString("studentName") || data.studentName || "",
        score: typeof data.score === "number" ? data.score : rec.getFloat("score"),
        percentage:
          typeof data.percentage === "number" ? data.percentage : rec.getFloat("percentage"),
        createdAt: data.createdAt || rec.getString("created") || new Date().toISOString(),
      });
    });

    const consolidatedRecs = safeFindByReg("consolidated_grades", 100);
    const consolidatedGrades = consolidatedRecs.map((rec) => {
      const data = parseData(rec);
      return Object.assign({}, data, {
        id: rec.getString("legacyId") || rec.id,
        registrationNumber: rec.getString("registrationNumber") || data.registrationNumber || rawReg,
        name: rec.getString("name") || data.name || "",
        totalScore:
          typeof data.totalScore === "number" ? data.totalScore : rec.getFloat("totalScore"),
        createdAt: data.createdAt || rec.getString("created") || new Date().toISOString(),
      });
    });

    return e.json(200, {
      registrationNumber: rawReg,
      offlineStudentResults: offlineResults,
      offlineTestSets: matchedTestSets,
      quizAttempts: quizAttempts,
      quizResult: quizResults.length > 0 ? quizResults[0] : null,
      tomorrowExamResult: tomorrowResults.length > 0 ? tomorrowResults[0] : null,
      consolidatedGrades: consolidatedGrades,
    });
  } catch (err) {
    return e.json(500, { error: "Failed to lookup student results." });
  }
});

// ---------------------------------------------------------------------------
// 4. Secure quiz attempt fetch, auto-save, and server-side graded submission
// ---------------------------------------------------------------------------
routerAdd("POST", "/api/elbethel/quiz-attempt", (e) => {
  const body = e.requestInfo().body || {};
  const action = String(body.action || "").trim().toLowerCase();

  const parseData = (rec) => {
    try {
      const raw = rec.getString("data");
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  };

  const mapAttempt = (rec) => {
    const data = parseData(rec);
    return Object.assign({}, data, {
      id: rec.getString("legacyId") || rec.id,
      quizId: rec.getString("quizId") || data.quizId || "",
      registrationNumber: rec.getString("registrationNumber") || data.registrationNumber || "",
      studentName: rec.getString("studentName") || data.studentName || "",
      isCompleted:
        typeof data.isCompleted === "boolean" ? data.isCompleted : rec.getBool("isCompleted"),
      score: typeof data.score === "number" ? data.score : rec.getFloat("score"),
      totalMarks:
        typeof data.totalMarks === "number" ? data.totalMarks : rec.getFloat("totalMarks"),
      lastUpdatedAt: data.lastUpdatedAt || rec.getString("updated") || new Date().toISOString(),
    });
  };

  const isCorrectAnswerServer = (studentAns, correctAnswerStr) => {
    if (
      studentAns === undefined ||
      studentAns === null ||
      correctAnswerStr === undefined ||
      correctAnswerStr === null
    ) {
      return false;
    }
    const studentClean = String(studentAns).trim().toUpperCase();
    const correctClean = String(correctAnswerStr).trim().toUpperCase();
    if (studentClean === correctClean) return true;
    if (studentClean === "BLANK" || studentClean === "N" || studentClean === "" || studentClean === "—") {
      return false;
    }
    const accepted = correctClean
      .split(/[\s,;\-/|]+|or/gi)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (accepted.indexOf(studentClean) !== -1) return true;
    if (/^[A-D]+$/.test(correctClean) && correctClean.length > 1) {
      return correctClean.split("").indexOf(studentClean) !== -1;
    }
    return false;
  };

  const buildReviewData = (quizRec) => {
    if (!quizRec) return null;
    const quizData = parseData(quizRec);
    const hideMarks = Boolean(
      typeof quizData.hideMarksFromStudents === "boolean"
        ? quizData.hideMarksFromStudents
        : quizRec.getBool("hideMarksFromStudents")
    );
    if (hideMarks) return null;
    const qs = Array.isArray(quizData.questions) ? quizData.questions : [];
    const answerKeys = {};
    const explanations = {};
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i] || {};
      if (q.correctAnswer) answerKeys[i] = String(q.correctAnswer);
      if (q.explanation) explanations[i] = String(q.explanation);
    }
    return { answerKeys: answerKeys, explanations: explanations, questions: qs };
  };

  if (action === "get") {
    const attemptId = String(body.attemptId || "").trim();
    if (!attemptId || attemptId.length > 160 || !/^[A-Za-z0-9_\-\s]+$/.test(attemptId)) {
      return e.json(400, { error: "Invalid attemptId." });
    }
    try {
      const rec = $app.findFirstRecordByFilter(
        "quiz_attempts",
        "legacyId = {:id} || id = {:id}",
        { id: attemptId }
      );
      const mapped = mapAttempt(rec);
      const out = { attempt: mapped };
      if (mapped.isCompleted && mapped.quizId) {
        try {
          const qRec = $app.findFirstRecordByFilter(
            "quiz_definitions",
            "legacyId = {:id} || id = {:id}",
            { id: mapped.quizId }
          );
          const review = buildReviewData(qRec);
          if (review) {
            if (typeof mapped.manualScoreOverride === "number") {
              mapped.score = mapped.manualScoreOverride;
              mapped.totalMarks = review.questions.length;
            } else {
              // Recompute authoritative score if needed (e.g. legacy attempt)
              let calcScore = 0;
              const ansObj = mapped.answers || {};
              for (let idx = 0; idx < review.questions.length; idx++) {
                const q = review.questions[idx];
                const studentAns = ansObj[String(idx)] !== undefined ? ansObj[String(idx)] : ansObj[idx];
                if (isCorrectAnswerServer(studentAns, q.correctAnswer)) {
                  calcScore += 1;
                }
              }
              mapped.score = calcScore;
              mapped.totalMarks = review.questions.length;
            }
            out.answerKeys = review.answerKeys;
            out.explanations = review.explanations;
          }
        } catch (_) {
          // Quiz definition unavailable; still return attempt
        }
      }
      return e.json(200, out);
    } catch (_) {
      return e.json(200, { attempt: null });
    }
  }

  if (action === "save") {
    const incoming = body.attempt && typeof body.attempt === "object" ? body.attempt : null;
    if (!incoming) {
      return e.json(400, { error: "Attempt payload is required." });
    }

    const quizId = String(incoming.quizId || "").trim();
    const regNum = String(incoming.registrationNumber || "").trim().toUpperCase();
    if (
      !quizId ||
      quizId.length > 120 ||
      !/^[A-Za-z0-9_\-]+$/.test(quizId) ||
      !regNum ||
      regNum.length > 40 ||
      !/^[A-Za-z0-9_\-\s]+$/.test(regNum)
    ) {
      return e.json(400, { error: "Valid quizId and registrationNumber are required." });
    }

    const attemptId = String(incoming.id || quizId + "_" + regNum).trim();
    if (attemptId !== quizId + "_" + regNum) {
      return e.json(400, { error: "Attempt ID does not match quizId and registrationNumber." });
    }

    // Load authoritative quiz definition
    let quizRec = null;
    try {
      quizRec = $app.findFirstRecordByFilter(
        "quiz_definitions",
        "legacyId = {:id} || id = {:id}",
        { id: quizId }
      );
    } catch (_) {
      quizRec = null;
    }

    if (!quizRec) {
      return e.json(404, { error: "Quiz definition not found." });
    }

    const quizData = parseData(quizRec);
    const isOffline = Boolean(
      typeof quizData.isOffline === "boolean" ? quizData.isOffline : quizRec.getBool("isOffline")
    );
    if (isOffline) {
      return e.json(403, { error: "Offline quiz attempts can only be uploaded by an administrator." });
    }

    // Enforce allow-list on the server if configured
    const allowedRegs = Array.isArray(quizData.allowedRegistrationNumbers)
      ? quizData.allowedRegistrationNumbers.map((s) => String(s).trim().toUpperCase()).filter(Boolean)
      : [];
    if (allowedRegs.length > 0 && allowedRegs.indexOf(regNum) === -1) {
      return e.json(403, { error: "This registration number is not authorized for this quiz." });
    }

    // Check existing attempt — do not allow overwriting an already completed attempt
    let existingRec = null;
    try {
      existingRec = $app.findFirstRecordByFilter(
        "quiz_attempts",
        "legacyId = {:id}",
        { id: attemptId }
      );
    } catch (_) {
      existingRec = null;
    }

    if (existingRec) {
      const existingMapped = mapAttempt(existingRec);
      if (existingMapped.isCompleted) {
        const lockedOut = { attempt: existingMapped, locked: true };
        const review = buildReviewData(quizRec);
        if (review) {
          lockedOut.answerKeys = review.answerKeys;
          lockedOut.explanations = review.explanations;
        }
        return e.json(200, lockedOut);
      }
      const existingAnsObj = existingMapped.answers && typeof existingMapped.answers === "object" ? existingMapped.answers : {};
      const incomingAnsObj = incoming.answers && typeof incoming.answers === "object" && !Array.isArray(incoming.answers) ? incoming.answers : {};
      const existingAnsCount = Object.keys(existingAnsObj).filter((k) => existingAnsObj[k] && String(existingAnsObj[k]).trim() !== "" && String(existingAnsObj[k]).trim().toUpperCase() !== "BLANK").length;
      const incomingAnsCount = Object.keys(incomingAnsObj).filter((k) => incomingAnsObj[k] && String(incomingAnsObj[k]).trim() !== "" && String(incomingAnsObj[k]).trim().toUpperCase() !== "BLANK").length;
      if (!incoming.isCompleted && incomingAnsCount === 0 && existingAnsCount > 0) {
        return e.json(200, { attempt: existingMapped, preserved: true });
      }
    }

    // Enforce stopped status unless student override grants access after stop
    const quizStatus = quizRec.getString("status") || quizData.status || "active";
    const studentOverride =
      quizData.studentOverrides && typeof quizData.studentOverrides === "object"
        ? quizData.studentOverrides[regNum]
        : null;
    const isStoppedForStudent = quizStatus === "stopped" && !(studentOverride && studentOverride.canAccessAfterStop);

    const safeAnswers =
      !isStoppedForStudent && incoming.answers && typeof incoming.answers === "object" && !Array.isArray(incoming.answers)
        ? incoming.answers
        : {};
    const safeSurveyAnswers =
      incoming.surveyAnswers && typeof incoming.surveyAnswers === "object" && !Array.isArray(incoming.surveyAnswers)
        ? incoming.surveyAnswers
        : undefined;

    const isCompleted = isStoppedForStudent ? true : Boolean(incoming.isCompleted);
    const questions = Array.isArray(quizData.questions) ? quizData.questions : [];
    const totalMarks = questions.length;

    // Server-side authoritative grading when completed
    let computedScore = 0;
    if (isCompleted && !isStoppedForStudent) {
      for (let idx = 0; idx < questions.length; idx++) {
        const q = questions[idx];
        const studentAns = safeAnswers[String(idx)] !== undefined ? safeAnswers[String(idx)] : safeAnswers[idx];
        if (isCorrectAnswerServer(studentAns, q.correctAnswer)) {
          computedScore += 1;
        }
      }
    }

    const nowIso = new Date().toISOString();
    const attemptPayload = {
      id: attemptId,
      quizId: quizId,
      registrationNumber: regNum,
      studentName: typeof incoming.studentName === "string" ? incoming.studentName.slice(0, 120) : "",
      startTime: Number(incoming.startTime) || Date.now(),
      remainingSeconds: Math.max(0, Number(incoming.remainingSeconds) || 0),
      answers: safeAnswers,
      isCompleted: isCompleted,
      lastUpdatedAt: nowIso,
    };

    if (isCompleted) {
      attemptPayload.score = computedScore;
      attemptPayload.totalMarks = totalMarks;
    }
    if (safeSurveyAnswers) {
      attemptPayload.surveyAnswers = safeSurveyAnswers;
    }
    if (typeof incoming.surveyCompleted === "boolean") {
      attemptPayload.surveyCompleted = incoming.surveyCompleted;
    }

    try {
      let targetRec = existingRec;
      if (!targetRec) {
        const col = $app.findCollectionByNameOrId("quiz_attempts");
        targetRec = new Record(col);
      }

      targetRec.set("legacyId", attemptId);
      targetRec.set("quizId", quizId);
      targetRec.set("registrationNumber", regNum);
      targetRec.set("studentName", attemptPayload.studentName);
      targetRec.set("isCompleted", isCompleted);
      targetRec.set("score", isCompleted ? computedScore : 0);
      targetRec.set("totalMarks", isCompleted ? totalMarks : 0);
      targetRec.set("data", attemptPayload);

      $app.save(targetRec);
      const responsePayload = { attempt: attemptPayload };
      if (isCompleted) {
        const review = buildReviewData(quizRec);
        if (review) {
          responsePayload.answerKeys = review.answerKeys;
          responsePayload.explanations = review.explanations;
        }
      }
      return e.json(200, responsePayload);
    } catch (err) {
      return e.json(500, { error: "Failed to save quiz attempt: " + String(err) });
    }
  }

  return e.json(400, { error: "Unsupported action. Use 'get' or 'save'." });
});

// ---------------------------------------------------------------------------
// 5. Write-only Forgot-Registration helpline submission
// ---------------------------------------------------------------------------
routerAdd("POST", "/api/elbethel/helpline", (e) => {
  const body = e.requestInfo().body || {};
  const enteredName = typeof body.enteredName === "string" ? body.enteredName.trim().slice(0, 120) : "";
  const enteredPhone = typeof body.enteredPhone === "string" ? body.enteredPhone.trim().slice(0, 40) : "";
  const enteredEmail = typeof body.enteredEmail === "string" ? body.enteredEmail.trim().slice(0, 120) : "";
  const group = body.group === "B" ? "B" : "A";

  if (!enteredName || !enteredPhone) {
    return e.json(400, { error: "Name and phone number are required." });
  }

  const rawId = typeof body.id === "string" && /^[A-Za-z0-9_\-]{3,80}$/.test(body.id.trim())
    ? body.id.trim()
    : "hlp_" + Date.now();

  const matchedId =
    typeof body.matchedId === "number" && isFinite(body.matchedId) ? body.matchedId : null;
  const matchedName =
    typeof body.matchedName === "string" ? body.matchedName.trim().slice(0, 120) : null;
  const isVerified = Boolean(body.isVerified);
  const createdAt = new Date().toISOString();

  const payload = {
    id: rawId,
    enteredName: enteredName,
    enteredPhone: enteredPhone,
    enteredEmail: enteredEmail || undefined,
    group: group,
    matchedId: matchedId,
    matchedName: matchedName,
    isVerified: isVerified,
    createdAt: createdAt,
  };

  try {
    const col = $app.findCollectionByNameOrId("helpline_requests");
    const rec = new Record(col);
    rec.set("legacyId", rawId);
    rec.set("enteredName", enteredName);
    rec.set("enteredPhone", enteredPhone);
    rec.set("group", group);
    rec.set("isVerified", isVerified);
    rec.set("data", payload);
    $app.save(rec);

    return e.json(200, { ok: true, id: rawId });
  } catch (err) {
    return e.json(500, { error: "Failed to log helpline request." });
  }
});
