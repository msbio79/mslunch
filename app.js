// NEIS API Configuration
const API_KEY = ""; // Public APIs don't strictly require a key for light usage, but may have limits. Let's rely on no-key.
const ATPT_OFCDC_SC_CODE = "J10"; // 경기도교육청
const SD_SCHUL_CODE = "7530972"; // 마석고등학교

// DOM Elements
const datePicker = document.getElementById('datePicker');
const dateDisplay = document.getElementById('dateDisplay');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const mealContent = document.getElementById('mealContent');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const mealDataContainer = document.getElementById('mealData');

// Current Date State
let currentDate = new Date();

// Initialize App
function init() {
    setupEventListeners();
    updateDateDisplay();
    fetchMealData();
}

// Setup Event Listeners
function setupEventListeners() {
    prevBtn.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() - 1);
        updateDateDisplay();
        fetchMealData();
    });

    nextBtn.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() + 1);
        updateDateDisplay();
        fetchMealData();
    });

    datePicker.addEventListener('change', (e) => {
        if (e.target.value) {
            currentDate = new Date(e.target.value);
            updateDateDisplay();
            fetchMealData();
        }
    });
}

// Update Date Display UI
function updateDateDisplay() {
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    const dayOfWeek = days[currentDate.getDay()];

    const formattedForDisplay = `${year}. ${month}. ${day} (${dayOfWeek})`;
    const formattedForInput = `${year}-${month}-${day}`;

    dateDisplay.textContent = formattedForDisplay;
    datePicker.value = formattedForInput;
}

// Fetch Meal Data from NEIS API
async function fetchMealData() {
    showLoading();

    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    const YMD = `${year}${month}${day}`;

    const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=${ATPT_OFCDC_SC_CODE}&SD_SCHUL_CODE=${SD_SCHUL_CODE}&MLSV_YMD=${YMD}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.mealServiceDietInfo) {
            const meals = data.mealServiceDietInfo[1].row;
            renderMeals(meals);
        } else {
            showEmpty();
        }
    } catch (error) {
        console.error("Failed to fetch meal data:", error);
        showEmpty();
    }
}

// Render Meal Data
function renderMeals(meals) {
    mealDataContainer.innerHTML = '';
    
    // Sometimes there are multiple meals (e.g., Lunch, Dinner)
    meals.forEach((meal) => {
        const mealHtml = createMealCard(meal);
        mealDataContainer.insertAdjacentHTML('beforeend', mealHtml);
    });

    // Setup Nutrition Accordion Listeners for newly added elements
    document.querySelectorAll('.nutrition-header').forEach(header => {
        header.addEventListener('click', function() {
            const content = this.nextElementSibling;
            const icon = this.querySelector('i');
            
            content.classList.toggle('open');
            if (content.classList.contains('open')) {
                icon.classList.replace('ph-caret-down', 'ph-caret-up');
            } else {
                icon.classList.replace('ph-caret-up', 'ph-caret-down');
            }
        });
    });

    hideLoading(true);
}

// Create HTML for a single meal
function createMealCard(meal) {
    const mealType = meal.MMEAL_SC_NM; // 조식, 중식, 석식
    const calories = meal.CAL_INFO; // e.g., "813.6 Kcal"
    
    // Parse menu and allergy
    const menuRaw = meal.DDISH_NM.split('<br/>');
    const menuItemsHtml = menuRaw.map(item => {
        // Match item name and allergy numbers
        const match = item.match(/(.+?)(?:\s*\(([\d\.]+)\))?$/);
        if (!match) return ``;
        
        let name = match[1].trim();
        // Remove trailing special characters or duplicate spaces if any
        name = name.replace(/\([^)]*\)/, '').trim(); 
        name = name.replace(/\*/g, '').trim(); 
        
        const allergies = match[2] ? match[2].split('.') : [];
        
        const allergyHtml = allergies.length > 0 
            ? `<div class="allergy-tags">${allergies.map(a => `<span class="allergy-tag">${a}</span>`).join('')}</div>`
            : '';

        return `
            <li class="menu-item">
                <span class="menu-name">${name}</span>
                ${allergyHtml}
            </li>
        `;
    }).join('');

    // Parse Nutrition
    const ntrRaw = meal.NTR_INFO.split('<br/>');
    const ntrHtml = ntrRaw.map(item => {
        const parts = item.split(':');
        if (parts.length !== 2) return '';
        return `
            <div class="ntr-item">
                <span class="ntr-name">${parts[0].trim()}</span>
                <span class="ntr-value">${parts[1].trim()}</span>
            </div>
        `;
    }).join('');

    return `
        <div class="meal-card-group">
            <div class="meal-type-badge">${mealType}</div>
            
            <div class="menu-card">
                <ul class="menu-list">
                    ${menuItemsHtml}
                </ul>
            </div>

            <div class="meal-meta">
                <div class="meta-card">
                    <div class="meta-icon"><i class="ph-duotone ph-fire"></i></div>
                    <div class="meta-info">
                        <h4>총 칼로리</h4>
                        <p>${calories}</p>
                    </div>
                </div>
            </div>

            <div class="nutrition-panel">
                <div class="nutrition-header">
                    <span><i class="ph ph-chart-pie-slice"></i> 영양 성분 상세보기</span>
                    <i class="ph ph-caret-down"></i>
                </div>
                <div class="nutrition-content">
                    <div class="nutrition-grid">
                        ${ntrHtml}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// UI State Management
function showLoading() {
    loadingState.classList.remove('hidden');
    emptyState.classList.add('hidden');
    mealDataContainer.classList.add('hidden');
}

function hideLoading(hasData) {
    loadingState.classList.add('hidden');
    if (hasData) {
        mealDataContainer.classList.remove('hidden');
        emptyState.classList.add('hidden');
    }
}

function showEmpty() {
    loadingState.classList.add('hidden');
    mealDataContainer.classList.add('hidden');
    emptyState.classList.remove('hidden');
}

// Start
init();
