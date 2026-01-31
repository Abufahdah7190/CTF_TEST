// متغيرات عامة
let challenges = JSON.parse(localStorage.getItem('ctf-challenges')) || [];
let solutions = JSON.parse(localStorage.getItem('ctf-solutions')) || [];
let selectedChallengeType = null;

// التنقل بين الصفحات
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(pageId + '-page').classList.add('active');
    event.target.classList.add('active');
    
    if (pageId === 'challenges') loadChallenges();
    if (pageId === 'solutions') loadSolutions();
    if (pageId === 'create') backToCategories();
}

// اختيار نوع التحدي
function selectCategory(type) {
    selectedChallengeType = type;
    
    document.querySelector('.challenge-categories').style.display = 'none';
    document.getElementById('challenge-form-container').classList.remove('hidden');
    document.querySelector('#create-page h2').innerHTML = `<i class="fas fa-code"></i> إنشاء تحدي ${type.toUpperCase()}`;
    
    const fileGroup = document.getElementById('file-input-group');
    const fileHelp = document.getElementById('file-help');
    const flagGroup = document.getElementById('flag-group');
    const flagInput = document.getElementById('flag-input');
    const fileInput = document.getElementById('file-input');
    
    // إعداد موحد لجميع الأنواع
    fileInput.accept = '.jpg,.jpeg,.png,.zip,.txt,.pdf';
    fileInput.addEventListener('change', validateFiles);
    
    if (type === 'steganography') {
        fileGroup.style.display = 'block';
        flagGroup.style.display = 'block';
        fileHelp.textContent = 'الملفات المدعومة: JPG, JPEG, PNG';
        flagInput.required = true;
    } else if (type === 'forensics') {
        fileGroup.style.display = 'block';
        flagGroup.style.display = 'block';
        fileHelp.textContent = 'الملفات المدعومة: JPG, JPEG, PNG, TXT, PDF, ZIP';
        flagInput.required = true;
    } else if (type === 'websec') {
        fileGroup.style.display = 'block';
        flagGroup.style.display = 'block';
        fileHelp.textContent = 'الملفات المدعومة: TXT, PDF, ZIP';
        flagInput.required = true;
    } else if (type === 'cryptography') {
        fileGroup.style.display = 'none';
        flagGroup.style.display = 'block';
        flagInput.required = true;
    }
}

// العودة للأقسام
function backToCategories() {
    selectedChallengeType = null;
    document.querySelector('.challenge-categories').style.display = 'grid';
    document.getElementById('challenge-form-container').classList.add('hidden');
    document.getElementById('challenge-result').classList.add('hidden');
    document.querySelector('#create-page h2').innerHTML = '<i class="fas fa-code"></i> اختر نوع التحدي';
    document.getElementById('challenge-form').reset();
    document.getElementById('file-validation').classList.add('hidden');
}

// تحقق من صحة الملفات (محلي فقط)
function validateFiles() {
    const fileInput = document.getElementById('file-input');
    const validationDiv = document.getElementById('file-validation');
    const files = fileInput.files;
    
    if (!files || files.length === 0) {
        validationDiv.classList.add('hidden');
        return true;
    }
    
    const allowedTypes = ['jpg', 'jpeg', 'png', 'zip', 'txt', 'pdf'];
    let validationMessages = [];
    let hasErrors = false;
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const extension = file.name.split('.').pop().toLowerCase();
        
        if (!allowedTypes.includes(extension)) {
            validationMessages.push(`${file.name}: نوع الملف غير مدعوم (.${extension})`);
            validationMessages.push(`الأنواع المدعومة: ${allowedTypes.join(', ')}`);
            hasErrors = true;
        }
    }
    
    if (validationMessages.length > 0) {
        validationDiv.innerHTML = validationMessages.join('<br>');
        validationDiv.className = hasErrors ? 'file-validation error' : 'file-validation success';
        validationDiv.classList.remove('hidden');
    } else {
        validationDiv.innerHTML = `تم اختيار ${files.length} ملف بنجاح`;
        validationDiv.className = 'file-validation success';
        validationDiv.classList.remove('hidden');
    }
    
    return !hasErrors;
}

