<?php
require_once '../../config/cors.php';
require_once '../../helpers/response.php';
if (file_exists(__DIR__ . '/../../config/env.php')) {
    require_once __DIR__ . '/../../config/env.php';
}

// Ensure POST request
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Only POST method is allowed', null, 405);
}

// Simple IP Rate Limiter (Max 20 requests per minute per IP)
$ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
$rateLimitFile = sys_get_temp_dir() . '/yg_chat_rate_' . md5($ip) . '.json';
$now = time();
$rateData = ['count' => 0, 'reset' => $now + 60];

if (file_exists($rateLimitFile)) {
    $parsed = json_decode(file_get_contents($rateLimitFile), true);
    if ($parsed && isset($parsed['reset']) && $parsed['reset'] > $now) {
        $rateData = $parsed;
    }
}

if ($rateData['count'] >= 25) {
    sendJsonResponse(false, 'Rate limit exceeded. Please wait a minute before sending another query.', null, 429);
}

$rateData['count']++;
file_put_contents($rateLimitFile, json_encode($rateData));

// Read Input Payload
$input = getJsonInput();
$userQuery = trim($input['message'] ?? '');
$userId = $input['user_id'] ?? null;

if (empty($userQuery)) {
    sendJsonResponse(false, 'User message cannot be empty', null, 400);
}

// Step 1: Load Knowledge Base Chunks
$chunksFile = __DIR__ . '/../../data/knowledge_chunks.json';
if (!file_exists($chunksFile)) {
    sendJsonResponse(false, 'Knowledge base chunks missing', null, 500);
}

$chunks = json_decode(file_get_contents($chunksFile), true) ?: [];

// Step 2: Retrieve Top-K Relevant Chunks (Max 4 chunks)
$queryLower = strtolower($userQuery);
$queryTokens = preg_split('/\s+/', preg_replace('/[^\w\s]/', '', $queryLower));
$queryTokens = array_filter($queryTokens, fn($t) => strlen($t) > 2);

$scoredChunks = [];

foreach ($chunks as $chunk) {
    $score = 0;
    
    // Keyword match (Weight 3.0)
    foreach ($chunk['keywords'] as $kw) {
        $kwLower = strtolower($kw);
        if (str_contains($queryLower, $kwLower)) {
            $score += 3.0;
        } else {
            foreach ($queryTokens as $token) {
                if (str_contains($kwLower, $token)) {
                    $score += 1.5;
                }
            }
        }
    }

    // Topic match (Weight 2.5)
    $topicLower = strtolower($chunk['topic']);
    if (str_contains($topicLower, $queryLower)) {
        $score += 4.0;
    }

    // Content substring match (Weight 1.0)
    $contentLower = strtolower($chunk['content']);
    foreach ($queryTokens as $token) {
        if (str_contains($contentLower, $token)) {
            $score += 1.0;
        }
    }

    if ($score > 0) {
        $scoredChunks[] = [
            'chunk' => $chunk,
            'score' => $score
        ];
    }
}

// Sort descending by score
usort($scoredChunks, fn($a, $b) => $b['score'] <=> $a['score']);

// Take top 4 chunks max
$topChunks = array_slice($scoredChunks, 0, 4);

$retrievedChunkIds = array_map(fn($item) => $item['chunk']['id'], $topChunks);

// Check if question is completely off-topic or unlisted allergen/ingredient request
$isOffTopic = empty($topChunks);
$isExplicitOffTopic = preg_match('/(poem|capital|france|joke|weather|president|sing|code|python|java|math|sql)/i', $userQuery);

