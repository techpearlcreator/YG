<?php
require_once '../../config/cors.php';
require_once '../../helpers/response.php';

$filePath = __DIR__ . '/../../data/knowledge_base.txt';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (file_exists($filePath)) {
        $content = file_get_contents($filePath);
        sendJsonResponse(true, 'Chatbot knowledge base retrieved', ['content' => $content]);
    } else {
        sendJsonResponse(false, 'Knowledge file not found', ['content' => '']);
    }
}

if ($method === 'POST' || $method === 'PUT') {
    $input = getJsonInput();
    $newContent = $input['content'] ?? '';

    if (empty($newContent)) {
        sendJsonResponse(false, 'Knowledge content cannot be empty', null, 400);
    }

    $success = file_put_contents($filePath, $newContent);
    sendJsonResponse($success !== false, $success !== false ? 'Knowledge base document updated successfully' : 'Failed to write file');
}
