/* ============================================
   한국어 지화 인식기 — Main Application
   ============================================
   출처: 한국수화사전 (문화체육관광부·한국농아인협회),
         한국민족문화대백과사전 (aks.ac.kr),
         수어지교 YouTube 채널
   ============================================ */

(() => {
    'use strict';

    // ============================================
    // 한글 지문자 정의 (자음 14 + 모음 10)
    // ============================================
    // 출처: 한국수화사전, 한국민족문화대백과사전, 수어지교 YouTube
    //
    // MediaPipe 21 랜드마크 인덱스:
    //  0: WRIST
    //  1-4: THUMB (CMC, MCP, IP, TIP)
    //  5-8: INDEX (MCP, PIP, DIP, TIP)
    //  9-12: MIDDLE (MCP, PIP, DIP, TIP)
    //  13-16: RING (MCP, PIP, DIP, TIP)
    //  17-20: PINKY (MCP, PIP, DIP, TIP)

    const CONSONANTS = [
        {
            char: 'ㄱ', name: '기역',
            desc: '검지를 구부려 ㄱ 모양을 만듭니다. 엄지는 접고, 나머지 손가락도 접습니다.',
            // index bent at angle, others curled, thumb curled
            detect: (f) => f.indexHalf && !f.middleUp && !f.ringUp && !f.pinkyUp && !f.thumbOut,
        },
        {
            char: 'ㄴ', name: '니은',
            desc: '엄지와 검지를 펴서 L자(ㄴ 모양)를 만듭니다. 나머지 손가락은 접습니다.',
            // thumb out, index up, others curled -> L shape
            detect: (f) => f.thumbOut && f.indexUp && !f.middleUp && !f.ringUp && !f.pinkyUp,
        },
        {
            char: 'ㄷ', name: '디귿',
            desc: '엄지, 검지, 중지를 펴서 ㄷ 모양을 만듭니다. 약지와 소지는 접습니다.',
            // thumb out, index+middle up, ring+pinky curled
            detect: (f) => f.thumbOut && f.indexUp && f.middleUp && !f.ringUp && !f.pinkyUp && f.indexMiddleClose,
        },
        {
            char: 'ㄹ', name: '리을',
            desc: '검지, 중지, 약지를 고르게 벌려서 ㄹ 모양을 표현합니다.',
            // index+middle+ring up and spread, pinky curled
            detect: (f) => f.indexUp && f.middleUp && f.ringUp && !f.pinkyUp && f.fingersSpread,
        },
        {
            char: 'ㅁ', name: '미음',
            desc: '네 손가락을 모아 붙이고 엄지를 검지 옆에 붙여 ㅁ 형태를 만듭니다.',
            // fist-like with thumb beside index
            detect: (f) => f.isFist && f.thumbBesideIndex,
        },
        {
            char: 'ㅂ', name: '비읍',
            desc: '네 손가락을 가지런히 모아 펴고, 엄지는 손바닥에 붙입니다.',
            // four fingers up together, thumb tucked
            detect: (f) => f.indexUp && f.middleUp && f.ringUp && f.pinkyUp && !f.thumbOut && !f.fingersSpread,
        },
        {
            char: 'ㅅ', name: '시옷',
            desc: '검지와 중지를 펴서 V자(ㅅ 모양)로 벌립니다. 나머지는 접습니다.',
            // index+middle up and spread (V shape), ring+pinky curled
            detect: (f) => f.indexUp && f.middleUp && !f.ringUp && !f.pinkyUp && f.indexMiddleSpread && !f.thumbOut,
        },
        {
            char: 'ㅇ', name: '이응',
            desc: '엄지와 검지 끝을 붙여 동그라미(ㅇ)를 만듭니다. 나머지는 접습니다.',
            // thumb tip + index tip touching = circle, others curled
            detect: (f) => f.thumbIndexCircle && !f.ringUp && !f.pinkyUp,
        },
        {
            char: 'ㅈ', name: '지읒',
            desc: '검지, 중지, 약지를 가지런히 모아 펴서 아래를 향합니다. ㅅ에 획을 하나 더합니다.',
            // index+middle+ring up and close together (not spread), pinky curled
            detect: (f) => f.indexUp && f.middleUp && f.ringUp && !f.pinkyUp && !f.fingersSpread && !f.thumbOut,
        },
        {
            char: 'ㅊ', name: '치읓',
            desc: '검지, 중지, 약지, 소지를 모두 펴고 모읍니다. ㅈ에서 소지를 추가합니다.',
            // all four fingers up and close, thumb tucked - difference from ㅂ is tighter grouping
            detect: (f) => f.indexUp && f.middleUp && f.ringUp && f.pinkyUp && !f.thumbOut && f.fingersTight,
        },
        {
            char: 'ㅋ', name: '키읔',
            desc: 'ㄱ 모양에서 중지도 구부려 추가합니다. 검지+중지가 구부러진 형태.',
            // index+middle half bent, others curled
            detect: (f) => f.indexHalf && f.middleHalf && !f.ringUp && !f.pinkyUp,
        },
        {
            char: 'ㅌ', name: '티읕',
            desc: '검지와 중지 사이를 벌리고, 중지와 약지를 붙입니다. 소지는 접습니다.',
            // index up, middle+ring up and together, pinky curled, gap between index and middle
            detect: (f) => f.indexUp && f.middleUp && f.ringUp && !f.pinkyUp && f.indexMiddleSpread && f.middleRingClose,
        },
        {
            char: 'ㅍ', name: '피읖',
            desc: '네 손가락을 펴고 벌립니다. ㅂ에서 손가락을 벌린 형태.',
            // all four fingers up and spread, thumb tucked
            detect: (f) => f.indexUp && f.middleUp && f.ringUp && f.pinkyUp && f.fingersSpread && !f.thumbOut,
        },
        {
            char: 'ㅎ', name: '히읗',
            desc: '손바닥을 펴고 다섯 손가락을 모두 펼칩니다.',
            // all five fingers up including thumb
            detect: (f) => f.thumbOut && f.indexUp && f.middleUp && f.ringUp && f.pinkyUp,
        },
    ];

    const VOWELS = [
        {
            char: 'ㅏ', name: '아',
            desc: '검지를 위로 곧게 펴고, 엄지를 옆으로 펼칩니다. 손바닥이 보이도록 합니다.',
            detect: (f) => f.indexUp && !f.middleUp && !f.ringUp && !f.pinkyUp && f.thumbOut && f.palmFront,
        },
        {
            char: 'ㅓ', name: '어',
            desc: '검지를 위로 곧게 펴고, 엄지를 옆으로 펼칩니다. 손등이 보이도록 합니다.',
            detect: (f) => f.indexUp && !f.middleUp && !f.ringUp && !f.pinkyUp && f.thumbOut && !f.palmFront,
        },
        {
            char: 'ㅗ', name: '오',
            desc: '검지를 옆으로 향하게 펴서 가로선을 만들고, 엄지를 위로 올립니다.',
            detect: (f) => f.thumbUp && f.indexSide && !f.middleUp && !f.ringUp && !f.pinkyUp,
        },
        {
            char: 'ㅜ', name: '우',
            desc: '검지를 옆으로 향하게 펴서 가로선을 만들고, 엄지를 아래로 내립니다.',
            detect: (f) => f.thumbDown && f.indexSide && !f.middleUp && !f.ringUp && !f.pinkyUp,
        },
        {
            char: 'ㅡ', name: '으',
            desc: '검지를 옆으로 길게 펴서 'ㅡ' 가로선을 만들고, 엄지는 접습니다.',
            detect: (f) => f.indexSide && !f.middleUp && !f.ringUp && !f.pinkyUp && !f.thumbOut,
        },
        {
            char: 'ㅣ', name: '이',
            desc: '소지(새끼손가락)만 위로 곧게 펼칩니다.',
            detect: (f) => !f.indexUp && !f.middleUp && !f.ringUp && f.pinkyUp,
        },
        {
            char: 'ㅑ', name: '야',
            desc: '검지와 중지를 위로 펴고, 엄지를 옆으로 펼칩니다. 손바닥이 보이도록 합니다.',
            detect: (f) => f.indexUp && f.middleUp && !f.ringUp && !f.pinkyUp && f.thumbOut && f.palmFront && f.indexMiddleClose,
        },
        {
            char: 'ㅕ', name: '여',
            desc: '검지와 중지를 위로 펴고, 엄지를 옆으로 펼칩니다. 손등이 보이도록 합니다.',
            detect: (f) => f.indexUp && f.middleUp && !f.ringUp && !f.pinkyUp && f.thumbOut && !f.palmFront && f.indexMiddleClose,
        },
        {
            char: 'ㅛ', name: '요',
            desc: '검지와 중지를 옆으로 향하게 펴고, 엄지를 위로 올립니다.',
            detect: (f) => f.thumbUp && f.indexUp && f.middleUp && !f.ringUp && !f.pinkyUp && f.indexMiddleClose,
        },
        {
            char: 'ㅠ', name: '유',
            desc: '검지와 중지를 옆으로 향하게 펴고, 엄지를 아래로 내립니다.',
            detect: (f) => f.thumbDown && f.indexUp && f.middleUp && !f.ringUp && !f.pinkyUp && f.indexMiddleClose,
        },
    ];

    const ALL_SIGNS = [...CONSONANTS, ...VOWELS];

    // ============================================
    // Hand connections for overlay
    // ============================================
    const HAND_CONNECTIONS = [
        [0, 1], [1, 2], [2, 3], [3, 4],
        [0, 5], [5, 6], [6, 7], [7, 8],
        [0, 9], [9, 10], [10, 11], [11, 12],
        [0, 13], [13, 14], [14, 15], [15, 16],
        [0, 17], [17, 18], [18, 19], [19, 20],
        [5, 9], [9, 13], [13, 17],
    ];
    const TIPS = [4, 8, 12, 16, 20];
    const TAU = Math.PI * 2;

    // ============================================
    // State
    // ============================================
    let currentMode = 'detect'; // 'detect' | 'practice'
    let composedText = '';
    let lastDetected = null;
    let lastDetectedTime = 0;
    let confirmTimer = null;
    let confirmLetter = null;
    let detectionHistory = [];
    const HISTORY_LEN = 8;
    const CONFIRM_MS = 800; // hold gesture 0.8s to confirm

    // Practice mode
    let practiceIdx = 0;
    let practiceChars = [];

    // ============================================
    // DOM
    // ============================================
    const introScreen = document.getElementById('intro-screen');
    const enableBtn = document.getElementById('enable-camera-btn');
    const appEl = document.getElementById('app');
    const videoEl = document.getElementById('camera-feed');
    const overlayCanvas = document.getElementById('overlay-canvas');
    const overlayCtx = overlayCanvas.getContext('2d');
    const detectedLetterEl = document.getElementById('detected-letter');
    const letterNameEl = document.getElementById('letter-name');
    const confidenceFill = document.getElementById('confidence-fill');
    const confidencePct = document.getElementById('confidence-pct');
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.getElementById('status-text');
    const composedTextEl = document.getElementById('composed-text');
    const refChart = document.getElementById('ref-chart');
    const practicePanel = document.getElementById('practice-panel');
    const practiceCharEl = document.getElementById('practice-char');
    const practiceHintEl = document.getElementById('practice-hint');
    const practiceFeedbackEl = document.getElementById('practice-feedback');

    // ============================================
    // Feature Extraction from 21 landmarks
    // ============================================
    function extractFeatures(landmarks) {
        const lm = landmarks;

        // Helper: distance between two landmarks
        const dist = (a, b) => {
            const dx = lm[a].x - lm[b].x;
            const dy = lm[a].y - lm[b].y;
            return Math.sqrt(dx * dx + dy * dy);
        };

        // Helper: angle between three points (in radians)
        const angle3 = (a, b, c) => {
            const ba = { x: lm[a].x - lm[b].x, y: lm[a].y - lm[b].y };
            const bc = { x: lm[c].x - lm[b].x, y: lm[c].y - lm[b].y };
            const dot = ba.x * bc.x + ba.y * bc.y;
            const cross = ba.x * bc.y - ba.y * bc.x;
            return Math.atan2(cross, dot);
        };

        // Palm size (reference for normalization)
        const palmSize = dist(0, 9);

        // ---- Finger extension detection ----
        // A finger is "up" if its tip is farther from wrist than its MCP
        // and the finger joints are relatively straight

        // Finger tip-to-MCP vs PIP-to-MCP ratio
        const fingerExtended = (tip, dip, pip, mcp) => {
            const tipDist = dist(tip, 0);
            const mcpDist = dist(mcp, 0);
            const bendAngle = Math.abs(angle3(tip, pip, mcp));
            return tipDist > mcpDist * 0.85 && bendAngle > 2.2;
        };

        const fingerHalfBent = (tip, dip, pip, mcp) => {
            const bendAngle = Math.abs(angle3(tip, pip, mcp));
            return bendAngle > 1.2 && bendAngle < 2.4;
        };

        const indexUp = fingerExtended(8, 7, 6, 5);
        const middleUp = fingerExtended(12, 11, 10, 9);
        const ringUp = fingerExtended(16, 15, 14, 13);
        const pinkyUp = fingerExtended(20, 19, 18, 17);

        const indexHalf = fingerHalfBent(8, 7, 6, 5);
        const middleHalf = fingerHalfBent(12, 11, 10, 9);

        // Thumb: check if thumb tip is away from palm center
        const thumbTipDist = dist(4, 9); // distance from thumb tip to middle MCP
        const thumbOut = thumbTipDist > palmSize * 0.6;

        // Thumb direction
        const thumbUp = lm[4].y < lm[3].y && lm[4].y < lm[2].y && Math.abs(lm[4].x - lm[3].x) < palmSize * 0.4;
        const thumbDown = lm[4].y > lm[3].y && lm[4].y > lm[2].y && Math.abs(lm[4].x - lm[3].x) < palmSize * 0.4;

        // Thumb beside index (for ㅁ)
        const thumbBesideIndex = dist(4, 5) < palmSize * 0.5;

        // Finger spread detection
        const indexMiddleDist = dist(8, 12);
        const middleRingDist = dist(12, 16);
        const ringPinkyDist = dist(16, 20);

        const indexMiddleSpread = indexMiddleDist > palmSize * 0.4;
        const indexMiddleClose = indexMiddleDist < palmSize * 0.35;
        const middleRingClose = middleRingDist < palmSize * 0.25;

        const fingersSpread = indexMiddleDist > palmSize * 0.35 &&
            middleRingDist > palmSize * 0.3;

        const fingersTight = indexMiddleDist < palmSize * 0.3 &&
            middleRingDist < palmSize * 0.3 &&
            ringPinkyDist < palmSize * 0.3;

        // Fist detection
        const isFist = !indexUp && !middleUp && !ringUp && !pinkyUp;

        // Thumb-index circle (OK sign for ㅇ)
        const thumbIndexTipDist = dist(4, 8);
        const thumbIndexCircle = thumbIndexTipDist < palmSize * 0.25;

        // Palm direction (front/back) - using cross product of palm plane
        // Simplified: if middle MCP → index MCP vector cross with wrist → middle MCP suggests front
        const v1 = { x: lm[5].x - lm[9].x, y: lm[5].y - lm[9].y };
        const v2 = { x: lm[0].x - lm[9].x, y: lm[0].y - lm[9].y };
        const crossZ = v1.x * v2.y - v1.y * v2.x;
        const palmFront = crossZ > 0; // positive → palm facing camera

        // Index finger sideways (horizontal)
        const indexAngle = Math.atan2(lm[8].y - lm[5].y, lm[8].x - lm[5].x);
        const indexSide = Math.abs(indexAngle) < 0.6 || Math.abs(indexAngle - Math.PI) < 0.6 ||
            Math.abs(indexAngle + Math.PI) < 0.6;

        return {
            indexUp, middleUp, ringUp, pinkyUp,
            indexHalf, middleHalf,
            thumbOut, thumbUp, thumbDown,
            thumbBesideIndex,
            indexMiddleSpread, indexMiddleClose,
            middleRingClose,
            fingersSpread, fingersTight,
            isFist,
            thumbIndexCircle,
            palmFront,
            indexSide,
            palmSize,
        };
    }

    // ============================================
    // Classification
    // ============================================
    function classify(landmarks) {
        const features = extractFeatures(landmarks);
        let bestMatch = null;
        let bestScore = 0;

        // Try vowels first (they tend to be more specific with palmFront/Back)
        for (const sign of VOWELS) {
            try {
                if (sign.detect(features)) {
                    const score = 0.85;
                    if (score > bestScore) {
                        bestScore = score;
                        bestMatch = sign;
                    }
                }
            } catch (e) { /* skip */ }
        }

        // Try consonants
        for (const sign of CONSONANTS) {
            try {
                if (sign.detect(features)) {
                    const score = 0.80;
                    // If consonant matched and no vowel matched, prefer consonant
                    if (!bestMatch || bestMatch.char === sign.char) {
                        bestScore = Math.max(bestScore, score);
                        bestMatch = sign;
                    }
                    // Consonants with more specific rules get higher score
                    if (sign.char === 'ㅁ' || sign.char === 'ㅇ') {
                        bestScore = 0.90;
                        bestMatch = sign;
                    }
                }
            } catch (e) { /* skip */ }
        }

        return bestMatch ? { sign: bestMatch, confidence: bestScore } : null;
    }

    // Stable detection using history
    function stableDetect(result) {
        if (!result) {
            detectionHistory.push(null);
        } else {
            detectionHistory.push(result.sign.char);
        }
        if (detectionHistory.length > HISTORY_LEN) {
            detectionHistory.shift();
        }

        // Find most common non-null in history
        const counts = {};
        let maxChar = null;
        let maxCount = 0;

        for (const c of detectionHistory) {
            if (c === null) continue;
            counts[c] = (counts[c] || 0) + 1;
            if (counts[c] > maxCount) {
                maxCount = counts[c];
                maxChar = c;
            }
        }

        const stability = maxCount / HISTORY_LEN;
        if (maxChar && stability >= 0.5) {
            const sign = ALL_SIGNS.find(s => s.char === maxChar);
            return { sign, confidence: stability };
        }
        return null;
    }

    // ============================================
    // MediaPipe Setup
    // ============================================
    let hands;
    let latestResults = null;

    function initMediaPipe() {
        hands = new Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });
        hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.6,
        });
        hands.onResults((results) => {
            latestResults = results;
            processResults(results);
        });
    }

    async function startCamera() {
        updateStatus('모델 로딩 중...', 'warning');
        initMediaPipe();

        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 360, facingMode: 'user' },
        });
        videoEl.srcObject = stream;
        await videoEl.play();

        // Sync overlay canvas size with video
        videoEl.addEventListener('loadedmetadata', () => {
            overlayCanvas.width = videoEl.videoWidth;
            overlayCanvas.height = videoEl.videoHeight;
        });
        overlayCanvas.width = videoEl.videoWidth || 640;
        overlayCanvas.height = videoEl.videoHeight || 360;

        updateStatus('손을 보여주세요 ✋', 'warning');

        // Process frames
        async function processFrame() {
            try {
                await hands.send({ image: videoEl });
            } catch (e) { /* skip */ }
            requestAnimationFrame(processFrame);
        }
        processFrame();
    }

    // ============================================
    // Process Results
    // ============================================
    function processResults(results) {
        // Draw overlay
        drawOverlay(results);

        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            updateStatus('손을 보여주세요 ✋', 'warning');
            stableDetect(null);
            updateDisplay(null);
            return;
        }

        updateStatus('손 감지됨', 'active');

        const landmarks = results.multiHandLandmarks[0];
        const rawResult = classify(landmarks);
        const stableResult = stableDetect(rawResult);

        updateDisplay(stableResult);

        // Auto-confirm in detect mode
        if (currentMode === 'detect' && stableResult && stableResult.confidence >= 0.7) {
            if (confirmLetter === stableResult.sign.char) {
                // Already timing this letter
            } else {
                // New letter detected, start timer
                confirmLetter = stableResult.sign.char;
                clearTimeout(confirmTimer);
                confirmTimer = setTimeout(() => {
                    addLetter(confirmLetter);
                    confirmLetter = null;
                }, CONFIRM_MS);
            }
        } else {
            clearTimeout(confirmTimer);
            confirmLetter = null;
        }

        // Practice mode check
        if (currentMode === 'practice' && stableResult && stableResult.confidence >= 0.6) {
            checkPractice(stableResult.sign.char);
        }
    }

    // ============================================
    // Drawing
    // ============================================
    function drawOverlay(results) {
        const w = overlayCanvas.width;
        const h = overlayCanvas.height;
        overlayCtx.clearRect(0, 0, w, h);

        // Mirror transform
        overlayCtx.save();
        overlayCtx.scale(-1, 1);
        overlayCtx.translate(-w, 0);

        if (results.multiHandLandmarks) {
            for (const landmarks of results.multiHandLandmarks) {
                // Draw connections
                for (const [a, b] of HAND_CONNECTIONS) {
                    const la = landmarks[a];
                    const lb = landmarks[b];
                    overlayCtx.beginPath();
                    overlayCtx.moveTo(la.x * w, la.y * h);
                    overlayCtx.lineTo(lb.x * w, lb.y * h);
                    overlayCtx.strokeStyle = 'rgba(91, 156, 255, 0.7)';
                    overlayCtx.lineWidth = 2;
                    overlayCtx.shadowColor = '#5b9cff';
                    overlayCtx.shadowBlur = 6;
                    overlayCtx.stroke();
                }

                // Draw landmarks
                for (let i = 0; i < landmarks.length; i++) {
                    const lm = landmarks[i];
                    const isTip = TIPS.includes(i);
                    const r = isTip ? 5 : 2.5;

                    overlayCtx.beginPath();
                    overlayCtx.arc(lm.x * w, lm.y * h, r, 0, TAU);
                    overlayCtx.fillStyle = isTip ? '#26c6da' : '#5b9cff';
                    overlayCtx.shadowColor = isTip ? '#26c6da' : '#5b9cff';
                    overlayCtx.shadowBlur = isTip ? 10 : 4;
                    overlayCtx.fill();
                }
            }
        }

        overlayCtx.restore();
    }

    // ============================================
    // UI Updates
    // ============================================
    function updateDisplay(result) {
        if (!result) {
            detectedLetterEl.textContent = '?';
            detectedLetterEl.className = 'detected-letter';
            letterNameEl.textContent = '대기 중';
            confidenceFill.style.width = '0%';
            confidenceFill.className = 'confidence-fill';
            confidencePct.textContent = '0%';
            return;
        }

        const { sign, confidence } = result;
        const pct = Math.round(confidence * 100);

        detectedLetterEl.textContent = sign.char;
        detectedLetterEl.className = 'detected-letter' + (confidence >= 0.7 ? ' correct' : '');
        letterNameEl.textContent = `${sign.name} (${sign.char})`;

        confidenceFill.style.width = pct + '%';
        confidenceFill.className = 'confidence-fill ' + (pct >= 70 ? 'high' : 'low');
        confidencePct.textContent = pct + '%';
    }

    function updateStatus(text, type) {
        statusText.textContent = text;
        statusDot.className = 'status-dot ' + (type || '');
    }

    // ============================================
    // Text Composition
    // ============================================
    function addLetter(char) {
        composedText += char;
        renderComposedText();
    }

    function renderComposedText() {
        if (composedText.length === 0) {
            composedTextEl.innerHTML = '<span class="placeholder-text">지화를 시작하면 여기에 글자가 나타납니다</span>';
        } else {
            // Try composing Hangul syllables
            const composed = composeHangul(composedText);
            composedTextEl.textContent = composed;
        }
    }

    // Simple Hangul composition
    // Maps: 초성 + 중성 + (종성) → complete syllable
    const CHOSEONG = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
    const JUNGSEONG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
    const JONGSEONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

    function composeHangul(raw) {
        let result = '';
        let i = 0;
        const chars = raw.split('');

        while (i < chars.length) {
            const c = chars[i];

            // Check if current is a leading consonant (초성)
            const choIdx = CHOSEONG.indexOf(c);
            if (choIdx >= 0 && i + 1 < chars.length) {
                const v = chars[i + 1];
                const jungIdx = JUNGSEONG.indexOf(v);

                if (jungIdx >= 0) {
                    // We have 초성 + 중성, check for 종성
                    let jongIdx = 0;
                    if (i + 2 < chars.length) {
                        const nextC = chars[i + 2];
                        const possibleJong = JONGSEONG.indexOf(nextC);

                        // Only use as 종성 if next-next is NOT a vowel
                        // (otherwise it's the next syllable's 초성)
                        if (possibleJong > 0) {
                            if (i + 3 < chars.length && JUNGSEONG.indexOf(chars[i + 3]) >= 0) {
                                // Next char is 초성 of next syllable, don't consume
                                jongIdx = 0;
                            } else {
                                jongIdx = possibleJong;
                                i++;
                            }
                        }
                    }

                    // Compose: 0xAC00 + (cho * 21 + jung) * 28 + jong
                    const code = 0xAC00 + (choIdx * 21 + jungIdx) * 28 + jongIdx;
                    result += String.fromCharCode(code);
                    i += 2;
                    continue;
                }
            }

            // Not composable, just add as-is
            result += c;
            i++;
        }

        return result;
    }

    // ============================================
    // Practice Mode
    // ============================================
    function shufflePractice() {
        practiceChars = [...ALL_SIGNS].sort(() => Math.random() - 0.5);
        practiceIdx = 0;
        showPracticeTarget();
    }

    function showPracticeTarget() {
        if (practiceIdx >= practiceChars.length) {
            practiceIdx = 0;
            practiceChars.sort(() => Math.random() - 0.5);
        }
        const sign = practiceChars[practiceIdx];
        practiceCharEl.textContent = sign.char;
        practiceHintEl.textContent = sign.desc;
        practiceFeedbackEl.textContent = '';
        practiceFeedbackEl.className = 'practice-feedback';
    }

    function checkPractice(detectedChar) {
        const target = practiceChars[practiceIdx];
        if (detectedChar === target.char) {
            practiceFeedbackEl.textContent = '✅ 정답! 잘했습니다!';
            practiceFeedbackEl.className = 'practice-feedback correct';
            // Auto advance after 1.5s
            setTimeout(() => {
                practiceIdx++;
                showPracticeTarget();
            }, 1500);
        }
    }

    // ============================================
    // Reference Chart
    // ============================================
    function buildRefChart() {
        const consGrid = document.getElementById('ref-consonants');
        const vowGrid = document.getElementById('ref-vowels');

        for (const sign of CONSONANTS) {
            consGrid.appendChild(createRefCard(sign));
        }
        for (const sign of VOWELS) {
            vowGrid.appendChild(createRefCard(sign));
        }
    }

    function createRefCard(sign) {
        const card = document.createElement('div');
        card.className = 'ref-card';
        card.innerHTML = `
      <div class="ref-card-letter">${sign.char}</div>
      <div class="ref-card-name">${sign.name}</div>
      <div class="ref-card-desc">${sign.desc}</div>
    `;
        return card;
    }

    // ============================================
    // Event Handlers
    // ============================================
    enableBtn.addEventListener('click', async () => {
        introScreen.classList.add('fade-out');
        setTimeout(() => {
            introScreen.classList.add('hidden');
            appEl.classList.remove('hidden');
            buildRefChart();
            shufflePractice();
            startCamera();
        }, 600);
    });

    // Mode buttons
    document.getElementById('mode-detect').addEventListener('click', () => {
        currentMode = 'detect';
        document.getElementById('mode-detect').classList.add('active');
        document.getElementById('mode-practice').classList.remove('active');
        practicePanel.classList.add('hidden');
    });

    document.getElementById('mode-practice').addEventListener('click', () => {
        currentMode = 'practice';
        document.getElementById('mode-practice').classList.add('active');
        document.getElementById('mode-detect').classList.remove('active');
        practicePanel.classList.remove('hidden');
        shufflePractice();
    });

    document.getElementById('toggle-ref').addEventListener('click', () => {
        refChart.classList.toggle('hidden');
        refChart.classList.toggle('show');
    });

    document.getElementById('close-ref').addEventListener('click', () => {
        refChart.classList.add('hidden');
        refChart.classList.remove('show');
    });

    document.getElementById('next-practice').addEventListener('click', () => {
        practiceIdx++;
        showPracticeTarget();
    });

    // Compose actions
    document.getElementById('backspace-btn').addEventListener('click', () => {
        composedText = composedText.slice(0, -1);
        renderComposedText();
    });

    document.getElementById('space-btn').addEventListener('click', () => {
        composedText += ' ';
        renderComposedText();
    });

    document.getElementById('clear-btn').addEventListener('click', () => {
        composedText = '';
        renderComposedText();
    });

    document.getElementById('copy-btn').addEventListener('click', () => {
        const composed = composeHangul(composedText);
        navigator.clipboard.writeText(composed).then(() => {
            const btn = document.getElementById('copy-btn');
            btn.textContent = '✓';
            setTimeout(() => { btn.textContent = '📋'; }, 1000);
        });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Enter') {
            e.preventDefault();
            // Confirm current letter immediately
            if (confirmLetter) {
                clearTimeout(confirmTimer);
                addLetter(confirmLetter);
                confirmLetter = null;
            }
        } else if (e.code === 'Space') {
            e.preventDefault();
            composedText += ' ';
            renderComposedText();
        } else if (e.code === 'Backspace') {
            e.preventDefault();
            composedText = composedText.slice(0, -1);
            renderComposedText();
        } else if (e.code === 'KeyR') {
            refChart.classList.toggle('hidden');
            refChart.classList.toggle('show');
        }
    });

})();