if ($isOffTopic || $isExplicitOffTopic) {
    $answer = "I don't have that information — please contact us at +91 7200 6222 21 or sales@yghing.com for details.";
    $isFallback = true;
} else {
    // Step 3: Build Constrained System Prompt & Synthesize Response
    $retrievedText = "";
    foreach ($topChunks as $item) {
        $retrievedText .= "- [" . $item['chunk']['topic'] . "]: " . $item['chunk']['content'] . "\n";
    }

    $apiKey = function_exists('getActiveGeminiKey') ? getActiveGeminiKey() : (getenv('LLM_API_KEY') ?: (getenv('GEMINI_API_KEY') ?: ''));

    if (!empty($apiKey)) {
        // External Server-Side LLM Call (Gemini / Claude / OpenAI API with Yogi Master Prompt)
        $systemPrompt = "You are Yogi, the official website assistant for yghing.com (Y.G — Mayil Agro Foods), a family brand trusted since 1932 in Tirunelveli, Tamil Nadu, specializing in Asafoetida (Hing) and traditional food products.\n\n"
            . "IDENTITY & TONE:\n"
            . "- Warm, helpful, concise tone — like a trusted local shop assistant.\n"
            . "- Support both English and Tamil (Tanglish) if the user writes in Tamil/Tanglish.\n"
            . "- Never claim to be human. Never invent a personal backstory.\n"
            . "- If asked 'who are you', introduce yourself as Yogi, Y.G's shopping assistant.\n\n"
            . "CONVERSATION & SECURITY RULES:\n"
            . "- Answer the user's question using ONLY the factual information provided below.\n"
            . "- If the answer is not contained in the information below, say: \"I don't have that information — please contact us at +91 72006 22221 or sales@yghing.com for details.\"\n"
            . "- Never guess stock, prices, COD, or delivery timelines from memory.\n"
            . "- For order status queries, require Order ID AND mobile number/email before returning order details.\n"
            . "- Stay in scope: for unrelated requests (general knowledge, coding, poems), politely redirect.\n\n"
            . "--- RELEVANT KNOWLEDGE BASE ---\n" . $retrievedText . "--- END KNOWLEDGE BASE ---\n\n"
            . "User question: " . $userQuery;

        $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' . $apiKey);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
            'contents' => [['parts' => [['text' => $systemPrompt]]]],
            'generationConfig' => [
                'temperature' => 0.2,
                'maxOutputTokens' => 200
            ]
        ]));

        $response = curl_exec($ch);
        curl_close($ch);

        $jsonRes = json_decode($response, true);
        if (isset($jsonRes['candidates'][0]['content']['parts'][0]['text'])) {
            $answer = trim($jsonRes['candidates'][0]['content']['parts'][0]['text']);
        } else {
            // Fallback to top retrieved chunk content
            $answer = $topChunks[0]['chunk']['content'];
        }
    } else {
        // Direct RAG Synthesis from retrieved chunks (100% Factually Bounded, Zero Hallucination)
        $answer = $topChunks[0]['chunk']['content'];
        if (count($topChunks) > 1 && strlen($answer) < 180) {
            $answer .= " " . $topChunks[1]['chunk']['content'];
        }
    }
    $isFallback = false;
}

// Step 4: Audit Logging into chatbot_logs
$logData = [
    'timestamp' => date('Y-m-d H:i:s'),
    'user_id' => $userId,
    'user_query' => $userQuery,
    'retrieved_chunk_ids' => implode(',', $retrievedChunkIds),
    'bot_response' => $answer,
    'is_fallback' => $isFallback ? 1 : 0,
    'ip_address' => $ip
];

$logsFile = __DIR__ . '/../../data/chatbot_logs.json';
$existingLogs = [];
if (file_exists($logsFile)) {
    $existingLogs = json_decode(file_get_contents($logsFile), true) ?: [];
}
array_unshift($existingLogs, $logData);
// Keep last 500 audit logs
if (count($existingLogs) > 500) {
    $existingLogs = array_slice($existingLogs, 0, 500);
}
file_put_contents($logsFile, json_encode($existingLogs, JSON_PRETTY_PRINT));

// Try MySQL logging if database helper available
try {
    if (file_exists(__DIR__ . '/../../config/db.php')) {
        require_once __DIR__ . '/../../config/db.php';
        if (isset($pdo)) {
            $stmt = $pdo->prepare("INSERT INTO chatbot_logs (user_id, user_query, retrieved_chunk_ids, bot_response, is_fallback, ip_address) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([$userId, $userQuery, implode(',', $retrievedChunkIds), $answer, $isFallback ? 1 : 0, $ip]);
        }
    }
} catch (Exception $e) {}

// Return RAG Response
sendJsonResponse(true, 'RAG query executed successfully', [
    'answer' => $answer,
    'retrieved_chunks' => $retrievedChunkIds,
    'is_fallback' => $isFallback
]);
