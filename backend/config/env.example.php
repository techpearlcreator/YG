<?php
/**
 * Environment & Security Credentials Configuration — EXAMPLE TEMPLATE
 *
 * Copy this file to env.php (which is gitignored) and paste your real
 * Google Gemini API key there. Never commit env.php itself.
 */

define('GEMINI_API_KEY', 'PASTE_YOUR_GEMINI_API_KEY_HERE');

// Helper to retrieve active API Key
function getActiveGeminiKey()
{
    if (defined('GEMINI_API_KEY') && !empty(GEMINI_API_KEY)) {
        return GEMINI_API_KEY;
    }
    return getenv('GEMINI_API_KEY') ?: (getenv('LLM_API_KEY') ?: '');
}
