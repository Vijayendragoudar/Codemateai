const API_KEY = "AIzaSyATnVQxOyiqf8Lmk-OjRYmU3EAHqlTO56I";

// Language detection patterns
const languagePatterns = {
    javascript: [/function\s+\w+\s*\(/, /const\s+\w+\s*=/, /let\s+\w+\s*=/, /var\s+\w+\s*=/, /console\.log/, /=>/],
    python: [/def\s+\w+\s*\(/, /import\s+\w+/, /from\s+\w+\s+import/, /print\s*\(/, /if\s+__name__\s*==/, /:\s*$/m],
    java: [/public\s+class/, /public\s+static\s+void\s+main/, /System\.out\.print/, /private\s+\w+/, /public\s+\w+/],
    cpp: [/#include\s*</, /std::/, /cout\s*<</, /cin\s*>>/, /int\s+main\s*\(/],
    c: [/#include\s*</, /printf\s*\(/, /scanf\s*\(/, /int\s+main\s*\(/, /malloc\s*\(/],
    html: [/<html/, /<head/, /<body/, /<div/, /<script/],
    css: [/\{[^}]*\}/, /\.[\w-]+\s*\{/, /#[\w-]+\s*\{/, /@media/],
    php: [/<\?php/, /\$\w+/, /echo\s/, /function\s+\w+\s*\(/],
    ruby: [/def\s+\w+/, /puts\s/, /require\s/, /class\s+\w+/, /end$/m],
    go: [/package\s+\w+/, /import\s+"/, /func\s+\w+/, /fmt\.Print/],
    rust: [/fn\s+\w+/, /let\s+mut/, /println!/, /use\s+std::/],
    kotlin: [/fun\s+\w+/, /val\s+\w+/, /var\s+\w+/, /println\s*\(/],
    swift: [/func\s+\w+/, /var\s+\w+/, /let\s+\w+/, /print\s*\(/],
    sql: [/SELECT\s+/, /FROM\s+/, /WHERE\s+/, /INSERT\s+INTO/, /UPDATE\s+/]
};

function detectLanguage(code) {
    const scores = {};
    
    for (const [lang, patterns] of Object.entries(languagePatterns)) {
        scores[lang] = 0;
        for (const pattern of patterns) {
            if (pattern.test(code)) {
                scores[lang]++;
            }
        }
    }
    
    const bestMatch = Object.entries(scores).reduce((a, b) => scores[a[0]] > scores[b[0]] ? a : b);
    return bestMatch[1] > 0 ? bestMatch[0] : 'text';
}

function updateLanguageBadge(language) {
    const badge = document.getElementById('languageBadge');
    const icons = {
        javascript: '🟨', python: '🐍', java: '☕', cpp: '⚡', c: '🔧',
        html: '🌐', css: '🎨', php: '🐘', ruby: '💎', go: '🐹',
        rust: '🦀', kotlin: '🎯', swift: '🍎', sql: '🗃️', text: '📄'
    };
    badge.innerHTML = `${icons[language] || '📄'} ${language.toUpperCase()}`;
}

// File upload functionality
function initFileUpload() {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const codeInput = document.getElementById('codeInput');

    uploadArea.addEventListener('click', () => fileInput.click());
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });
    
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });
}

function handleFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const code = e.target.result;
        document.getElementById('codeInput').value = code;
        const language = detectLanguage(code);
        updateLanguageBadge(language);
    };
    reader.readAsText(file);
}

// Code input event listener for language detection
document.addEventListener('DOMContentLoaded', () => {
    initFileUpload();
    
    const codeInput = document.getElementById('codeInput');
    codeInput.addEventListener('input', () => {
        const code = codeInput.value;
        if (code.trim()) {
            const language = detectLanguage(code);
            updateLanguageBadge(language);
        } else {
            updateLanguageBadge('text');
        }
    });
});

function showLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    const btnText = document.querySelector('.btn-text');
    const analyzeBtn = document.querySelector('.analyze-btn');
    
    if (show) {
        spinner.style.display = 'block';
        btnText.style.opacity = '0.7';
        analyzeBtn.disabled = true;
    } else {
        spinner.style.display = 'none';
        btnText.style.opacity = '1';
        analyzeBtn.disabled = false;
    }
}

async function explainCode() {
    const code = document.getElementById("codeInput").value.trim();
    const output = document.getElementById("output");
    const outputHeader = document.getElementById("outputHeader");

    if (!code) {
        output.innerHTML = "⚠️ Please paste some code first!";
        outputHeader.style.display = 'none';
        return;
    }

    showLoading(true);
    output.innerHTML = "⏳ Detecting language & analyzing your code...";
    outputHeader.style.display = 'none';

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${API_KEY}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `You are CodeMate AI. Your job is to:
- Detect the programming language automatically
- Explain the code in simple beginner-friendly language
- Avoid jargon and advanced terminology
- Give step-by-step reasoning
- Mention errors or improvements if present

Output format:
Language: <detected language>
Summary: <what the code does>
Step-by-Step Explanation:
<steps>
Suggestions (if any):
<suggestions>

Explain this code and detect its language:

${code}`
                    }]
                }]
            })
        });

        const data = await response.json();

        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            output.innerHTML = data.candidates[0].content.parts[0].text;
            outputHeader.style.display = 'flex';
        } else {
            output.innerHTML = "Something went wrong! " + (data.error?.message || "Please check your API key.");
            outputHeader.style.display = 'none';
        }
    } catch (error) {
        output.innerHTML = "Network error! Please check your connection and try again.";
        outputHeader.style.display = 'none';
    } finally {
        showLoading(false);
    }
}

function clearAll() {
    document.getElementById('codeInput').value = '';
    document.getElementById('output').innerHTML = '';
    document.getElementById('outputHeader').style.display = 'none';
    updateLanguageBadge('text');
}

function copyToClipboard() {
    const output = document.getElementById('output');
    const copyBtn = document.querySelector('.copy-btn');
    
    navigator.clipboard.writeText(output.textContent).then(() => {
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '✅';
        copyBtn.classList.add('copy-success');
        
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.classList.remove('copy-success');
        }, 2000);
    }).catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = output.textContent;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '✅';
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
        }, 2000);
    });
}