// معالجة إنشاء التحدي
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('challenge-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('challenge-name').value;
        const type = selectedChallengeType;
        const flag = document.getElementById('flag-input').value;
        const fileInput = document.getElementById('file-input');
        
        try {
            let challenge = {
                id: Date.now(),
                name: name,
                type: type,
                flag: flag,
                createdAt: new Date().toISOString()
            };
            
            // التحقق من الملفات إذا كانت مطلوبة
            if (type !== 'cryptography' && (!fileInput.files || fileInput.files.length === 0)) {
                showMessage('يرجى رفع ملف للتحدي', 'error');
                return;
            }
            
            if (fileInput.files && fileInput.files.length > 0 && !validateFiles()) {
                showMessage('نوع الملف غير مدعوم. الأنواع المدعومة: jpg, jpeg, png, zip, txt, pdf', 'error');
                return;
            }
            
            // إنشاء التحدي حسب النوع
            if (type === 'steganography') {
                challenge = await createFileChallenge(challenge, fileInput.files[0]);
            } else if (type === 'forensics') {
                challenge = await createFileChallenge(challenge, fileInput.files[0]);
            } else if (type === 'websec') {
                challenge = await createFileChallenge(challenge, fileInput.files[0]);
            } else if (type === 'cryptography') {
                challenge = createCryptographyChallenge(challenge);
            }
            
            challenges.push(challenge);
            localStorage.setItem('ctf-challenges', JSON.stringify(challenges));
            
            const solution = generateSolution(challenge);
            solutions.push(solution);
            localStorage.setItem('ctf-solutions', JSON.stringify(solutions));
            
            showMessage('تم إنشاء التحدي بنجاح!', 'success');
            displayChallengeAndSolution(challenge, solution);
            
            document.getElementById('challenge-form').reset();
            document.getElementById('challenge-form-container').classList.add('hidden');
            
        } catch (error) {
            console.error('خطأ في إنشاء التحدي:', error);
            showMessage('حدث خطأ: ' + error.message, 'error');
        }
    });
});

// دالة موحدة لمعالجة الملفات
function createFileChallenge(challenge, file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const extension = file.name.split('.').pop().toLowerCase();
            
            // معالجة الصور
            if (['jpg', 'jpeg', 'png'].includes(extension)) {
                if (challenge.type === 'steganography') {
                    const img = new Image();
                    img.onload = function() {
                        const canvas = document.createElement('canvas');
                        const ctx = canvas.getContext('2d');
                        canvas.width = img.width;
                        canvas.height = img.height;
                        ctx.drawImage(img, 0, 0);
                        
                        challenge.fileData = canvas.toDataURL();
                        challenge.fileName = challenge.name + '_challenge.png';
                        resolve(challenge);
                    };
                    img.src = e.target.result;
                    return;
                } else {
                    challenge.fileData = e.target.result;
                    challenge.fileName = challenge.name + '_challenge.' + extension;
                }
            }
            // معالجة الملفات النصية
            else if (extension === 'txt') {
                const content = e.target.result;
                const hiddenFlag = btoa(challenge.flag);
                const modifiedContent = content + `\n\n<!-- Hidden: ${hiddenFlag} -->`;
                challenge.fileData = 'data:text/plain;base64,' + btoa(modifiedContent);
                challenge.fileName = challenge.name + '_challenge.txt';
            }
            // معالجة باقي الملفات
            else {
                challenge.fileData = e.target.result;
                challenge.fileName = challenge.name + '_challenge.' + extension;
            }
            
            resolve(challenge);
        };
        
        reader.onerror = () => reject(new Error('فشل في قراءة الملف'));
        
        // قراءة الملف حسب النوع
        if (['jpg', 'jpeg', 'png'].includes(file.name.split('.').pop().toLowerCase())) {
            reader.readAsDataURL(file);
        } else if (file.name.split('.').pop().toLowerCase() === 'txt') {
            reader.readAsText(file);
        } else {
            reader.readAsDataURL(file);
        }
    });
}

function createCryptographyChallenge(challenge) {
    const shift = 13;
    let encrypted = challenge.flag.split('').map(char => {
        if (char.match(/[a-zA-Z]/)) {
            const code = char.charCodeAt(0);
            const base = code >= 65 && code <= 90 ? 65 : 97;
            return String.fromCharCode(((code - base + shift) % 26) + base);
        }
        return char;
    }).join('');
    
    challenge.encryptedFlag = btoa(encrypted);
    challenge.method = 'Base64 + Caesar Cipher (ROT13)';
    
    return challenge;
}

