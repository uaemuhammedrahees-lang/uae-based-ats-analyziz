// ============================================
// ATS Resume Analyzer - Core Logic
// ============================================

// State Management
let currentResume = '';
let analysisResults = null;

// DOM Elements
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const resumeTextArea = document.getElementById('resume-text');
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');
const browseBtn = document.getElementById('browse-btn');
const filePreview = document.getElementById('file-preview');
const fileName = document.getElementById('file-name');
const fileSize = document.getElementById('file-size');
const removeFileBtn = document.getElementById('remove-file-btn');
const analyzeBtn = document.getElementById('analyze-btn');
const resultsPanel = document.getElementById('results-panel');
const resetBtn = document.getElementById('reset-btn');

// ============================================
// Tab Switching
// ============================================

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;

        // Update active states
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));

        btn.classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');
    });
});

// ============================================
// File Upload Handling
// ============================================

browseBtn.addEventListener('click', () => {
    fileInput.click();
});

uploadArea.addEventListener('click', (e) => {
    if (e.target === uploadArea || e.target.closest('.upload-icon') || e.target.tagName === 'H4') {
        fileInput.click();
    }
});

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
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

removeFileBtn.addEventListener('click', () => {
    fileInput.value = '';
    uploadArea.style.display = 'block';
    filePreview.style.display = 'none';
    currentResume = '';
});

function handleFile(file) {
    const validTypes = ['.txt', '.pdf', '.doc', '.docx'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();

    if (!validTypes.includes(fileExtension)) {
        alert('Please upload a valid file format: TXT, PDF, DOC, or DOCX');
        return;
    }

    // Display file info
    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);
    uploadArea.style.display = 'none';
    filePreview.style.display = 'flex';

    // Read file based on type
    if (fileExtension === '.txt') {
        // Handle text files
        const reader = new FileReader();
        reader.onload = (e) => {
            currentResume = e.target.result;
        };
        reader.readAsText(file);
    } else if (fileExtension === '.pdf') {
        // Handle PDF files with PDF.js
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const typedArray = new Uint8Array(e.target.result);

                // Configure PDF.js worker
                pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

                // Load PDF document
                const pdf = await pdfjsLib.getDocument(typedArray).promise;
                let fullText = '';

                // Extract text from all pages
                for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                    const page = await pdf.getPage(pageNum);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => item.str).join(' ');
                    fullText += pageText + '\n';
                }

                currentResume = fullText;
                console.log('PDF parsed successfully:', fullText.substring(0, 200) + '...');
            } catch (error) {
                console.error('Error parsing PDF:', error);
                alert('Error reading PDF file. Please try copying and pasting the text directly, or ensure the PDF is not password protected.');
                currentResume = '';
            }
        };
        reader.readAsArrayBuffer(file);
    } else if (fileExtension === '.doc' || fileExtension === '.docx') {
        // For DOC/DOCX files, suggest text paste
        alert('For DOC/DOCX files, please copy the content and paste it in the "Paste Text" tab for best results. Or save as PDF first.');
        uploadArea.style.display = 'block';
        filePreview.style.display = 'none';
        currentResume = '';
    }
}

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// ============================================
// Resume Analysis Engine
// ============================================

analyzeBtn.addEventListener('click', analyzeResume);