function generateSolution(challenge) {
    const solution = {
        id: challenge.id,
        challengeName: challenge.name,
        type: challenge.type,
        flag: challenge.flag,
        createdAt: challenge.createdAt
    };
    
    switch (challenge.type) {
        case 'steganography':
            solution.tools = ['steghide', 'strings', 'binwalk'];
            solution.steps = `# حل تحدي Steganography\n\n1. فحص الصورة:\n   file ${challenge.fileName}\n   strings ${challenge.fileName}\n\n2. استخدام steghide:\n   steghide extract -sf ${challenge.fileName}\n\nالـ Flag: ${challenge.flag}`;
            break;
            
        case 'forensics':
            solution.tools = ['strings', 'hexdump', 'base64'];
            solution.steps = `# حل تحدي Forensics\n\n1. فحص الملف:\n   strings ${challenge.fileName}\n   hexdump -C ${challenge.fileName}\n\n2. البحث عن Base64:\n   strings ${challenge.fileName} | base64 -d\n\nالـ Flag: ${challenge.flag}`;
            break;
            
        case 'cryptography':
            solution.tools = ['base64', 'python3'];
            solution.steps = `# حل تحدي Cryptography\n\nالنص المشفر: ${challenge.encryptedFlag}\n\n1. فك Base64:\n   echo "${challenge.encryptedFlag}" | base64 -d\n\n2. Caesar Cipher (ROT13):\n   echo "${challenge.encryptedFlag}" | base64 -d | tr 'A-Za-z' 'N-ZA-Mn-za-m'\n\nالـ Flag: ${challenge.flag}`;
            break;
            
        case 'websec':
            solution.tools = ['grep', 'strings', 'cat'];
            solution.steps = `# حل تحدي Web Security\n\n1. فحص الملف:\n   cat ${challenge.fileName}\n   strings ${challenge.fileName}\n\n2. البحث عن الـ Flag:\n   grep -i "flag" ${challenge.fileName}\n\nالـ Flag: ${challenge.flag}`;
            break;
    }
    
    return solution;
}

function displayChallengeAndSolution(challenge, solution) {
    const challengeDisplay = document.getElementById('challenge-display');
    const solutionDisplay = document.getElementById('solution-display');
    const resultContainer = document.getElementById('challenge-result');
    
    let challengeContent = `
        <h3>التحدي: ${challenge.name}</h3>
        <span class="challenge-type">${challenge.type}</span>
        <p><strong>التاريخ:</strong> ${new Date(challenge.createdAt).toLocaleDateString('ar-SA')}</p>
    `;
    
    if (challenge.fileData) {
        challengeContent += `<a href="${challenge.fileData}" download="${challenge.fileName}" class="download-btn">تحميل الملف</a>`;
    }
    
    if (challenge.encryptedFlag) {
        challengeContent += `<div class="crypto-display">
            <strong>النص المشفر:</strong><br>
            <code>${challenge.encryptedFlag}</code>
        </div>`;
    }
    
    if (challenge.type === 'websec') {
        challengeContent += `<div class="websec-display">
            <strong>تحدي أمان الويب</strong><br>
            <strong>المهمة:</strong> ابحث عن الـ Flag في الملف المرفق
        </div>`;
    }
    
    challengeDisplay.innerHTML = challengeContent;
    
    const solutionContent = `
        <h3>حل التحدي: ${solution.challengeName}</h3>
        <div class="tools-list">
            <h4>الأدوات:</h4>
            <ul>
                ${solution.tools.map(tool => `<li>${tool}</li>`).join('')}
            </ul>
        </div>
        <div class="solution-steps">
            <pre>${solution.steps}</pre>
        </div>
        <button onclick="backToCategories()" class="btn-secondary">
            <i class="fas fa-plus"></i> إنشاء تحدي جديد
        </button>
    `;
    
    solutionDisplay.innerHTML = solutionContent;
    resultContainer.classList.remove('hidden');
}

function loadChallenges() {
    const container = document.getElementById('challenges-list');
    container.innerHTML = '';
    
    if (challenges.length === 0) {
        container.innerHTML = '<p>لا توجد تحديات متاحة حالياً.</p>';
        return;
    }
    
    challenges.forEach(challenge => {
        const card = document.createElement('div');
        card.className = 'challenge-card';
        
        let content = `
            <h3>${challenge.name}</h3>
            <span class="challenge-type">${challenge.type}</span>
            <p><strong>التاريخ:</strong> ${new Date(challenge.createdAt).toLocaleDateString('ar-SA')}</p>
        `;
        
        if (challenge.fileData) {
            content += `<a href="${challenge.fileData}" download="${challenge.fileName}" class="download-btn">تحميل الملف</a>`;
        }
        
        card.innerHTML = content;
        container.appendChild(card);
    });
}

function loadSolutions() {
    const container = document.getElementById('solutions-list');
    container.innerHTML = '';
    
    if (solutions.length === 0) {
        container.innerHTML = '<p>لا توجد حلول متاحة حالياً.</p>';
        return;
    }
    
    solutions.forEach(solution => {
        const card = document.createElement('div');
        card.className = 'solution-card';
        
        card.innerHTML = `
            <h3>حل: ${solution.challengeName}</h3>
            <div class="tools-list">
                <h4>الأدوات:</h4>
                <ul>
                    ${solution.tools.map(tool => `<li>${tool}</li>`).join('')}
                </ul>
            </div>
            <div class="solution-steps">
                <pre>${solution.steps.substring(0, 300)}...</pre>
            </div>
        `;
        
        container.appendChild(card);
    });
}

function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = type === 'success' ? 'success-message' : 'error-message';
    messageDiv.textContent = message;
    
    const container = document.querySelector('.page.active');
    container.insertBefore(messageDiv, container.firstChild);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}