function analyzeResume() {
    // Get resume text from active tab
    const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
    const resumeText = activeTab === 'paste' ? resumeTextArea.value : currentResume;

    if (!resumeText || resumeText.trim().length < 100) {
        alert('Please provide a resume with at least 100 characters.');
        return;
    }

    // Show loading state
    analyzeBtn.disabled = true;
    analyzeBtn.querySelector('.btn-text').style.display = 'none';
    analyzeBtn.querySelector('.btn-loader').style.display = 'flex';

    // Simulate processing time for better UX
    setTimeout(() => {
        analysisResults = performAnalysis(resumeText);
        displayResults(analysisResults);

        // Hide loading state
        analyzeBtn.disabled = false;
        analyzeBtn.querySelector('.btn-text').style.display = 'block';
        analyzeBtn.querySelector('.btn-loader').style.display = 'none';

        // Show results panel
        resultsPanel.style.display = 'block';
        resultsPanel.classList.add('fade-in');

        // Scroll to results
        resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 1500);
}

function performAnalysis(text) {
    const lowercaseText = text.toLowerCase();

    // Initialize results
    const results = {
        atsScore: 0,
        contentScore: 0,
        uaeScore: 0,
        completenessScore: 0,
        formattingScore: 0,
        overallScore: 0,
        detectedSections: [],
        missingSections: [],
        recommendations: []
    };

    // 1. ATS Compatibility Analysis (30%)
    results.atsScore = analyzeATSCompatibility(text, lowercaseText);

    // 2. Content Quality Analysis (25%)
    results.contentScore = analyzeContentQuality(text, lowercaseText);

    // 3. UAE Market Relevance (20%)
    results.uaeScore = analyzeUAERelevance(text, lowercaseText);

    // 4. Completeness Analysis (15%)
    const completeness = analyzeCompleteness(text, lowercaseText);
    results.completenessScore = completeness.score;
    results.detectedSections = completeness.detected;
    results.missingSections = completeness.missing;

    // 5. Formatting Analysis (10%)
    results.formattingScore = analyzeFormatting(text);

    // Calculate overall score
    results.overallScore = Math.round(
        results.atsScore * 0.30 +
        results.contentScore * 0.25 +
        results.uaeScore * 0.20 +
        results.completenessScore * 0.15 +
        results.formattingScore * 0.10
    );

    // Generate recommendations
    results.recommendations = generateRecommendations(results, text, lowercaseText);

    // Generate improvement tips
    results.improvementTips = generateImprovementTips(results, text, lowercaseText);

    return results;
}

// ATS Compatibility Analysis
function analyzeATSCompatibility(text, lowercaseText) {
    let score = 100;

    // Check for complex formatting that ATS might struggle with
    if (text.includes('│') || text.includes('┤') || text.includes('├')) score -= 20;
    if (text.includes('█') || text.includes('▓')) score -= 15;

    // Check for standard section headers
    const standardHeaders = ['experience', 'education', 'skills', 'summary', 'contact'];
    const foundHeaders = standardHeaders.filter(header => lowercaseText.includes(header));
    score += foundHeaders.length * 4;

    // Check for dates (ATS looks for work history dates)
    const datePattern = /\b(20\d{2}|19\d{2})\b/g;
    const dates = text.match(datePattern);
    if (dates && dates.length >= 2) score += 10;
    else score -= 15;

    // Check for bullet points (ATS-friendly)
    const bulletPoints = (text.match(/[•\-\*]\s/g) || []).length;
    if (bulletPoints >= 5) score += 10;
    else if (bulletPoints >= 2) score += 5;

    // Check for email and phone (essential contact info)
    const hasEmail = /@/.test(text);
    const hasPhone = /\+?\d{1,4}[-.\s]?\(?\d{1,4}\)?[-.\s]?\d{1,4}[-.\s]?\d{1,9}/.test(text);
    if (hasEmail) score += 5;
    if (hasPhone) score += 5;

    return Math.max(0, Math.min(100, score));
}

// Content Quality Analysis
function analyzeContentQuality(text, lowercaseText) {
    let score = 60; // Base score

    // Check for action verbs (strong indicators of quality)
    const actionVerbs = ['managed', 'led', 'developed', 'implemented', 'created', 'designed',
        'increased', 'improved', 'achieved', 'delivered', 'coordinated',
        'established', 'launched', 'optimized', 'streamlined'];
    const foundVerbs = actionVerbs.filter(verb => lowercaseText.includes(verb));
    score += Math.min(20, foundVerbs.length * 3);

    // Check for quantifiable achievements
    const numberPattern = /\b\d+%|\$\d+|AED\s*\d+|\d+\+/g;
    const numbers = text.match(numberPattern);
    if (numbers && numbers.length >= 3) score += 15;
    else if (numbers && numbers.length >= 1) score += 8;

    // Check for professional summary/objective
    if (lowercaseText.includes('summary') || lowercaseText.includes('objective') ||
        lowercaseText.includes('profile')) {
        score += 10;
    }

    // Penalize very short resume (less than 500 characters)
    if (text.length < 500) score -= 25;
    else if (text.length > 1000) score += 5;

    return Math.max(0, Math.min(100, score));
}

// UAE Market Relevance Analysis
function analyzeUAERelevance(text, lowercaseText) {
    let score = 40; // Base score

    // UAE location keywords
    const uaeLocations = ['dubai', 'abu dhabi', 'sharjah', 'ajman', 'uae', 'emirates',
        'gcc', 'middle east'];
    const foundLocations = uaeLocations.filter(loc => lowercaseText.includes(loc));
    score += Math.min(25, foundLocations.length * 8);

    // Visa/residency keywords
    const visaKeywords = ['visa', 'residency', 'work permit', 'sponsorship', 'iqama'];
    const foundVisa = visaKeywords.filter(kw => lowercaseText.includes(kw));
    score += Math.min(15, foundVisa.length * 7);

    // Arabic language skills
    if (lowercaseText.includes('arabic')) score += 10;

    // UAE industry keywords
    const uaeIndustries = ['oil & gas', 'petroleum', 'real estate', 'hospitality', 'tourism',
        'aviation', 'free zone', 'logistics', 'fintech', 'islamic banking'];
    const foundIndustries = uaeIndustries.filter(ind => lowercaseText.includes(ind));
    score += Math.min(15, foundIndustries.length * 5);

    // GCC experience
    const gccCountries = ['saudi', 'kuwait', 'qatar', 'bahrain', 'oman'];
    const foundGCC = gccCountries.filter(country => lowercaseText.includes(country));
    if (foundGCC.length > 0) score += 10;

    return Math.max(0, Math.min(100, score));
}

// Completeness Analysis
function analyzeCompleteness(text, lowercaseText) {
    const sections = {
        'Contact Information': /@/.test(text) && /\d{3,}/.test(text),
        'Professional Summary': lowercaseText.includes('summary') || lowercaseText.includes('profile') || lowercaseText.includes('objective'),
        'Work Experience': lowercaseText.includes('experience') || lowercaseText.includes('employment') || lowercaseText.includes('work history'),
        'Education': lowercaseText.includes('education') || lowercaseText.includes('degree') || lowercaseText.includes('university') || lowercaseText.includes('bachelor') || lowercaseText.includes('master'),
        'Skills': lowercaseText.includes('skills') || lowercaseText.includes('competencies') || lowercaseText.includes('expertise'),
        'Certifications': lowercaseText.includes('certification') || lowercaseText.includes('certificate') || lowercaseText.includes('license'),
    };

    const detected = [];
    const missing = [];

    for (const [section, found] of Object.entries(sections)) {
        if (found) {
            detected.push(section);
        } else {
            missing.push(section);
        }
    }

    const score = Math.round((detected.length / Object.keys(sections).length) * 100);

    return { score, detected, missing };
}

// Formatting Analysis
function analyzeFormatting(text) {
    let score = 70; // Base score

    // Check for consistent spacing
    const lines = text.split('\n');
    const nonEmptyLines = lines.filter(line => line.trim().length > 0);
    if (nonEmptyLines.length > 10) score += 10;

    // Check for bullet points (good formatting)
    const bulletCount = (text.match(/[•\-\*]\s/g) || []).length;
    if (bulletCount >= 5) score += 15;
    else if (bulletCount >= 2) score += 8;

    // Penalize if too many ALL CAPS sections (poor formatting)
    const capsWords = text.match(/\b[A-Z]{4,}\b/g);
    if (capsWords && capsWords.length > 10) score -= 15;

    // Check for reasonable line length (not too long, not too short)
    const avgLineLength = text.length / lines.length;
    if (avgLineLength > 30 && avgLineLength < 100) score += 10;

    return Math.max(0, Math.min(100, score));
}

// Generate Recommendations
function generateRecommendations(results, text, lowercaseText) {
    const recommendations = [];

    // Critical recommendations
    if (results.atsScore < 60) {
        recommendations.push({
            priority: 'critical',
            text: 'Your resume has major ATS compatibility issues. Remove complex formatting, tables, and graphics. Use simple text with standard section headings.'
        });
    }

    if (results.completenessScore < 60) {
        recommendations.push({
            priority: 'critical',
            text: `Missing essential sections: ${results.missingSections.join(', ')}. Add these sections to improve your resume's completeness.`
        });
    }

    if (!/@/.test(text)) {
        recommendations.push({
            priority: 'critical',
            text: 'Add your email address in the contact information section. This is essential for employers to reach you.'
        });
    }

    // Important recommendations
    if (results.contentScore < 70) {
        recommendations.push({
            priority: 'important',
            text: 'Strengthen your content with action verbs (managed, led, developed) and quantifiable achievements (increased sales by 25%, managed team of 10).'
        });
    }

    if (results.uaeScore < 50) {
        recommendations.push({
            priority: 'important',
            text: 'For UAE positions, include relevant information: visa status, Arabic language skills (if applicable), GCC experience, and UAE-specific industry keywords.'
        });
    }

    if (!lowercaseText.includes('summary') && !lowercaseText.includes('objective')) {
        recommendations.push({
            priority: 'important',
            text: 'Add a Professional Summary at the top of your resume. This helps ATS and recruiters quickly understand your value proposition.'
        });
    }

    // Nice-to-have recommendations
    if (results.formattingScore < 75) {
        recommendations.push({
            priority: 'nice-to-have',
            text: 'Improve formatting consistency. Use bullet points for achievements, maintain consistent spacing, and avoid excessive use of ALL CAPS.'
        });
    }

    const bulletCount = (text.match(/[•\-\*]\s/g) || []).length;
    if (bulletCount < 5) {
        recommendations.push({
            priority: 'nice-to-have',
            text: 'Use bullet points to list your responsibilities and achievements. This makes your resume more scannable for both ATS and human readers.'
        });
    }

    if (!lowercaseText.includes('certification') && !lowercaseText.includes('certificate')) {
        recommendations.push({
            priority: 'nice-to-have',
            text: 'If you have relevant certifications, create a dedicated section for them. Certifications are highly valued in the UAE job market.'
        });
    }

    if (recommendations.length === 0) {
        recommendations.push({
            priority: 'nice-to-have',
            text: 'Your resume looks great! Consider tailoring it further for specific job descriptions by including relevant keywords from the posting.'
        });
    }

    return recommendations;
}

// Generate Detailed Improvement Tips
function generateImprovementTips(results, text, lowercaseText) {
    const tips = [];

    // ATS Compatibility Tips
    if (results.atsScore < 80) {
        tips.push({
            category: 'ATS Compatibility',
            icon: '🤖',
            score: results.atsScore,
            items: [
                {
                    title: 'Use Standard Section Headers',
                    description: 'ATS systems look for specific headers. Use: "Work Experience" or "Professional Experience", "Education", "Skills", "Certifications"',
                    example: '✅ Work Experience\n❌ My Career Journey'
                },
                {
                    title: 'Avoid Complex Formatting',
                    description: 'Remove tables, text boxes, columns, headers/footers, and images. Use plain text with bullet points.',
                    example: '✅ • Managed team of 10\n❌ [Table with fancy borders]'
                },
                {
                    title: 'Include Contact Information',
                    description: 'Add email and phone number at the top. Format phone as: +971-XX-XXX-XXXX',
                    example: 'Email: yourname@email.com\nPhone: +971-50-123-4567'
                },
                {
                    title: 'Use Simple Bullet Points',
                    description: 'Start achievements with standard bullets (•, -, or *). ATS can read these easily.',
                    example: '• Increased sales by 25%\n• Led team of 15 professionals'
                }
            ]
        });
    }

    // Content Quality Tips
    if (results.contentScore < 80) {
        tips.push({
            category: 'Content Quality',
            icon: '📝',
            score: results.contentScore,
            items: [
                {
                    title: 'Use Action Verbs',
                    description: 'Start each bullet point with strong action verbs to demonstrate impact.',
                    example: 'Managed, Led, Developed, Implemented, Achieved, Designed, Coordinated, Established, Optimized, Delivered'
                },
                {
                    title: 'Quantify Achievements',
                    description: 'Add numbers, percentages, and metrics to show measurable impact.',
                    example: '✅ Increased revenue by 30% (AED 2M)\n❌ Improved sales performance'
                },
                {
                    title: 'Add Professional Summary',
                    description: 'Include a 3-4 line summary at the top highlighting your key value proposition.',
                    example: 'Results-driven Senior Manager with 8+ years in UAE. Proven track record of delivering projects 25% under budget. Expert in Agile methodologies.'
                },
                {
                    title: 'Show Career Progression',
                    description: 'List positions in reverse chronological order with clear dates (MM/YYYY format).',
                    example: 'Senior Manager | ABC Corp | 01/2020 - Present\nManager | XYZ Ltd | 06/2017 - 12/2019'
                }
            ]
        });
    }

    // UAE Market Relevance Tips
    if (results.uaeScore < 70) {
        tips.push({
            category: 'UAE Market Relevance',
            icon: '🇦🇪',
            score: results.uaeScore,
            items: [
                {
                    title: 'Mention UAE Location & Visa Status',
                    description: 'Include your current location in UAE and visa status (if applicable).',
                    example: 'Location: Dubai, UAE\nVisa Status: Resident Visa / Visit Visa / Currently on Sponsorship Transfer'
                },
                {
                    title: 'Highlight GCC Experience',
                    description: 'Emphasize experience in UAE or other GCC countries (Saudi, Qatar, Kuwait, Bahrain, Oman).',
                    example: '• 5+ years of experience in UAE market\n• Managed projects across GCC region'
                },
                {
                    title: 'Include Arabic Language Skills',
                    description: 'If applicable, mention Arabic proficiency as it\'s valued in UAE job market.',
                    example: 'Languages: English (Fluent), Arabic (Intermediate/Basic/Fluent)'
                },
                {
                    title: 'Use UAE Industry Keywords',
                    description: 'Include relevant UAE industry terms: Free Zone, Dubai Municipality, DMCC, DIFC, Emiratisation,etc.',
                    example: '• Experience with Free Zone regulations\n• Knowledge of Dubai building codes'
                },
                {
                    title: 'Add UAE-Specific Certifications',
                    description: 'Include local certifications, licenses, or approvals relevant to UAE.',
                    example: '• Dubai Municipality Approved\n• UAE Driving License\n• HAAD/DHA Licensed (for healthcare)'
                }
            ]
        });
    }

    // Completeness Tips
    if (results.completenessScore < 80) {
        tips.push({
            category: 'CV Completeness',
            icon: '✅',
            score: results.completenessScore,
            items: [
                {
                    title: 'Essential Sections Checklist',
                    description: 'Ensure your CV includes all critical sections that ATS and recruiters expect.',
                    example: '☑ Contact Information\n☑ Professional Summary\n☑ Work Experience\n☑ Education\n☑ Skills\n☐ Certifications (if applicable)'
                },
                {
                    title: 'Work Experience Details',
                    description: 'For each role, include: Job Title, Company Name, Location, Dates, and 3-5 bullet points.',
                    example: 'Senior Project Manager\nABC Construction LLC, Dubai | 01/2020 - Present\n• Achievement 1\n• Achievement 2'
                },
                {
                    title: 'Education Format',
                    description: 'Include degree, institution, location, and graduation year.',
                    example: 'MBA - American University of Dubai - 2019\nB.Eng Civil Engineering - University of Technology - 2015'
                },
                {
                    title: 'Skills Section',
                    description: 'Create separate categories: Technical Skills, Soft Skills, Languages, Tools/Software.',
                    example: 'Technical: PMP, Agile, Scrum\nTools: MS Project, Primavera P6\nLanguages: English, Arabic'
                }
            ]
        });
    }

    // Formatting Tips
    if (results.formattingScore < 80) {
        tips.push({
            category: 'Formatting & Structure',
            icon: '🎨',
            score: results.formattingScore,
            items: [
                {
                    title: 'Consistent Formatting',
                    description: 'Use the same font, size, and style throughout. Recommended: Arial, Calibri, or Times New Roman, 10-12pt.',
                    example: 'Font: Calibri 11pt for body, 14pt for headings'
                },
                {
                    title: 'Proper Spacing',
                    description: 'Add blank lines between sections. Use consistent margins (1 inch all around).',
                    example: 'Section Heading\n[blank line]\nContent...\n[blank line]\nNext Section'
                },
                {
                    title: 'Avoid Excessive Caps',
                    description: 'Don\'t write entire sections in ALL CAPS. Use title case for headings only.',
                    example: '✅ Work Experience\n❌ WORK EXPERIENCE'
                },
                {
                    title: 'File Format',
                    description: 'Save as .docx or .pdf (with text, not scanned image). Name file: FirstName_LastName_CV.pdf',
                    example: 'Ahmed_Ali_CV.pdf or Fatima_Hassan_Resume.docx'
                },
                {
                    title: 'Optimal Length',
                    description: '1-2 pages for most professionals. Senior roles (10+ years) can use 2-3 pages.',
                    example: '5-7 years experience: 1-2 pages\n10+ years experience: 2-3 pages'
                }
            ]
        });
    }

    return tips;
}

// ============================================
// Display Results
// ============================================

function displayResults(results) {
    // Overall Score
    const scoreNumber = document.getElementById('overall-score');
    const scoreProgress = document.getElementById('score-progress');
    const scoreStatus = document.getElementById('score-status');
    const scoreDescription = document.getElementById('score-description');

    // Animate score
    animateScore(scoreNumber, results.overallScore);

    // Update score circle
    const circumference = 2 * Math.PI * 85;
    const offset = circumference - (results.overallScore / 100) * circumference;
    scoreProgress.style.strokeDashoffset = offset;

    // Add gradient to SVG
    if (!document.getElementById('scoreGradient')) {
        const svg = document.querySelector('.score-circle');
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        gradient.setAttribute('id', 'scoreGradient');
        gradient.setAttribute('x1', '0%');
        gradient.setAttribute('y1', '0%');
        gradient.setAttribute('x2', '100%');
        gradient.setAttribute('y2', '100%');
        gradient.innerHTML = `
            <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
        `;
        defs.appendChild(gradient);
        svg.appendChild(defs);
    }

    // Update status
    if (results.overallScore >= 80) {
        scoreStatus.textContent = 'Excellent!';
        scoreStatus.style.color = '#4facfe';
        scoreDescription.textContent = 'Your resume is highly ATS-compatible';
    } else if (results.overallScore >= 60) {
        scoreStatus.textContent = 'Good';
        scoreStatus.style.color = '#f093fb';
        scoreDescription.textContent = 'Your resume has good ATS compatibility with room for improvement';
    } else if (results.overallScore >= 40) {
        scoreStatus.textContent = 'Needs Improvement';
        scoreStatus.style.color = '#ffa726';
        scoreDescription.textContent = 'Your resume needs several improvements for better ATS compatibility';
    } else {
        scoreStatus.textContent = 'Poor';
        scoreStatus.style.color = '#f5576c';
        scoreDescription.textContent = 'Your resume requires significant improvements for ATS compatibility';
    }

    // Category Scores
    updateCategoryScore('ats', results.atsScore);
    updateCategoryScore('content', results.contentScore);
    updateCategoryScore('uae', results.uaeScore);
    updateCategoryScore('complete', results.completenessScore);
    updateCategoryScore('format', results.formattingScore);

    // Recommendations
    const recommendationsList = document.getElementById('recommendations-list');
    recommendationsList.innerHTML = '';

    results.recommendations.forEach(rec => {
        const recItem = document.createElement('div');
        recItem.className = `recommendation-item ${rec.priority}`;
        recItem.innerHTML = `
            <div class="recommendation-priority">${rec.priority.replace('-', ' ')}</div>
            <div class="recommendation-text">${rec.text}</div>
        `;
        recommendationsList.appendChild(recItem);
    });

    // Improvement Tips
    const improvementTipsList = document.getElementById('improvement-tips-list');
    improvementTipsList.innerHTML = '';

    results.improvementTips.forEach((tipCategory, index) => {
        const tipCard = document.createElement('div');
        tipCard.className = 'tip-category-card';

        const tipHeader = document.createElement('div');
        tipHeader.className = 'tip-category-header';
        tipHeader.innerHTML = `
            <div class="tip-category-title">
                <span class="tip-icon">${tipCategory.icon}</span>
                <span>${tipCategory.category}</span>
                <span class="tip-score">Score: ${Math.round(tipCategory.score)}%</span>
            </div>
            <button class="tip-toggle" data-index="${index}">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </button>
        `;

        const tipContent = document.createElement('div');
        tipContent.className = 'tip-category-content';
        tipContent.style.display = index === 0 ? 'block' : 'none'; // First category expanded by default

        tipCategory.items.forEach(item => {
            const tipItem = document.createElement('div');
            tipItem.className = 'tip-item';
            tipItem.innerHTML = `
                <div class="tip-item-title">${item.title}</div>
                <div class="tip-item-description">${item.description}</div>
                <div class="tip-item-example">
                    <strong>Example:</strong>
                    <pre>${item.example}</pre>
                </div>
            `;
            tipContent.appendChild(tipItem);
        });

        tipCard.appendChild(tipHeader);
        tipCard.appendChild(tipContent);
        improvementTipsList.appendChild(tipCard);

        // Add toggle functionality
        tipHeader.querySelector('.tip-toggle').addEventListener('click', () => {
            const isVisible = tipContent.style.display === 'block';
            tipContent.style.display = isVisible ? 'none' : 'block';
            tipHeader.querySelector('.tip-toggle').classList.toggle('expanded', !isVisible);
        });

        // Mark first as expanded
        if (index === 0) {
            tipHeader.querySelector('.tip-toggle').classList.add('expanded');
        }
    });

    // Detected Sections
    const sectionsGrid = document.getElementById('sections-grid');
    sectionsGrid.innerHTML = '';

    results.detectedSections.forEach(section => {
        const badge = document.createElement('div');
        badge.className = 'section-badge';
        badge.textContent = `✓ ${section}`;
        sectionsGrid.appendChild(badge);
    });

    results.missingSections.forEach(section => {
        const badge = document.createElement('div');
        badge.className = 'section-badge missing';
        badge.textContent = `✗ ${section}`;
        sectionsGrid.appendChild(badge);
    });
}

function animateScore(element, target) {
    let current = 0;
    const increment = target / 50;
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.round(current);
        }
    }, 20);
}

function updateCategoryScore(category, score) {
    const scoreElement = document.getElementById(`cat-${category}`);
    const barElement = document.getElementById(`bar-${category}`);

    scoreElement.textContent = `${Math.round(score)}%`;
    setTimeout(() => {
        barElement.style.width = `${score}%`;
    }, 100);
}

// Reset functionality
resetBtn.addEventListener('click', () => {
    resultsPanel.style.display = 'none';
    resumeTextArea.value = '';
    fileInput.value = '';
    uploadArea.style.display = 'block';
    filePreview.style.display = 'none';
    currentResume = '';
    analysisResults = null;

    // Scroll back to analyzer
    document.getElementById('analyzer').scrollIntoView({ behavior: 'smooth' });
});

// Smooth scroll for navigation
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});
